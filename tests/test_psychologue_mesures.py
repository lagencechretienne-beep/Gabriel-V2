"""Vérifications des mesures du Psychologue (problèmes 5 à 13, corrigés le 6/12/2026).

Chaque test reprend un défaut constaté sur de vrais commentaires et vérifie qu'il
ne revient pas. Le jeu de référence (tests/fixtures/psychologue_gold_lisnard.json)
contient 150 commentaires YouTube réels dont le ton a été noté à la main ; le second
jeu (psychologue_gold_general.json) a été écrit avant tout réglage du lexique.
"""
import json
from pathlib import Path

import pytest

import core.analyzer as analyzer
from core.nlp_engine import compute_pure_statistical_deliverables
from core.sentiment_fr import score_fr, tone_score

FIX = Path(__file__).parent / "fixtures"


def _gold(name):
    return json.loads((FIX / f"{name}.json").read_text(encoding="utf-8"))["commentaires"]


def _label(x):
    return "positif" if x > 0.25 else "negatif" if x < -0.25 else "neutre"


def _score(comments, nlp=None, title="Sujet"):
    return analyzer.score_comments_math(comments, nlp, title)


# ── 5. Le ton est lu en français ────────────────────────────────────────────

@pytest.mark.parametrize("name, minimum, max_inverse", [
    ("psychologue_gold_lisnard", 0.60, 0.06),   # avant : 20/150 (13 %)
    ("psychologue_gold_general", 0.90, 0.03),   # avant : 11/40 (28 %)
])
def test_ton_francais_sur_jeux_notes_a_la_main(name, minimum, max_inverse):
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    vader = SentimentIntensityAnalyzer()
    gold = _gold(name)
    pred = [_label(tone_score(x["texte"], vader)) for x in gold]
    exact = sum(p == x["ton"] for p, x in zip(pred, gold)) / len(gold)
    inverse = sum({p, x["ton"]} == {"positif", "negatif"} for p, x in zip(pred, gold)) / len(gold)
    assert exact >= minimum, exact
    assert inverse <= max_inverse, inverse


def test_ton_phrases_qui_echouaient():
    assert score_fr("Je suis très déçu et en colère") < -0.5
    assert score_fr("J'adore, magnifique intervention, bravo") > 0.5
    assert score_fr("Je ne recommande pas") < 0
    assert score_fr("Ce n'est pas terrible") < 0
    assert score_fr("Pas mal du tout") > 0
    assert score_fr("C'est bien expliqué mais beaucoup trop long") < 0.25
    assert score_fr("La vidéo dure 12 minutes") == 0


def test_anglais_reste_note_par_vader():
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    assert tone_score("It's shameful, I am very angry", SentimentIntensityAnalyzer()) < -0.5


# ── 6. Un ton nul n'est plus « confusion » ───────────────────────────────────

def test_ton_nul_donne_neutre_et_non_confusion():
    [r] = _score([{"text": "Il a quitté son parti il y a neuf mois", "likes": 3}])
    assert r["emotion"] == "neutre"
    dash = analyzer._compute_dashboard([r] * 3, None, 3, "Sujet")
    assert "neutre" not in dash["emotion_distribution"]
    assert dash["no_emotion_pct"] == 100.0


# ── 7. Les « j'aime » ne changent pas le sens d'un commentaire ───────────────

def test_jaime_amplifient_sans_inverser():
    texte = "C'est une honte, je suis écœuré"
    rs = _score([{"text": texte, "likes": n} for n in (0, 50, 2000)])
    assert all(r["score"] < 0 for r in rs)
    assert all(r["position"] != "favorable" for r in rs)
    assert abs(rs[2]["score"]) >= abs(rs[0]["score"])
    [neutre] = _score([{"text": "Il a quitté son parti il y a neuf mois", "likes": 5000}])
    assert neutre["score"] == 0


# ── 8. Une critique forte n'est pas du spam ──────────────────────────────────

def test_critiques_fortes_ne_comptent_pas_comme_spam():
    comments = [{"text": "C'est une honte absolue, un scandale, ce menteur nous prend pour des idiots", "likes": 2}] * 10
    rs = _score(comments)
    kpis, dist = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs)
    assert kpis["authenticite"]["score"] >= 60
    assert dist["spam_exclus"] == 0


def test_vrai_spam_exclu_des_mesures():
    comments = [{"text": "https://spam.example", "likes": 0}, {"text": "Merci, excellent travail", "likes": 1}]
    rs = _score(comments)
    assert rs[0]["is_spam"] and rs[0]["score"] == 0
    kpis, dist = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs)
    assert dist["total"] == 1 and dist["spam_exclus"] == 1


# ── 9. Les mots sont reconnus entiers ────────────────────────────────────────

