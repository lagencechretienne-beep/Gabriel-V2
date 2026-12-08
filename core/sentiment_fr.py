"""Ton (positif / négatif) d'un commentaire, en français d'abord.

Pourquoi ce module : l'outil VADER ne connaît que l'anglais. Sur 150 vrais
commentaires français notés à la main (tests/fixtures/psychologue_gold_lisnard.json),
il reconnaissait le bon ton dans 13 % des cas et ne voyait que 6 commentaires
négatifs sur 110.

Méthode (même principe que VADER, transposé au français) :
- un lexique de mots et d'expressions notés de -4 à +4 ;
- une négation (« pas », « jamais », « rien »…) dans les 3 mots précédents inverse
  et atténue le mot (×-0,74) ;
- un intensificateur (« très », « vraiment »…) renforce, un atténuateur (« un peu »)
  adoucit ;
- après « mais », ce qui suit compte plus (×1,5) et ce qui précède moins (×0,5) ;
- les MAJUSCULES et les points d'exclamation renforcent ;
- le total est ramené entre -1 et +1 par x / √(x² + 15), comme VADER.

Les commentaires écrits en anglais restent notés par VADER.

Limite connue : l'ironie et le sarcasme ne sont pas détectés par le lexique
(« Super, encore une réforme… » reste positif).
"""
from __future__ import annotations

import math
import re
import unicodedata

ALPHA = 15.0
NEGATION_SCALAR = -0.74
BOOST = 0.293
CAPS_BOOST = 0.733


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    return "".join(ch for ch in text if not unicodedata.combining(ch)).replace("œ", "oe").replace("æ", "ae")


# ── Lexique : clés sans accents, valeurs de -4 à +4 ─────────────────────────
_POS = {
    3.2: "magistral magistrale magistrales exceptionnel exceptionnelle exceptionnels felicitations "
         "merveilleux merveilleuse admirable admirables brillant brillante brillants",
    3.0: "genial geniale geniaux excellent excellente excellents excellentes magnifique magnifiques "
         "formidable formidables fantastique fantastiques adore adorent adorons adorable sublime",
    2.6: "bravo parfait parfaite parfaitement perle perles chapeau superbe remarquable remarquables "
         "impressionnant impressionnante passionnant passionnante",
    2.3: "super top meilleur meilleure meilleurs ravi ravie heureux heureuse heureusement fier fiere "
         "respect bienveillant bienveillante bienveillance eclairant eclairante limpide pertinent "
         "pertinente pertinents pertinence finesse recommande recommandons recommandable",
    2.0: "aime aimons aimez aiment adorerais merci mercis remercie remerciements content contente "
         "contents enthousiaste enthousiasme espoir joie bonheur reussi reussie reussite succes "
         "efficace efficaces honnete honnetes sincere sinceres fiable fiables competent competente "
         "talent talentueux bonne courage soutien soutiens soutenir utile "
         "utiles approuve interessant interessante interessants passionne",
    1.5: "bien clair claire clairs serieux serieuse confiance lucide lucides accord valide merite "
         "progres solution solutions espere esperons chance gratitude plaisir convaincu convaincue "
         "convaincant convaincante inspiration inspirant inspirante",
    1.0: "bon bons vrai vraie verite enfin sage interessee motive motivee continuez",
    0.8: "beau belle beaux belles",
}
_NEG = {
    3.2: "escroc escrocs escroquerie mafieux mafieuse mafieuses corrompu corrompus corrompue corruption "
         "traitre traitres trahison abject abjecte ignoble ignobles immonde",
    2.8: "honteux honteuse scandaleux scandaleuse revoltant revoltante inadmissible inacceptable "
         "degoute degoutee degoutant ecoeure ecoeuree ecoeurant arnaque arnaques arnaqueur voleur "
         "voleurs voyou voyous pourri pourris pourrie haine deteste detestent catastrophique "
         "desastreux desastreuse nauseabond nauseabonds nauseabonde horrible horribles merde "
         "mensonger mensongere",
    2.6: "honte scandale menteur menteurs menteuse mensonge mensonges fraude fraudes frauduleux "
         "imposture imposteur imposteurs catastrophe desastre pire mepris meprisant meprisante "
         "traitrise manipulation manipulateur propagande ridicule ridicules debile stupide idiot "
         "idiots cons connard abruti lamentable pitoyable affreux affreuse terrible terribles",
    2.3: "nul nulle nuls nulles mauvais mauvaise mauvaises ruine ruines ruiner ruineux detruire "
         "detruit detruisent destruction effondrement dangereux dangereuse danger decu decue decus "
         "decevant decevante deception colere enerve enervant rage furieux insupportable injuste "
         "injustice baratin baratineur baratineurs mascarade guignol guignols marionnette "
         "marionnettes pantin pantins delirant delirante absurde mentent mentir trompe trompent "
         "tromper trompez violent violente violence tue tuer abus abuse racket magouille magouilles "
         "asservi asservie asservis triste tristesse arrogant arrogante opportuniste arriviste",
    2.0: "con connerie degager dehors bannir piege pieges berner leurre suspect suspecte suspects "
         "louche douteux douteuse mefiance mefiant delire peur echec echecs inquietant inquietante "
         "angoisse frustrant frustrante frustration marre saoule saoulent souler malheur dommage "
         "inutile inutiles soumission mort mourir abattoir appauvrir penaliser penalisant gaspillage "
         "clown clowns blabla discutable incapable incapables derive derives autoritaire "
         "autoritaires decadence faux fausse fausses chiant galere probleme problemes crise crises "
         "inegalites inegalite pauvrete macronard macronards fatigant",
    1.5: "malheureusement crainte inquiet inquiete fatigue doute doutes erreur erreurs flou floue "
         "illusion soumis bots bot dette cher chere chers chomage chomeurs mal rigolo naivete naif "
         "complique compliquee confus confuse purger ecarter bla sketch socialo craint",
}
LEXICON: dict[str, float] = {}
for _score, _words in _POS.items():
    for _w in _words.split():
        LEXICON[_w] = _score
