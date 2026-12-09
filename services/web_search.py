"""Recherche web mutualisée : une seule porte d'entrée, un fournisseur remplaçable.

Les agents appellent ``search()`` et ne connaissent jamais le fournisseur. Pour en
changer, il suffit de remplacer ``_serper`` par un autre adaptateur qui renvoie la
même forme : ``[{title, url, snippet}]``.

Fournisseur actuel : Serper (résultats Google, API payante à la requête).
Désactivé par défaut : ``WEB_SEARCH_ENABLED=true`` et ``SERPER_API_KEY`` requis.
"""
import os
import threading
import time

import requests

from services.scraper import _guarded_provider_call

_TIMEOUT_S = 8
_CACHE_TTL_S = 600
_CACHE_MAX = 200
_QUERY_MAX_CHARS = 200
_cache = {}
_cache_lock = threading.Lock()


class WebSearchError(RuntimeError):
    """La recherche a échoué ; ``reason`` est une cause lisible par l'utilisateur."""

    def __init__(self, reason):
        super().__init__(reason)
        self.reason = reason


def web_search_enabled():
    flag = os.environ.get('WEB_SEARCH_ENABLED', 'false').strip().lower() in ('1', 'true', 'yes', 'on')
    return flag and bool(os.environ.get('SERPER_API_KEY', '').strip())


def _serper(query, num):
    response = _guarded_provider_call(
        'serper', 'search', query,
        lambda: requests.post(
            'https://google.serper.dev/search',
            headers={'X-API-KEY': os.environ['SERPER_API_KEY'].strip(), 'Content-Type': 'application/json'},
            json={'q': query, 'num': num, 'gl': 'fr', 'hl': 'fr'},
            timeout=_TIMEOUT_S,
        ),
    )
    if response.status_code in (401, 403):
        raise WebSearchError('la recherche web n’est pas configurée correctement')
    if response.status_code == 429:
        raise WebSearchError('la limite de recherches est atteinte, réessayez plus tard')
    if response.status_code != 200:
        raise WebSearchError('le moteur de recherche ne répond pas')
    return [
        {'title': str(r.get('title') or '').strip(), 'url': str(r.get('link') or '').strip(),
         'snippet': str(r.get('snippet') or '').strip()}
        for r in (response.json().get('organic') or []) if isinstance(r, dict)
    ]


def search(query, num=5):
    """Résultats web [{title, url, snippet}] — jamais inventés, jamais plus de ``num``."""
    query = ' '.join(str(query or '').split())[:_QUERY_MAX_CHARS]
    if not query:
        raise WebSearchError('la recherche est vide')
    if not web_search_enabled():
        raise WebSearchError('la recherche web n’est pas activée')
    num = max(1, min(int(num), 10))
    key = (query.lower(), num)
    now = time.monotonic()
    with _cache_lock:
        hit = _cache.get(key)
        if hit and now - hit[0] < _CACHE_TTL_S:
            return [dict(r) for r in hit[1]]
    try:
        results = _serper(query, num)
    except WebSearchError:
        raise
    except requests.RequestException as error:
        raise WebSearchError('le moteur de recherche ne répond pas') from error
    # Seules des adresses http(s) sont gardées : un lien javascript: ou file: n'est jamais relayé.
    results = [r for r in results if r['url'].lower().startswith(('http://', 'https://')) and r['title']][:num]
    with _cache_lock:
        if len(_cache) >= _CACHE_MAX:
            _cache.pop(min(_cache, key=lambda k: _cache[k][0]))
        _cache[key] = (now, results)
    return [dict(r) for r in results]
