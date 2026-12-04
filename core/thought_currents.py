"""Courants de pensée d'une audience, mesurés sur les commentaires.

Principe (règle Gabriel : « signaux observables », rien d'inventé) :
1. L'IA lit les commentaires numérotés, nomme 2 à 6 courants de pensée (ce que les
   gens pensent, la philosophie ou les valeurs derrière, une orientation idéologique
   seulement si elle est explicite) et rattache chaque commentaire à un courant.
2. Le code compte : le pourcentage d'un courant = nombre de commentaires rattachés /
   commentaires lus. Les exemples affichés sont de vrais commentaires rattachés.

L'IA ne fournit jamais de pourcentage : si elle en écrit, ils sont ignorés.
"""
from __future__ import annotations

import re
from typing import Callable

MAX_COMMENTS = 150
MAX_CHARS = 240
MAX_CURRENTS = 6

PROMPT = """Tu es analyste en sociologie des opinions. Voici {n} commentaires numérotés laissés sous un contenu{sujet}.

Ta mission : identifier les COURANTS DE PENSÉE présents dans ces commentaires, puis rattacher chaque commentaire au courant qu'il exprime.

Un courant de pensée = une manière partagée de voir le sujet (une thèse, des valeurs, une philosophie de vie), pas une émotion ni un simple « merci ».
- Entre 2 et {max_c} courants, distincts les uns des autres, nommés en français courant (3 à 6 mots).
- "these" : ce que pensent ces personnes, en une phrase claire.
- "philosophie" : la philosophie ou les valeurs sous-jacentes, en une phrase.
- "orientation" : orientation idéologique UNIQUEMENT si les commentaires l'expriment clairement (ex. « libéral », « conservateur », « écologiste », « anticapitaliste »), sinon "non marquée".
- "commentaires" : la liste des NUMÉROS des commentaires qui expriment ce courant. Un numéro n'apparaît que dans un seul courant. Les commentaires sans opinion (remerciements, blagues, hors sujet) ne sont rattachés à aucun courant.
- N'écris aucun pourcentage : ils seront calculés à partir de tes rattachements.

Réponds uniquement en JSON :
{{"courants": [{{"nom": "...", "these": "...", "philosophie": "...", "orientation": "...", "commentaires": [1, 4, 7]}}]}}

Commentaires :
{lignes}
"""


def _clean(value) -> str:
    return re.sub(r"\s+", " ", str(value or "").replace("*", "")).strip()


def _texts(comments) -> list[str]:
    out = []
    for c in comments or []:
        text = c.get("text") if isinstance(c, dict) else c
        text = _clean(text)
        if text:
            out.append(text)
        if len(out) >= MAX_COMMENTS:
            break
    return out


def build_prompt(texts: list[str], title: str = "") -> str:
    lignes = "\n".join(f"{i}. {t[:MAX_CHARS]}" for i, t in enumerate(texts, 1))
    sujet = f" intitulé « {_clean(title)[:160]} »" if _clean(title) else ""
    return PROMPT.format(n=len(texts), sujet=sujet, max_c=MAX_CURRENTS, lignes=lignes)


def measure(raw: dict, texts: list[str]) -> dict:
    """Transforme la réponse de l'IA en mesure : comptes réels, % calculés, exemples réels."""
    n = len(texts)
    taken: set[int] = set()
    courants = []
    for c in (raw or {}).get("courants") or []:
        if not isinstance(c, dict):
            continue
        nom = _clean(c.get("nom"))
        if not nom:
            continue
        idx = []
        for v in c.get("commentaires") or []:
            try:
                i = int(v)
            except (TypeError, ValueError):
                continue
            if 1 <= i <= n and i not in taken:
                taken.add(i)
                idx.append(i)
        if not idx:
            continue
        orientation = _clean(c.get("orientation"))
        courants.append({
            "nom": nom,
            "these": _clean(c.get("these")),
            "philosophie": _clean(c.get("philosophie")),
            "orientation": "" if orientation.lower() in ("", "non marquée", "non marquee", "aucune", "neutre") else orientation,
            "nb_commentaires": len(idx),
            "pct": round(len(idx) / n * 100, 1) if n else 0.0,
            "exemples": [texts[i - 1][:MAX_CHARS] for i in idx[:3]],
        })
    courants.sort(key=lambda c: c["nb_commentaires"], reverse=True)
    courants = courants[:MAX_CURRENTS]
    classes = sum(c["nb_commentaires"] for c in courants)
    return {
        "courants": courants,
        "dominant": courants[0]["nom"] if courants else "",
        "commentaires_lus": n,
        "commentaires_classes": classes,
        "pct_sans_opinion": round((n - classes) / n * 100, 1) if n else 0.0,
        "methode": "Chaque commentaire est rattaché à un courant ; les pourcentages sont des comptes de commentaires.",
    }


def analyze_thought_currents(comments, title: str = "", *, llm: Callable[..., str], parse: Callable[..., dict]) -> dict:
    """Appel unique au LLM puis mesure. Renvoie {} si moins de 10 commentaires exploitables."""
    texts = _texts(comments)
    if len(texts) < 10:
        return {}
    raw = parse(llm(build_prompt(texts, title), max_tokens=3500, fast=False, label="courants_de_pensee"),
                label="courants_de_pensee")
    result = measure(raw if isinstance(raw, dict) else {}, texts)
    return result if result["courants"] else {}
