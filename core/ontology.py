"""Objets analytiques du Psychologue (schéma 2.0) — première tranche : sujets et douleurs.

Partage des rôles :
- l'IA PROPOSE des sujets et des douleurs, et cite les identifiants des commentaires qui les portent ;
- le code VÉRIFIE (identifiants réels, libellés acceptables, appui minimal) et CALCULE tous les chiffres.
Aucun pourcentage ne vient de l'IA. Un champ qu'on ne sait pas remplir vaut None, jamais une valeur inventée.

Ajout pur : le bloc `ontology` et l'index `comment_index` s'ajoutent au résultat ; rien d'existant n'est modifié.
Coupure d'urgence : variable d'environnement GABRIEL_ONTOLOGY=off.
"""
import hashlib
import os
import re
import unicodedata
from typing import Literal, Optional

from pydantic import BaseModel

SCHEMA_VERSION = "2.0"
MAX_CLASSIFIED = 200      # shortcut: plafond de commentaires lus par l'IA (temps de chargement) ; à relever si on découpe en lots
MAX_TEXT = 400
WAIT_S = 60              # attente maximale après le bloc parallèle de l'analyse
MIN_SUPPORT = 2           # co-occurrence : au moins 2 commentaires en commun
# Force d'un objet (nombre de commentaires n, part p sur les commentaires classés) :
#   dominante : n >= 5 et p >= 10 % · signal faible : un seul commentaire, ou moins de 2 % des classés ·
#   secondaire : le reste. Un signal faible est gardé et montré comme tel, jamais dans un top.
def force(n, pct):
    if n >= 5 and pct >= 10:
        return "dominant"
    return "weak_signal" if n <= 1 or pct < 2 else "secondary"
TOP_N = 5

# Mots vides : un sujet fait d'eux seuls n'est pas un thème (l'ancien « ont »).
_VIDES = set("""le la les un une de du des en et est il elle je tu nous vous ils elles on que qui quoi ou où
mais car si pas ne plus très tres même meme alors donc bien tout ce cet cette ces se sa son ses leur leurs
dans mon ma mes ton ta tes votre notre au aux avec pour sur par sans sous ont a ai as avait avaient avons avez
suis es sommes êtes etes sont était etait été ete être etre avoir fait faire va vont c ça ca y d l j n qu s
chose choses truc gens trop vraiment""".split())


def enabled():
    return os.getenv("GABRIEL_ONTOLOGY", "on").strip().lower() not in ("off", "0", "false", "non")


# ─── Index des commentaires (identifiants stables) ──────────────────────────────

def build_comment_index(comments, layer1):
    """Un identifiant par commentaire, attribué sur la liste brute (c1, c2…) : il reste stable
    entre le calcul, l'enregistrement et la relecture. Les commentaires du spam ne sont pas éligibles."""
    index = []
    for i, c in enumerate(comments or []):
        sig = layer1[i] if i < len(layer1 or []) else {}
        text = str((c or {}).get("text") or "").strip() if isinstance(c, dict) else ""
        if not text:
            continue
        index.append({
            "id": f"c{i + 1}",
            "text": text[:MAX_TEXT],
            "likes": int((c.get("likes") or 0) if isinstance(c.get("likes"), (int, float)) else 0),
            "emotion": sig.get("emotion") or None,
            "sentiment": sig.get("sentiment") or None,
            "eligible": not sig.get("is_spam"),
        })
    return index


def _to_classify(index):
    """Commentaires envoyés à l'IA : tous les éligibles s'ils tiennent sous le plafond, sinon les plus aimés."""
    elig = [c for c in index if c["eligible"]]
    if len(elig) <= MAX_CLASSIFIED:
        return elig
    return sorted(elig, key=lambda c: -c["likes"])[:MAX_CLASSIFIED]


# ─── Contrat typé ────────────────────────────────────────────────────────────────

class Metrics(BaseModel):
    eligible_comments: int
    classified_comments: int
    count: int
    prevalence_pct: float
    explicit_count: Optional[int] = None
    explicit_prevalence_pct: Optional[float] = None
    implicit_count: Optional[int] = None
    coverage_pct: float
    rank_by_prevalence: int
    emotion_distribution: dict
    emotional_intensity: Optional[float] = None


