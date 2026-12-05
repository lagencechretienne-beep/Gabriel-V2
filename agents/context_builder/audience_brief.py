# ═══════════════════════════════════════════════════════════════════════════
# CONTEXT BUILDER — Mémoire de l'entretien : l'audience et les repères d'expert
#
# Rôle unique : fournir au Tone Renderer deux blocs de texte courts.
#   1. audience_brief(full_result)  → ce que l'analyse du Psychologue a établi
#      sur l'audience (émotions, peurs, désirs, courant de pensée dominant,
#      profil estimé, personas). Le Stratège s'en sert pour CONFRONTER les
#      réponses du dirigeant au comportement réel de son audience.
#   2. expert_hints(dimension, ...) → quelques règles de la base stratégique
#      (RAG du Stratège), choisies selon le sujet de l'entretien en cours, pour
#      que la question posée soit celle d'un expert et pas une question générique.
#
# Contraintes (voix = latence) :
#   - aucun appel LLM ici ;
#   - tout est mis en cache (une fois par analyse, une fois par sujet) ;
#   - tout échec est silencieux : l'entretien continue sans ces blocs.
# ═══════════════════════════════════════════════════════════════════════════

from __future__ import annotations

import re
import threading

MAX_BRIEF_CHARS = 1400
MAX_HINTS_CHARS = 900

# Familles de la base stratégique (agents/stratege/rag/) utiles à chaque sujet d'entretien.
HINT_SOURCES_BY_DIMENSION = {
    "identity":       ["audience_to_offer_rules", "offer_design"],
    "vision":         ["audience_to_offer_rules", "winning_patterns"],
    "business_model": ["pricing_logic", "conversion", "offer_design"],
    "resources":      ["immediate_decision_rules", "social_format_rules"],
    "constraints":    ["immediate_decision_rules", "failed_patterns"],
    "history":        ["failed_patterns", "winning_patterns"],
    "objective":      ["immediate_decision_rules", "conversion"],
}

_lock = threading.Lock()
_brief_cache: dict[str, str] = {}
_hints_cache: dict[str, str] = {}


def _clean(value) -> str:
    return re.sub(r"\s+", " ", str(value or "").replace("*", "")).strip()


def _items(values, n: int) -> list[str]:
    out = []
    for v in values or []:
        if isinstance(v, dict):
            v = v.get("texte") or v.get("text") or v.get("label") or v.get("nom") or ""
        v = _clean(v)
        if v:
            out.append(v[:140])
        if len(out) >= n:
            break
    return out


def _emotions(full: dict) -> list[str]:
    emotions = full.get("emotions") or {}
    names = [_clean(e.get("emotion")) for e in emotions.get("repartition") or [] if isinstance(e, dict)]
    names = [n for n in names if n][:3]
    dominant = _clean((full.get("dashboard") or {}).get("dominant_emotion"))
    if dominant and dominant not in names:
        names.insert(0, dominant)
    return names[:3]


def build_audience_brief(full: dict) -> str:
    """Résumé compact et factuel de l'analyse. Chaîne vide si rien d'exploitable."""
    if not isinstance(full, dict) or not full:
        return ""
    psy = full.get("psychologie") or {}
    brief = full.get("brief") or {}
    asp = full.get("aspirations") or {}
    marketing = full.get("marketing") or {}
    lines: list[str] = []

    qui = _clean(brief.get("qui") or brief.get("who"))
    if qui:
        lines.append(f"Qui : {qui[:220]}")
    emos = _emotions(full)
    if emos:
        lines.append("Émotions dominantes : " + ", ".join(emos))
    for label, values in (
        ("Peurs", psy.get("peurs_implicites")),
        ("Frustrations", psy.get("frustrations")),
        ("Désirs cachés", psy.get("desirs_caches")),
        ("Objections", marketing.get("objections_visibles")),
    ):
        got = _items(values, 3)
        if got:
            lines.append(f"{label} : " + " | ".join(got))
    devenir = _clean(asp.get("ce_qu_ils_veulent_devenir"))
    if devenir:
        lines.append(f"Ce qu'ils veulent devenir : {devenir[:180]}")

    courants = full.get("courants_de_pensee") or {}
    tops = [c for c in courants.get("courants") or [] if isinstance(c, dict) and c.get("nom")][:3]
    if tops:
        parts = [f"{_clean(c['nom'])} ({c.get('pct', 0)} %)" for c in tops]
        lines.append("Courants de pensée mesurés : " + " ; ".join(parts))
        these = _clean(tops[0].get("these"))
        if these:
            lines.append(f"Courant dominant, ce qu'ils pensent : {these[:200]}")

    demo = full.get("demographique") or {}
    genre = demo.get("genre") or {}
    profil = []
    if genre.get("femmes") is not None and genre.get("hommes") is not None:
        profil.append(f"{genre.get('femmes')} % femmes / {genre.get('hommes')} % hommes")
    pays = _items((demo.get("localisation") or {}).get("pays"), 2)
    if pays:
        profil.append("pays : " + ", ".join(pays))
    metiers = _items(demo.get("metiers_probables"), 3)
    if metiers:
        profil.append("métiers probables : " + ", ".join(metiers))
    if profil:
        lines.append("Profil estimé (indices des commentaires, pas une mesure) : " + " ; ".join(profil))

    personas = [p for p in full.get("personas") or [] if isinstance(p, dict) and p.get("nom")][:3]
    if personas:
        lines.append("Personas : " + " ; ".join(
            _clean(p["nom"]) + (f" ({_clean(p.get('emotion_dominante'))})" if p.get("emotion_dominante") else "")
            for p in personas
        ))
    positionnement = _clean(marketing.get("positionnement_recommande"))
    if positionnement:
        lines.append(f"Positionnement suggéré par l'analyse : {positionnement[:180]}")

    text = "\n".join(lines)
    return text[:MAX_BRIEF_CHARS]