@pytest.mark.parametrize("texte, emotion_interdite", [
    ("Le gouvernement doit rendre des comptes", "enthousiasme"),   # « go »
    ("Stop à cette politique", "admiration"),                       # « top »
    ("Un projet de développement durable", "tristesse"),            # « dur »
])
def test_pas_d_emotion_sur_un_morceau_de_mot(texte, emotion_interdite):
    [r] = _score([{"text": texte, "likes": 0}])
    assert r["emotion"] != emotion_interdite


def test_relatif_qui_n_est_pas_une_question():
    [r] = _score([{"text": "Le maire qui a fermé la plage quand il pleuvait", "likes": 0}])
    assert "question" not in r["signals"]
    [q] = _score([{"text": "Qui finance cette campagne ?", "likes": 0}])
    assert "question" in q["signals"]


def test_radical_marque_d_une_etoile():
    assert analyzer._has_term("j'hésite encore", "hésit*")
    assert not analyzer._has_term("le gouvernement", "go")


# ── 10. L'alignement mesure le lien avec le sujet ────────────────────────────

def test_alignement_vient_de_la_pertinence():
    comments = [{"text": "Très bonne analyse, merci", "likes": 1}, {"text": "Ma recette de gâteau", "likes": 0}]
    nlp = {"relevance_scores": [0.6, 0.05], "embedding_mode": "semantic"}
    rs = _score(comments, nlp)
    kpis, _ = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs, nlp_data=nlp)
    assert kpis["alignement"]["score"] == 50
    kpis_tfidf, _ = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs,
                                                 nlp_data={"embedding_mode": "tfidf_fallback"})
    assert kpis_tfidf["alignement"]["score"] is None
    assert kpis_tfidf["alignement"]["label"] == "Non mesuré"


# ── 11. Un long message sans rapport est compté hors sujet ───────────────────

def test_hors_sujet_inclut_les_messages_sans_rapport():
    comments = [{"text": "Quelqu'un connaît un garagiste près de Lyon pour ma voiture", "likes": 0},
                {"text": "Excellent, bravo pour cette analyse", "likes": 3}]
    nlp = {"relevance_scores": [0.03, 0.5], "embedding_mode": "semantic"}
    rs = _score(comments, nlp)
    dash = analyzer._compute_dashboard(rs, nlp, 2, "Sujet")
    assert dash["noise_ratio"] == 50.0
    assert dash["positions"]["hors_sujet"]["count"] == dash["fiabilite"]["commentaires_hors_sujet"] == 1


# ── 12. Un seul chiffre par mot ──────────────────────────────────────────────

def test_une_seule_polarisation_une_seule_opportunite_un_seul_favorable():
    gold = _gold("psychologue_gold_lisnard")
    comments = [{"text": x["texte"], "likes": x["likes"]} for x in gold]
    nlp = {"relevance_scores": [0.4] * len(comments), "embedding_mode": "semantic"}
    rs = _score(comments, nlp)
    kpis, _ = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs, nlp_data=nlp)
    dash = analyzer._compute_dashboard(rs, nlp, len(comments), "Sujet")
    assert kpis["polarisation"]["score"] == round(dash["polarization_score"]) == round(dash["polarisation_detail"]["score"])
    assert kpis["opportunite"]["score"] == round(dash["opportunity_score"])
    camps = compute_pure_statistical_deliverables(rs, {"cluster_summary": []}, comments)["repartition_camps"]["camps"]
    assert abs(camps["favorable"]["pct"] - dash["positions"]["favorable"]["pct"]) < 0.2


def test_polarisation_camps():
    assert analyzer.polarisation_camps(0.5, 0.5) == 100
    assert analyzer.polarisation_camps(0.28, 0.04) == 8
    assert analyzer.polarisation_camps(0.9, 0.0) == 0


# ── 13. « analysés » et « lus par l'IA » ne se confondent plus ───────────────

def test_compteurs_distincts(monkeypatch, deterministic_vader):
    monkeypatch.setattr(analyzer, "call_llm", lambda *a, **k: '{"placeholder": true}')
    monkeypatch.setattr(analyzer, "_NLP_AVAILABLE", False)
    comments = [{"text": f"Commentaire neutre numéro {i} sur le sujet", "likes": 0} for i in range(12)]
    comments += [{"text": "Excellent, merci beaucoup", "likes": 5}] * 6
    res = analyzer.analyze_comments(comments, title="Sujet")
    meta = res["meta"]
    assert meta["commentaires_analyses"] == res["dashboard"]["fiabilite"]["commentaires_analyses"] == 18
    assert meta["commentaires_lus_par_ia"] <= meta["commentaires_analyses"]