class Evidence(BaseModel):
    comment_ids: list
    explicit_comment_ids: Optional[list] = None
    implicit_comment_ids: Optional[list] = None
    counterevidence_comment_ids: Optional[list] = None
    # sufficient : appui suffisant · limited : peu de commentaires · implicit_only : douleur jamais dite, seulement lue entre les lignes
    evidence_status: Literal["sufficient", "limited", "implicit_only"]
    strength: Literal["dominant", "secondary", "weak_signal"]


class Relation(BaseModel):
    target_id: str
    type: Literal["co_occurs_with"]
    basis: dict


class Interpretation(BaseModel):
    observation: Optional[str] = None
    psychological_hypothesis: Optional[str] = None
    plain_language_explanation: Optional[str] = None
    scientific_reference_ids: Optional[list] = None
    alternative_explanations: Optional[list] = None
    limitations: Optional[list] = None


class Presentation(BaseModel):
    headline: str
    short_description: Optional[str] = None


class AnalyticalObject(BaseModel):
    schema_version: str = SCHEMA_VERSION
    object_id: str
    type: Literal["topic", "pain"]
    canonical_label: str
    metrics: Metrics
    evidence: Evidence
    relations: list
    interpretation: Interpretation
    presentation: Presentation


# ─── Appel IA (proposition seulement) ───────────────────────────────────────────

PROMPT_VERSION = "ontologie-2.2"


def build_prompt(batch, target=""):
    lignes = "\n".join(f'{c["id"]}: {c["text"][:280]}' for c in batch)
    return f"""Tu es chercheur en analyse du comportement humain. Tu lis des commentaires publics{(' sur « ' + target[:120] + ' »') if target else ''}.

ÉTAPE 1 — Nomme les SUJETS et les DOULEURS présents.
- SUJET : un thème de conversation réel, en 1 à 6 mots (ex. « Inflation », « Prix jugé trop élevé », « Qualité du service client »).
  Couvre aussi les avis POSITIFS et neutres (ex. « Satisfaction envers la formation »), pas seulement les critiques. Jamais un mot outil.
- DOULEUR : une difficulté, un manque ou une souffrance vécue par les auteurs (ex. « Peur de se faire arnaquer »).
- Au plus 6 sujets et 6 douleurs, distincts entre eux. N'en invente pas pour atteindre ce nombre.
- Un objet porté par un seul commentaire est permis s'il est significatif (il sera montré comme signal faible).
- Clés : T1, T2… pour les sujets ; P1, P2… pour les douleurs.

ÉTAPE 2 — Relis CHAQUE commentaire, un par un, et dis ce qu'il porte réellement.
- Pour chaque identifiant, une chaîne : les clés des sujets, et pour les douleurs la clé suivie de E ou de I.
  E (DITE) seulement si l'auteur exprime lui-même ce qu'il vit ou ressent (« je suis fatigué de… », « on se fait avoir »).
  I (SUGGÉRÉE) si la douleur se déduit d'une critique, d'une accusation ou d'une ironie sans que l'auteur parle de son vécu.
  En cas de doute : I. Exemple : "c12": "T1 P2E", "c13": "T3 P1I".
- "-" si le commentaire ne porte aucun des objets (remerciement, blague, hors sujet). Ne force aucun rattachement.
- Ne rattache un commentaire que si son texte le justifie. Tous les identifiants de la liste doivent apparaître.

ÉTAPE 3 — Pour chaque objet :
"observation" : ce que disent les commentaires (1 phrase, faits seulement) ;
"hypothesis" : hypothèse psychologique prudente, au conditionnel, en mots courants (1 phrase) ;
"plain" : explication simple pour un non-spécialiste (1 phrase) ;
"alternatives" : 1 ou 2 autres explications possibles ; "limits" : 1 ou 2 limites de cette lecture ; "headline" : titre court.

Interdits : diagnostic clinique ; nom de biais, de théorie ou d'auteur inventé ou non nécessaire ; citation ou référence ;
pourcentage (le code compte lui-même) ; mise en forme (pas d'astérisques).

Réponds en JSON strict :
{{"topics": [{{"key": "T1", "label": "...", "observation": "...", "hypothesis": "...", "plain": "...", "alternatives": ["..."], "limits": ["..."], "headline": "..."}}],
 "pains": [{{"key": "P1", "label": "...", ...}}],
 "assignments": {{"c1": "T1 P1E", "c2": "-"}}}}

Commentaires :
{lignes}"""


