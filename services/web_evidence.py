"""Du texte de question à des sources web numérotées, prêtes pour un agent.

Flux borné, sans boucle : 1 recherche, au plus 3 pages lues en parallèle,
10 s d'attente au maximum. Une page illisible est remplacée par son extrait de
recherche : rien n'est inventé pour combler un trou.
"""
import threading
import time
from collections import defaultdict, deque
from concurrent.futures import ThreadPoolExecutor, wait

from services.web_fetch import WebFetchError, fetch_page
from services.web_search import WebSearchError, search

MAX_PAGES = 3
PAGE_CHARS = 2000
CONTEXT_CHARS = 8000
PAGES_DEADLINE_S = 10
MAX_SEARCHES_PER_HOUR = 20

# shortcut: compteur en mémoire, valable pour un seul processus ; à déplacer en
# base si Gabriel tourne un jour avec plusieurs processus.
_recent = defaultdict(deque)
_recent_lock = threading.Lock()


def _allow(user_id):
    now = time.monotonic()
    with _recent_lock:
        stamps = _recent[str(user_id)]
        while stamps and now - stamps[0] > 3600:
            stamps.popleft()
        if len(stamps) >= MAX_SEARCHES_PER_HOUR:
            return False
        stamps.append(now)
        return True


def _read(url):
    try:
        return fetch_page(url, max_chars=PAGE_CHARS)['text']
    except (WebFetchError, Exception):  # une page en échec ne doit jamais faire échouer la réponse
        return ''


def gather_web_evidence(query, user_id, n_results=5):
    """{'context': texte numéroté [n], 'sources': [{n, title, url}]} ou lève WebSearchError."""
    if not _allow(user_id):
        raise WebSearchError('vous avez atteint la limite de recherches web de l’heure')
    results = search(query, num=n_results)
    if not results:
        raise WebSearchError('aucun résultat de recherche')
    pool = ThreadPoolExecutor(max_workers=MAX_PAGES)
    try:
        futures = {i: pool.submit(_read, r['url']) for i, r in enumerate(results[:MAX_PAGES])}
        wait(futures.values(), timeout=PAGES_DEADLINE_S)
        pages = {i: f.result() for i, f in futures.items() if f.done()}
    finally:
        pool.shutdown(wait=False, cancel_futures=True)
    blocks, sources = [], []
    for i, r in enumerate(results):
        n = i + 1
        body = pages.get(i) or r['snippet']
        blocks.append(f"[{n}] {r['title']}\n{r['url']}\n{body}")
        sources.append({'n': n, 'title': r['title'], 'url': r['url']})
    return {'context': '\n\n'.join(blocks)[:CONTEXT_CHARS], 'sources': sources}