for _score, _words in _NEG.items():
    for _w in _words.split():
        LEXICON[_w] = -_score

# Expressions de plusieurs mots (cherchées avant les mots seuls ; leurs mots ne
# comptent alors plus individuellement).
EXPRESSIONS: dict[str, float] = {
    "pas mal": 1.5, "pas de souci": 1.0, "sans doute": 0.0, "bonne chance": 1.8, "mille mercis": 3.0,
    "tout a fait d accord": 2.0, "c est clair": 1.0, "bon travail": 2.6, "bon boulot": 2.6,
    "poudre aux yeux": -2.3, "pas net": -2.0, "pas nette": -2.0, "langue de bois": -2.0,
    "cheval de troie": -2.0, "en pire": -2.3, "pas de quoi pavoiser": -1.8,
    "tomber dans le panneau": -2.0, "tombent dans le panneau": -2.0, "anguille sous roche": -1.8,
    "jamais de la vie": -1.8, "fin de la blague": -1.2, "a l os": -1.5, "foutage de gueule": -2.8,
    "se moque de nous": -2.3, "se moquent de nous": -2.3, "prendre les gens pour des cons": -2.8,
    "ras le bol": -2.3, "en a marre": -2.0, "trop cher": -2.0, "ca ne marche pas": -2.0,
    "ne sert a rien": -2.0, "ne servent a rien": -2.0, "servent strictement a rien": -2.3,
    "a rien faire": -1.5, "rien a faire": -1.0, "a bon entendeur": -0.5, "tourner sa veste": -2.0,
    "pouce effectue": 1.5, "pas d accord": -1.8, "va dans le bon sens": 2.0,
    "pas terrible": -1.8, "rien a redire": 2.0, "aucune reponse": -1.8, "en retard": -1.5,
    "trop long": -1.5, "trop longue": -1.5, "au rendez vous": 1.5, "hate de": 1.8,
    "source d inspiration": 2.3, "continuez comme ca": 2.0, "continuez ainsi": 2.0,
    "plein les poches": -2.0, "perte de temps": -2.3,
}
_EXPR_RE = sorted(EXPRESSIONS, key=len, reverse=True)

NEGATIONS = {"pas", "jamais", "rien", "aucun", "aucune", "ni", "sans", "nullement", "guere"}
BOOSTERS = {"tres", "vraiment", "tellement", "trop", "totalement", "completement", "absolument",
            "extremement", "hyper", "super", "grave", "si", "particulierement", "hautement",
            "incontestablement", "profondement", "terriblement", "carrement"}
DAMPENERS = {"peu", "assez", "plutot", "legerement", "presque", "moyennement"}

EMOJIS = {
    "😡": -3.0, "🤬": -3.2, "😠": -2.5, "👎": -2.3, "🤮": -3.0, "💩": -2.5, "😢": -2.0, "😭": -2.0,
    "🤨": -1.0, "😳": -1.0, "🙄": -1.5, "😒": -1.8, "😤": -2.0, "😞": -2.0,
    "❤": 2.5, "❤️": 2.5, "😍": 3.0, "🥰": 3.0, "👍": 2.0, "👏": 2.5, "🙏": 2.0, "💪": 1.8,
    "😊": 1.5, "☺": 1.5, "🙂": 1.0, "🔥": 1.2, "💯": 1.8, "✨": 1.0, "🌹": 1.5,
}

