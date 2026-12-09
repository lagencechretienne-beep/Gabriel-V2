"""Lecture d'une page web publique : télécharger, puis extraire le texte principal.

Sans navigateur : un simple téléchargement HTTP suffit pour la grande majorité
des pages. Le contenu rendu est donc une donnée NON FIABLE (il peut contenir des
instructions destinées à détourner un agent) : l'appelant doit l'envelopper avec
``core.security.wrap_untrusted_content`` avant de le montrer à un modèle.

shortcut: robots.txt n'est pas consulté, et les pages rendues par JavaScript
reviennent vides. À traiter si une mesure montre un besoin réel (Playwright).
"""
import time
from urllib.parse import urljoin, urlunsplit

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


class WebFetchError(RuntimeError):
    """La page n'a pas pu être lue ; ``reason`` est une cause lisible."""

    def __init__(self, reason):
        super().__init__(reason)
        self.reason = reason


def _download(url):
    """Télécharge en validant chaque redirection et en se connectant à l'IP vérifiée."""
    deadline = time.monotonic() + TOTAL_DEADLINE_S
    with httpx.Client(timeout=_TIMEOUT, follow_redirects=False) as client:
        for _ in range(MAX_REDIRECTS + 1):
            try:
                parts, ip = resolve_public_url(url)
            except UnsafeUrl as error:
                raise WebFetchError(str(error)) from error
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
                    raise WebFetchError(f'la page répond {response.status_code}')
                kind = response.headers.get('content-type', '').split(';')[0].strip().lower()
                if kind not in _ACCEPTED:
                    raise WebFetchError('ce n’est pas une page de texte')
                body = bytearray()
                for chunk in response.iter_bytes():
                    body += chunk
                    if len(body) > MAX_BYTES:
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
