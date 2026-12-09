"""Lecture d'une page web publique : télécharger, puis extraire le texte principal.

Sans navigateur : un simple téléchargement HTTP suffit pour la grande majorité
des pages. Le contenu rendu est donc une donnée NON FIABLE (il peut contenir des
instructions destinées à détourner un agent) : l'appelant doit l'envelopper avec
``core.security.wrap_untrusted_content`` avant de le montrer à un modèle.

Les consignes robots.txt du site sont respectées (règle RFC 9309 : fichier absent
ou 4xx = tout autorisé ; erreur serveur ou fichier injoignable = rien d'autorisé).

shortcut: les pages rendues par JavaScript reviennent vides. À traiter si une
mesure montre un besoin réel (Playwright).
"""
import threading
import time
from urllib.parse import urljoin, urlunsplit
from urllib.robotparser import RobotFileParser

import httpx
import trafilatura

from core.url_safety import UnsafeUrl, resolve_public_url

MAX_BYTES = 3_000_000
MAX_REDIRECTS = 3
TOTAL_DEADLINE_S = 10
_TIMEOUT = httpx.Timeout(8.0, connect=4.0)
_ACCEPTED = ('text/html', 'application/xhtml+xml', 'text/plain')
_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (compatible; GabrielBot/1.0)',
    'Accept': 'text/html,application/xhtml+xml,text/plain;q=0.8',
    'Accept-Language': 'fr,en;q=0.7',
}


ROBOTS_AGENT = 'GabrielBot'
_ROBOTS_TTL_S = 3600
_ROBOTS_MAX_BYTES = 500_000
_ROBOTS_CACHE_MAX = 500
_robots_cache = {}  # origine -> (heure, 'tout' | 'rien' | RobotFileParser)
_robots_lock = threading.Lock()


class WebFetchError(RuntimeError):
    """La page n'a pas pu être lue ; ``reason`` est une cause lisible."""

    def __init__(self, reason, status=None):
        super().__init__(reason)
        self.reason = reason
        self.status = status


def _robots_rules(origin):
    with _robots_lock:
        hit = _robots_cache.get(origin)
        if hit and time.monotonic() - hit[0] < _ROBOTS_TTL_S:
            return hit[1]
    try:
        _, body = _download(origin + '/robots.txt', max_bytes=_ROBOTS_MAX_BYTES, accepted=None, robots=False)
        rules = RobotFileParser()
        rules.parse(body.decode('utf-8', 'replace').splitlines())
    except WebFetchError as error:
        rules = 'tout' if error.status and 400 <= error.status < 500 else 'rien'
    except httpx.HTTPError:
        rules = 'rien'
    with _robots_lock:
        if len(_robots_cache) >= _ROBOTS_CACHE_MAX:
            _robots_cache.pop(min(_robots_cache, key=lambda k: _robots_cache[k][0]))
        _robots_cache[origin] = (time.monotonic(), rules)
    return rules


def _robots_allow(parts, url):
    rules = _robots_rules(f'{parts.scheme}://{parts.netloc}')
    return rules == 'tout' or (rules != 'rien' and rules.can_fetch(ROBOTS_AGENT, url))


def _download(url, *, max_bytes=MAX_BYTES, accepted=_ACCEPTED, robots=True):
    """Télécharge en validant chaque redirection et en se connectant à l'IP vérifiée."""
    deadline = time.monotonic() + TOTAL_DEADLINE_S
    with httpx.Client(timeout=_TIMEOUT, follow_redirects=False) as client:
        for _ in range(MAX_REDIRECTS + 1):
            try:
                parts, ip = resolve_public_url(url)
            except UnsafeUrl as error:
                raise WebFetchError(str(error)) from error
            if robots and not _robots_allow(parts, url):
                raise WebFetchError('le site demande de ne pas lire cette page (robots.txt)')
            host = f'[{ip}]' if ':' in ip else ip
            target = urlunsplit((parts.scheme, host + (f':{parts.port}' if parts.port else ''),
                                 parts.path or '/', parts.query, ''))
            headers = {**_HEADERS, 'Host': parts.netloc}
            with client.stream('GET', target, headers=headers,
                               extensions={'sni_hostname': parts.hostname}) as response:
                if response.is_redirect and response.headers.get('location'):
                    url = urljoin(url, response.headers['location'])
                    continue
                if response.status_code != 200:
                    raise WebFetchError(f'la page répond {response.status_code}', response.status_code)
                kind = response.headers.get('content-type', '').split(';')[0].strip().lower()
                if accepted is not None and kind not in accepted:
                    raise WebFetchError('ce n’est pas une page de texte')
                body = bytearray()
                for chunk in response.iter_bytes():
                    body += chunk
                    if len(body) > max_bytes:
                        raise WebFetchError('page trop volumineuse')
                    if time.monotonic() > deadline:
                        raise WebFetchError('page trop lente')
                return url, bytes(body)
    raise WebFetchError('trop de redirections')


def fetch_page(url, max_chars=4000):
    """{url, title, text} d'une page publique, texte coupé à ``max_chars``."""
    try:
        final_url, body = _download(url)
    except WebFetchError:
        raise
    except httpx.HTTPError as error:
        raise WebFetchError('la page ne répond pas') from error
    text = trafilatura.extract(body, include_comments=False, include_tables=False,
                               favor_precision=True) or ''
    if not text.strip():
        raise WebFetchError('aucun texte exploitable dans la page')
    meta = trafilatura.extract_metadata(body)
    return {
        'url': final_url,
        'title': (getattr(meta, 'title', '') or '').strip(),
        'text': text.strip()[:max_chars],
    }