_EN_WORDS = {"the", "and", "is", "are", "this", "that", "you", "it", "of", "to", "was", "with",
             "for", "not", "have", "but", "they", "what", "so", "very", "great", "good", "love"}
_FR_WORDS = {"le", "la", "les", "et", "est", "un", "une", "des", "de", "du", "que", "qui", "pas",
             "je", "il", "elle", "nous", "vous", "ils", "ce", "c", "pour", "sur", "dans", "en",
             "au", "mais", "on", "son", "sa", "ses", "tout", "merci", "bravo", "a"}

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def is_english(text: str) -> bool:
    toks = _TOKEN_RE.findall(_fold(text))
    en = sum(t in _EN_WORDS for t in toks)
    fr = sum(t in _FR_WORDS for t in toks)
    return en >= 2 and en > fr


def _lookup(tok: str):
    if tok in LEXICON:
        return LEXICON[tok]
    for suffix in ("es", "s", "e", "x"):
        if tok.endswith(suffix) and len(tok) - len(suffix) >= 3 and tok[: -len(suffix)] in LEXICON:
            return LEXICON[tok[: -len(suffix)]]
    return None


def score_fr(text: str) -> float:
    """Ton d'un texte français, entre -1 (très négatif) et +1 (très positif)."""
    raw = text or ""
    folded = _fold(raw)
    tokens = _TOKEN_RE.findall(folded)
    raw_words = re.findall(r"[^\W\d_]+", raw)
    shouting = sum(1 for w in raw_words if len(w) >= 3 and w.isupper())
    caps_differ = 0 < shouting < len([w for w in raw_words if len(w) >= 3])
    caps_words = {_fold(w) for w in raw_words if len(w) >= 3 and w.isupper()} if caps_differ else set()

    # Expressions d'abord : on les remplace par un marqueur pour ne pas recompter leurs mots.
    joined = " " + " ".join(tokens) + " "
    expr_hits = []
    for expr in _EXPR_RE:
        pattern = " " + expr + " "
        while pattern in joined:
            start = joined.index(pattern)
            prefix_tokens = joined[:start].split()
            expr_hits.append((len(prefix_tokens), EXPRESSIONS[expr]))
            joined = joined[:start] + " " + " ".join(["_"] * len(expr.split())) + " " + joined[start + len(pattern):]
    tokens = joined.split()

    sentiments = [0.0] * len(tokens)
    expr_at = dict(expr_hits)

    for i, tok in enumerate(tokens):
        val = expr_at.get(i) if tok == "_" else _lookup(tok)
        if not val:
            continue
        # « super » ou « trop » devant un autre mot noté = intensificateur, pas un mot positif.
        if tok in BOOSTERS and i + 1 < len(tokens) and _lookup(tokens[i + 1]) is not None:
            continue
        window = tokens[max(0, i - 3):i]
        for j, prev in enumerate(reversed(window), 1):
            scalar = BOOST if prev in BOOSTERS else -BOOST if prev in DAMPENERS else 0.0
            if scalar:
                scalar *= (1.0, 0.95, 0.9)[j - 1]
                val += scalar if val > 0 else -scalar
        if tok in caps_words:
            val += CAPS_BOOST if val > 0 else -CAPS_BOOST
        # Négation proche : « pas », « jamais »… (« ne » seul est ambigu, il ne compte pas).
        # « je ne recommande pas » : la négation encadre le verbe.
        after_ne = any(w in ("ne", "n") for w in tokens[max(0, i - 2):i]) and any(
            w in NEGATIONS or w == "plus" for w in tokens[i + 1:i + 3])
        if (any(w in NEGATIONS for w in window) or after_ne) and tok not in NEGATIONS:
            val *= NEGATION_SCALAR
        sentiments[i] = val

    # « mais » : ce qui suit l'emporte.
    if "mais" in tokens:
        k = tokens.index("mais")
        sentiments = [v * 0.5 if idx < k else v * 1.5 if idx > k else v for idx, v in enumerate(sentiments)]

    total = sum(sentiments)
    for emo, val in EMOJIS.items():
        n = raw.count(emo)
        if n:
            total += val * min(n, 2)

    if total:
        bangs = min(raw.count("!"), 4) * 0.292
        total += bangs if total > 0 else -bangs
    return round(total / math.sqrt(total * total + ALPHA), 4) if total else 0.0


def tone_score(text: str, vader=None) -> float:
    """Ton entre -1 et +1 : VADER si le texte est en anglais, le lexique français sinon."""
    if vader is not None and is_english(text or ""):
        return round(vader.polarity_scores(text)["compound"], 4)
    return score_fr(text)