def from_assignments(raw):
    """Convertit le format « un commentaire, une ligne » (v2.1) en listes d'identifiants par objet.
    Le format plus ancien (identifiants listés dans chaque objet) passe tel quel."""
    assign = (raw or {}).get("assignments")
    if not isinstance(assign, dict):
        return raw
    par_cle = {}
    for cid, val in assign.items():
        for tok in re.findall(r"[TP]\d+[EI]?", str(val or "").upper()):
            par_cle.setdefault(tok[:-1] if tok[-1] in "EI" else tok, []).append((str(cid), tok[-1] if tok[-1] in "EI" else ""))
    out = {"topics": [], "pains": []}
    for kind in ("topics", "pains"):
        for item in raw.get(kind) or []:
            if not isinstance(item, dict):
                continue
            liens = par_cle.get(str(item.get("key", "")).upper(), [])
            item = dict(item)
            if kind == "topics":
                item["comment_ids"] = [c for c, _ in liens]
            else:  # une douleur sans E ni I est comptée comme suggérée : prudence
                item["explicit_ids"] = [c for c, m in liens if m == "E"]
                item["implicit_ids"] = [c for c, m in liens if m != "E"]
            out[kind].append(item)
    out["_unassigned_declared"] = sum(1 for v in assign.values() if not re.search(r"[TP]\d", str(v or "").upper()))
    out["_assignments_seen"] = len(assign)
    return out


# ─── Validation et calcul (code seul) ───────────────────────────────────────────

def _norm(s):
    s = unicodedata.normalize("NFKD", str(s or "").lower())
    return "".join(ch for ch in s if not unicodedata.combining(ch))


# Marques de la première personne du singulier (FR + EN) : « je », « j' », « moi », « mon »… / « I », « my », « me ».
# « nous » et « on » sont exclus : « ils nous saoulent », « on a pas besoin de lui » accompagnent surtout des accusations.
_PREMIERE_PERSONNE = re.compile(
    r"(?i)(?<![\wàâäéèêëîïôöùûüç])(?:[jm]['’]|(?:je|moi|me|mon|ma|mes|perso|i|my)(?![\wàâäéèêëîïôöùûüç]))")


def label_ok(label):
    """Un libellé acceptable contient au moins un mot plein : « Inflation » ou « Solitude » sont valables,
    « ont » ou « les gens » ne le sont pas. La longueur ne juge pas la qualité, les preuves si."""
    mots = re.findall(r"[a-zà-ÿœ'-]+", str(label or "").lower())
    vides = {_norm(v) for v in _VIDES}
    return any(_norm(m) not in vides and len(m) > 2 for m in mots)


def _object_id(kind, label):
    return f"{kind}_{hashlib.sha1(_norm(label).strip().encode()).hexdigest()[:10]}"


def _ids(raw, known):
    """Garde les identifiants réellement lus par l'IA, sans doublon, dans l'ordre."""
    out, seen = [], set()
    for x in raw or []:
        x = str(x).strip().lower()
        if x.isdigit():          # l'IA renvoie parfois 12 ou "12" au lieu de "c12"
            x = f"c{x}"
        if x in known and x not in seen:
            seen.add(x)
            out.append(x)
    return out


def _txt(v):
    v = str(v or "").strip()
    return v or None


def _liste(v):
    if isinstance(v, str):
        v = [v]
    out = [str(x).strip() for x in (v or []) if str(x).strip()]
    return out or None