def audience_brief_for(user_id: str, analysis_id: str, loader) -> str:
    """Brief mis en cache par analyse. `loader(analysis_id, user_id)` renvoie l'entrée
    d'historique (contrôle de propriété fait par la base) ou None."""
    if not analysis_id:
        return ""
    key = f"{user_id}:{analysis_id}"
    with _lock:
        if key in _brief_cache:
            return _brief_cache[key]
    try:
        entry = loader(analysis_id, user_id) or {}
        brief = build_audience_brief(entry.get("full_result") or {})
    except Exception as e:  # l'entretien continue sans l'audience ; on réessaiera au tour suivant
        print(f"[ENTRETIEN] brief d'audience indisponible : {e}")
        return ""
    with _lock:
        if len(_brief_cache) > 500:
            _brief_cache.clear()
        _brief_cache[key] = brief
    return brief


def expert_hints(dimension_key: str, audience: str = "", search=None) -> str:
    """Repères de la base stratégique pour le sujet en cours. Mis en cache par sujet
    et par audience ; chaîne vide en cas d'échec (RAG absent, modèle non chargé…)."""
    sources = HINT_SOURCES_BY_DIMENSION.get(dimension_key)
    if not sources:
        return ""
    key = f"{dimension_key}:{hash(audience[:300])}"
    with _lock:
        if key in _hints_cache:
            return _hints_cache[key]
    hints = ""
    try:
        if search is None:
            from core import rag as _rag
            search = _rag.search_filtered
        from agents.context_builder.schema import DIMENSION_BY_KEY
        sujet = DIMENSION_BY_KEY.get(dimension_key, {}).get("label", dimension_key)
        results = search(f"{sujet} {audience[:300]}", "stratege", sources, top_k=3) or []
        parts, total = [], 0
        for r in results:
            snippet = _clean(r.get("text"))[:320]
            if snippet and total + len(snippet) <= MAX_HINTS_CHARS:
                parts.append(f"- {snippet}")
                total += len(snippet)
        hints = "\n".join(parts)
    except Exception as e:
        print(f"[ENTRETIEN] repères d'expert indisponibles ({dimension_key}) : {e}")
        return ""  # pas de mise en cache d'un échec : on réessaiera au tour suivant
    with _lock:
        if len(_hints_cache) > 200:
            _hints_cache.clear()
        _hints_cache[key] = hints
    return hints


def prompt_section(audience: str, hints: str) -> str:
    """Bloc ajouté au prompt du Tone Renderer. Vide si on n'a rien."""
    parts = []
    if audience:
        parts.append(
            "CE QUE L'ANALYSE DU PSYCHOLOGUE A ÉTABLI SUR L'AUDIENCE DE CE DIRIGEANT :\n"
            f"{audience}\n"
            "Usage : quand c'est pertinent, confronte la réponse du dirigeant à ces faits "
            "(ex. son offre répond-elle à la peur ou au désir dominant ? son prix est-il cohérent "
            "avec le profil estimé ?). Cite un fait précis, jamais tout le bloc. N'invente rien "
            "au-delà de ces lignes. Le profil démographique est une estimation : dis-le si tu l'utilises."
        )
    if hints:
        parts.append(
            "REPÈRES D'EXPERT (base stratégique de Gabriel) POUR CE SUJET :\n"
            f"{hints}\n"
            "Usage : sers-t'en pour rendre ta question plus précise et plus utile à la stratégie "
            "finale. Ne les cite pas, ne les récite pas."
        )
    return ("\n\n" + "\n\n".join(parts)) if parts else ""
