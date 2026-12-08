"""Nettoyage du texte visible des analyses.

Le moteur et le modèle de langage laissent parfois filtrer du vocabulaire
technique (tokens, clusters, codes internes, noms de champs). Ce module le
traduit en français courant. Il ne touche que les phrases, jamais les données
chiffrées ni les listes de mots.
"""
from __future__ import annotations

import re

_KNOWN_FIELDS = {
    "dominant_desire": "désir dominant",
    "dominant_emotion": "émotion dominante",
    "dominant_stance": "position dominante",
    "polarisation_score": "polarisation",
    "polarization_score": "polarisation",
    "opportunity_score": "opportunité",
    "confidence_score": "confiance",
}

_RULES = [
    # Renvois à la base de connaissances : (cf. [PSY-004]), [PSY-004], [confused_audience]
    (re.compile(r"\s*\((?:cf\.?|voir)\s*\[?PSY-\d+\]?\)", re.I), ""),
    (re.compile(r"\s*\[PSY-\d+\]", re.I), ""),
    (re.compile(r"\s*\[(?:[a-z0-9]+_)+[a-z0-9]+\]"), ""),
    # Scores internes présentés comme des comptes : (42.581 tokens), (9.548 TF-IDF)
    (re.compile(r"\s*\(\d{1,3}\.\d{3}(?:\s*(?:tokens?|tf-?idf))?\)", re.I), ""),
    (re.compile(r"\s*\((?:σ|sigma)\s*=\s*[\d.,]+[^)]*\)", re.I), ""),
    (re.compile(r"\s*\(dashboard\)", re.I), ""),
    # Vocabulaire technique -> français courant
    (re.compile(r"\btokens?\s+TF-?IDF\b", re.I), "mots clés"),
    (re.compile(r"\bTF-?IDF\b", re.I), "importance"),
    (re.compile(r"\btok/commentaire\b", re.I), "mots/commentaire"),
    (re.compile(r"\bmean\s+CRS\b", re.I), "Pertinence moyenne"),
    (re.compile(r"\bCRS\s+moyen\b", re.I), "pertinence moyenne"),
    (re.compile(r"\bcontext relevance score\b", re.I), "score de pertinence"),
    (re.compile(r"\bCRS\b"), "pertinence"),
    (re.compile(r"\btokens\b", re.I), "mots"),
    (re.compile(r"\btoken\b", re.I), "mot"),
    (re.compile(r"\bbigrams\b", re.I), "expressions"),
    (re.compile(r"\bbigram(?:me)?\b", re.I), "expression"),
]
_CLUSTER_LIST = re.compile(r"\(?\bclusters?\s*\[[^\]]*\]\)?", re.I)
_CLUSTER_WORD = re.compile(r"\bclusters\b", re.I)
_CLUSTER_ONE = re.compile(r"\bcluster\b", re.I)
_CLUSTER = re.compile(r"\bclusters?\s*(\d+)\b", re.I)
_SNAKE = re.compile(r"\b[a-zA-Z]+(?:_[a-zA-Z0-9]+)+\b")


def _snake(match: re.Match) -> str:
    word = match.group(0)
    known = _KNOWN_FIELDS.get(word.lower()) or word.replace("_", " ")
    return known[:1].upper() + known[1:] if word[:1].isupper() else known


def clean_text(text: str) -> str:
    if not isinstance(text, str) or len(text) < 8:
        return text
    out = text
    for pattern, repl in _RULES:
        out = pattern.sub(repl, out)
    out = _CLUSTER_LIST.sub("ce groupe", out)
    out = _CLUSTER.sub(lambda m: f"groupe {int(m.group(1)) + 1}", out)
    out = _CLUSTER_WORD.sub("groupes", out)
    out = _CLUSTER_ONE.sub("groupe", out)
    out = _SNAKE.sub(_snake, out)
    # « « cours compliqués » ou « *« cours compliqués »* -> un seul guillemet
    out = re.sub(r"«([\s*_]*)«\s*", lambda m: "« " + m.group(1).strip(), out)
    out = re.sub(r"\s*»([\s*_]*)»", lambda m: m.group(1).strip() + " »", out)
    out = re.sub(r"[ \t]{2,}", " ", out)
    out = re.sub(r"\s+([,.;])", r"\1", out)
    return out.strip() if out.strip() else text


def excerpt(text, limit: int) -> str:
    """Raccourcit un commentaire sans couper un mot, avec « … » s'il est tronqué."""
    t = " ".join(str(text or "").split())
    if len(t) <= limit:
        return t
    cut = t[:limit].rsplit(" ", 1)[0].rstrip(" ,;:-—")
    return (cut or t[:limit]) + "…"


# Anciennes analyses : extraits coupés net à ces longueurs, sans « … ».
_EXCERPT_KEYS = {"samples", "examples", "exemples", "exemple", "text"}
_OLD_CUTS = {90, 100, 130, 220}
_ENDS_OK = re.compile(r"[.!?…»\")\]]$")


def _fix_old_cut(text: str) -> str:
    if len(text) in _OLD_CUTS and not _ENDS_OK.search(text):
        return excerpt(text, len(text) - 1)
    return text


# Étiquettes affichées en puces : « famille_orpheline » -> « famille orpheline ».
_TAG_KEYS = {"signaux_mesures", "signaux"}


# Clés qui contiennent des données (listes de mots, formules), pas des phrases.
_SKIP_KEYS = {"top_tokens", "top_tfidf", "top_bigrams", "top_words", "keywords",
              "formule", "cluster_summary", "video_id", "url", "thumbnail_url",
              "id", "analysis_id", "strategy_id", "job_id", "user_id", "token",
              "comment_index"}  # texte exact des commentaires : preuve, jamais réécrite


def clean_analysis(obj, _key=None):
    """Nettoie récursivement les phrases d'une analyse (copie, ne modifie pas l'entrée)."""
    if isinstance(obj, dict):
        return {k: (v if k in _SKIP_KEYS else clean_analysis(v, k)) for k, v in obj.items()}
    if isinstance(obj, list):
        return [clean_analysis(v, _key) for v in obj]
    if isinstance(obj, str) and _key in _TAG_KEYS and "_" in obj:
        return obj.replace("_", " ").strip()
    if isinstance(obj, str) and " " in obj:
        if _key in _EXCERPT_KEYS:
            obj = _fix_old_cut(obj)
        return clean_text(obj)
    return obj