def build_objects(raw, index, classified_ids):
    """Transforme la proposition de l'IA en objets validés, chiffres calculés ici."""
    by_id = {c["id"]: c for c in index}
    known = set(classified_ids)
    n_cls = len(classified_ids)
    n_elig = sum(1 for c in index if c["eligible"])
    coverage = round(n_cls / n_elig * 100, 1) if n_elig else 0.0
    rejected = []
    objets = []

    for kind, key in (("topic", "topics"), ("pain", "pains")):
        vus = set()
        for item in (raw or {}).get(key) or []:
            if not isinstance(item, dict):
                continue
            label = re.sub(r"\s+", " ", str(item.get("label") or "")).strip(" .;:")
            # La force (signal faible…) est qualifiée par le code, pas écrite par l'IA dans le libellé.
            label = re.sub(r"^(signal faible|tendance dominante|ph[ée]nom[èe]ne secondaire)\s*[:\-–]\s*", "", label, flags=re.I)
            label = re.sub(r"\s*\((signal faible|tendance dominante|ph[ée]nom[èe]ne secondaire)\)\s*$", "", label, flags=re.I)
            if not label_ok(label):
                rejected.append({"type": kind, "label": label, "reason": "libellé trop pauvre"})
                continue
            oid = _object_id(kind, label)
            if oid in vus:
                continue
            if kind == "pain":
                # « Dite » exige que l'auteur parle de lui-même ; sinon (accusation, ironie) on rétrograde en « suggérée ».
                exp_ia = _ids(item.get("explicit_ids"), known)
                exp = [i for i in exp_ia if _PREMIERE_PERSONNE.search(by_id[i]["text"])]
                imp = [i for i in exp_ia if i not in exp] + [i for i in _ids(item.get("implicit_ids"), known) if i not in exp_ia]
                ids = exp + imp
            else:
                exp = imp = None
                ids = _ids(item.get("comment_ids"), known)
            if not ids:
                rejected.append({"type": kind, "label": label, "reason": "aucun commentaire vérifié"})
                continue
            vus.add(oid)
            emo = {}
            for i in ids:
                e = by_id[i].get("emotion")
                if e:
                    emo[e] = emo.get(e, 0) + 1
            objets.append({
                "object_id": oid, "type": kind, "canonical_label": label,
                "_ids": ids, "_exp": exp, "_imp": imp, "_emo": emo, "_item": item,
            })

    # Rang par prévalence, par type ; relations de co-occurrence entre tous les objets.
    sorties = []
    for kind in ("topic", "pain"):
        du_type = sorted((o for o in objets if o["type"] == kind), key=lambda o: -len(o["_ids"]))
        for rang, o in enumerate(du_type, 1):
            ids, item = o["_ids"], o["_item"]
            rel = []
            for autre in objets:
                if autre is o:
                    continue
                communs = len(set(ids) & set(autre["_ids"]))
                if communs >= MIN_SUPPORT:
                    rel.append({"target_id": autre["object_id"], "type": "co_occurs_with",
                                "basis": {"shared_comments": communs,
                                          "pct_of_source": round(communs / len(ids) * 100, 1)}})
            rel.sort(key=lambda r: -r["basis"]["shared_comments"])
            pct = round(len(ids) / n_cls * 100, 1) if n_cls else 0.0
            obj = AnalyticalObject(
                object_id=o["object_id"], type=kind, canonical_label=o["canonical_label"],
                metrics=Metrics(
                    eligible_comments=n_elig, classified_comments=n_cls, count=len(ids), prevalence_pct=pct,
                    explicit_count=len(o["_exp"]) if kind == "pain" else None,
                    explicit_prevalence_pct=(round(len(o["_exp"]) / n_cls * 100, 1) if n_cls else 0.0) if kind == "pain" else None,
                    implicit_count=len(o["_imp"]) if kind == "pain" else None,
                    coverage_pct=coverage, rank_by_prevalence=rang,
                    emotion_distribution=dict(sorted(o["_emo"].items(), key=lambda kv: -kv[1])),
                ),
                evidence=Evidence(
                    comment_ids=ids,
                    explicit_comment_ids=o["_exp"], implicit_comment_ids=o["_imp"],
                    evidence_status=("implicit_only" if kind == "pain" and not o["_exp"]
                                     else "sufficient" if force(len(ids), pct) != "weak_signal" else "limited"),
                    strength=force(len(ids), pct),
                ),
                relations=rel,
                interpretation=Interpretation(
                    observation=_txt(item.get("observation")),
                    psychological_hypothesis=_txt(item.get("hypothesis")),
                    plain_language_explanation=_txt(item.get("plain")),
                    alternative_explanations=_liste(item.get("alternatives")),
                    limitations=_liste(item.get("limits")),
                ),
                presentation=Presentation(headline=_txt(item.get("headline")) or o["canonical_label"],
                                          short_description=_txt(item.get("observation"))),
            )
            sorties.append(obj.model_dump())
    return sorties, rejected


def _bloc(status, reason=None, objects=None, index=None, classified=0, rejected=None, collected=None):
    objects = objects or []
    index = index or []
    n_elig = sum(1 for c in index if c["eligible"])
    top = lambda k: [o["object_id"] for o in objects if o["type"] == k and o["evidence"]["strength"] != "weak_signal"][:TOP_N]
    faibles = lambda k: [o["object_id"] for o in objects if o["type"] == k and o["evidence"]["strength"] == "weak_signal"]
    assignes = {i for o in objects for i in o["evidence"]["comment_ids"]}
    return {
        "schema_version": SCHEMA_VERSION,
        "status": status,              # pending | complete | unavailable
        "reason": reason,
        "method": "llm_proposition_code_validation",
        "prompt_version": PROMPT_VERSION,
        # Chaîne des dénominateurs, chacune vérifiable :
        # collectés ⊇ avec texte ⊇ éligibles (hors spam) ⊇ classés (envoyés à l'IA) ⊇ rattachés à au moins un objet.
        "collected_comments": collected if collected is not None else len(index),
        "empty_comments": (collected - len(index)) if collected is not None else 0,
        "excluded_comments": sum(1 for c in index if not c["eligible"]),
        "eligible_comments": n_elig,
        "not_sent_comments": n_elig - classified if status == "complete" else n_elig,
        "classified_comments": classified,
        "assigned_comments": len(assignes),
        "unassigned_comments": classified - len(assignes) if status == "complete" else 0,
        "coverage_pct": round(classified / n_elig * 100, 1) if n_elig else 0.0,
        "objects": objects,
        "top_topics": top("topic"),
        "top_pains": top("pain"),
        "weak_topics": faibles("topic"),
        "weak_pains": faibles("pain"),
        "rejected": rejected or [],
        "limits": [
            "Les sujets et douleurs sont proposés par l'IA puis vérifiés par le code ; les pourcentages sont calculés sur les commentaires classés.",
        ] + ([f"Seuls {classified} commentaires sur {n_elig} ont été classés (les plus aimés)."] if classified < n_elig else []),
    }


def unavailable(reason, index):
    return _bloc("unavailable", reason, index=index)


def pending(index):
    """Classement lancé, pas encore revenu : l'écran affiche « en cours » et se met à jour seul."""
    return _bloc("pending", None, index=index)


def build_ontology(comments, layer1, llm, parse, target=""):
    """Point d'entrée. Ne lève jamais : un échec donne un bloc « unavailable » avec sa raison."""
    index = build_comment_index(comments, layer1)
    batch = _to_classify(index)
    if len(batch) < 5:
        return _bloc("unavailable", "Trop peu de commentaires pour dégager des sujets et des douleurs.", index=index), index
    try:
        raw = from_assignments(parse(llm(build_prompt(batch, target), max_tokens=7000, fast=True, label="ontologie"), "ontologie"))
        objets, rejetes = build_objects(raw, index, [c["id"] for c in batch])
    except Exception as e:
        print(f"[ONTOLOGY] classement indisponible : {e}")
        return _bloc("unavailable", "Le classement des sujets et des douleurs n'a pas abouti.", index=index), index
    return _bloc("complete", None, objets, index, len(batch), rejetes, collected=len(comments or [])), index
