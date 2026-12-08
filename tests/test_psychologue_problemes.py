"""Vérifications des problèmes 4 et 14 à 33 du Psychologue (corrigés le 6/12/2026)."""
from collections import Counter

import pytest

import core.analyzer as analyzer


# ── 4. Un mode dégradé est toujours dit à l'écran ────────────────────────────

def test_avertissements_mode_degrade():
    assert analyzer.avertissements_qualite({"embedding_mode": "semantic"}, {"a": True, "b": True}) == []
    assert "simplifié" in analyzer.avertissements_qualite({"embedding_mode": "tfidf_fallback"})[0]
    assert "indisponible" in analyzer.avertissements_qualite(None)[0]
    rag_ko = analyzer.avertissements_qualite({"embedding_mode": "semantic"}, {"a": False, "b": False})
    assert len(rag_ko) == 1 and "Bibliothèque" in rag_ko[0]
    partiel = analyzer.avertissements_qualite({"embedding_mode": "semantic"}, {"a": True, "socio": False})
    assert "socio" in partiel[0]


def test_analyse_sans_lecture_du_sens_le_dit(monkeypatch, deterministic_vader):
    monkeypatch.setattr(analyzer, "call_llm", lambda *a, **k: '{"placeholder": true}')
    monkeypatch.setattr(analyzer, "_NLP_AVAILABLE", False)
    res = analyzer.analyze_comments([{"text": f"Avis numéro {i} sur la vidéo", "likes": 0} for i in range(8)], title="Sujet")
    assert res["meta"]["avertissements"], "une analyse dégradée doit porter un avertissement"
    assert res["meta"]["mode_lecture"] == "indisponible"


# ── 14. Pas de confiance auto-déclarée par l'IA présentée comme une mesure ──

def test_confiances_auto_declarees_retirees():
    d = analyzer._sans_note_auto_declaree({"detected_mechanisms": [{"mechanism": "X", "confidence": 0.9, "evidence": "e"}]})
    assert "confidence" not in d["detected_mechanisms"][0]
    assert "confidence_score" not in analyzer._INTERP_PSY_CLES | analyzer._INTERP_SOC_CLES
    p = analyzer._poids_honnete({"nom": "A", "confiance": 0.82, "poids": "30%"}, "Cluster 1", [{"cluster_id": 1, "pct": 27.4}])
    assert "confiance" not in p and p["poids"] == "27%" and p["poids_mesure"] is True


# ── 15. Une référence citée doit avoir été fournie ───────────────────────────

def test_regles_citees_verifiees():
    from core import rag
    cartes = rag.load_concept_cards("psychologie")[:2]
    ctx = rag.format_concept_cards_context(cartes, max_chars=4000)
    vraies = [c["id"] for c in cartes]
    d = analyzer._regles_verifiees({"rules_used": vraies + ["PSY-999", "SOC-005"]}, ctx)
    assert d["rules_used"] == vraies
    assert analyzer._regles_verifiees({"rules_used": ["PSY-001"]}, "")["rules_used"] == []
    # L'IA répond comme le prompt le demande, avec crochets : mesuré en direct, tout était rejeté.
    avec_crochets = analyzer._regles_verifiees(
        {"rules_used": [f"[{v}]" for v in vraies] + ["[001_codes_culturels]", " [PSY-999] "]}, ctx)
    assert avec_crochets["rules_used"] == vraies


# ── 17. Une partie vide est nommée, pas cachée ───────────────────────────────

def test_partie_vide_nommee_a_l_ecran(monkeypatch, deterministic_vader):
    assert analyzer.blocs_non_generes({"a": [], "b": {"x": 1}, "c": None}) == ["a", "c"]
    monkeypatch.setattr(analyzer, "call_llm", lambda *a, **k: '{"placeholder": true}')
    monkeypatch.setattr(analyzer, "_NLP_AVAILABLE", False)
    monkeypatch.setattr(analyzer.time, "sleep", lambda *_: None)
    res = analyzer.analyze_comments([{"text": f"Avis numéro {i} sur la vidéo", "likes": 0} for i in range(8)], title="Sujet")
    assert "lecture psychologique" in res["meta"]["blocs_non_generes"]
    assert any("non générées" in a for a in res["meta"]["avertissements"])


# ── 16/19. Lecture principale : assez de place, reprises en parallèle ───────

def test_reprises_lancees_ensemble(monkeypatch):
    import threading
    en_cours, pic, verrou = [0], [0], threading.Lock()
    budgets = {}

    def faux_llm(prompt, max_tokens=0, fast=False, label=""):
        budgets.setdefault(label, max_tokens)
        if label.endswith("_reprise"):
            with verrou:
                en_cours[0] += 1
                pic[0] = max(pic[0], en_cours[0])
            threading.Event().wait(0.3)
            with verrou:
                en_cours[0] -= 1
        return "{\"placeholder\": true}"

    monkeypatch.setattr(analyzer, "call_llm", faux_llm)
    monkeypatch.setattr(analyzer.time, "sleep", lambda *_: None)
    comments = [{"text": "Super vidéo", "likes": 1}]
    rs = analyzer.score_comments_math(comments, None, "Sujet")
    kpis, dist = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs)
    analyzer._analyze_main([(comments[0], 0.5)], "", "", kpis, dist)
    assert pic[0] == 2, "les reprises A et B doivent tourner en même temps"
    assert budgets["main_a"] >= 7000


# ── 20. L'IA lit un échantillon plus large et représentatif ─────────────────

def test_selection_representative():
    comments, layer1 = [], []
    for i in range(150):
        pos = "favorable" if i < 30 else "defavorable" if i < 90 else "neutre"
        score = 0.6 if pos == "favorable" else -0.6 if pos == "defavorable" else 0.0
        comments.append({"text": f"c{i}", "likes": i % 7})
        layer1.append({"score": score, "position": pos, "is_spam": i == 149})
    filtered, agg = analyzer._select_high_value(comments, layer1)
    assert len(filtered) == 80
    pos = Counter(layer1[comments.index(c)]["position"] for c, _ in filtered)
    # 30/149, 60/149, 59/149 de 80 → 16, 32, 32 (± 1) ; les neutres ne sont plus écartés
    assert abs(pos["favorable"] - 16) <= 1 and abs(pos["defavorable"] - 32) <= 1 and abs(pos["neutre"] - 32) <= 1
    assert all(c["text"] != "c149" for c, _ in filtered)
    assert agg["total_pertinents"] == 149


def test_petit_volume_tout_est_lu():
    comments = [{"text": f"c{i}", "likes": 0} for i in range(12)]
    layer1 = [{"score": 0.0, "position": "neutre"} for _ in comments]
    assert len(analyzer._select_high_value(comments, layer1)[0]) == 12


# ── 21. Le profil métier de l'utilisateur accompagne l'analyse ───────────────

def test_profil_metier_transmis_et_borne(monkeypatch):
    from core.orchestrator import Gabriel
    vus = {}
    monkeypatch.setattr(analyzer, "analyze_comments",
                        lambda comments, brain_context, *a, **k: vus.setdefault("ctx", brain_context) and {})
    Gabriel().run_psycho([{"text": "x"}], "vidéo", title="t", brain_context="Business : coaching")
    assert vus["ctx"] == "Business : coaching"
    sec = analyzer._section_metier("Business : coaching")
    assert "ne modifie jamais ce que disent les commentaires" in sec and "coaching" in sec
    assert analyzer._section_metier("") == ""


def test_job_analyse_passe_le_profil_de_l_utilisateur():
    src = open("app.py", encoding="utf-8").read()
    assert "brain_context=_brain_context" in src and "_get_user_profile(uid)" in src


# ── 22-25. Cartes choisies par des situations mesurées, envoyées complètes ───

def test_situations_mesurees():
    dash = {"emotion_distribution": {"frustration": 25, "colere": 20, "mefiance": 12},
            "positions": {"favorable": {"pct": 20}, "oppose": {"pct": 41}},
            "polarization_score": 40, "signal_distribution": {"question": 4}, "noise_ratio": 60}
    e = analyzer.etats_mesures(dash)
    assert {"frustration_elevee", "emotion_forte_negative", "resistance_au_message",
            "conflits_ingroup_outgroup", "mefiance_institutionnelle"} <= set(e)
    # le bruit ne déclenche plus « frustration » (problème 25)
    assert analyzer.etats_mesures({"noise_ratio": 90}) == []


def test_cartes_routees_et_completes():
    from core import rag
    cartes, regles = rag.load_concept_cards("psychologie"), rag.load_router_rules("psychologie")
    assert regles.get("dashboard_signal_mapping"), "router_rules.json doit être lu"
    choisies = [c["id"] for c in rag.select_cards_by_router(cartes, regles, ["frustration_elevee"])]
    assert choisies[:3] == regles["dashboard_signal_mapping"]["frustration_elevee"][:3]
    sans_situation = [c["id"] for c in rag.select_cards_by_router(cartes, regles, [])]
    assert sans_situation == regles["priority_cards"][:4]
    texte = rag.format_concept_cards_context([c for c in cartes if c["id"] == "PSY-001"], 4000)
    assert "Définition" in texte and "À vérifier" in texte and "Attention" in texte


def test_interpretations_recoivent_un_contexte_non_vide(monkeypatch):
    """Problème 25 : « Insight clé » lisait main_data['brief'], qui n'existe pas encore à ce moment-là."""
    prompts = []
    monkeypatch.setattr(analyzer, "call_llm", lambda p, **k: prompts.append(p) or '{"main_insight": "x"}')
    main = {"psychologie": {"mecanismes_psychologiques": "Biais de confirmation"},
            "culturel": {"visions_du_monde": "Défiance envers les élites"}}
    analyzer._generate_interpretation_psychologique(main, "")
    analyzer._generate_interpretation_socioculturelle(main, "")
    assert "Biais de confirmation" in prompts[0] and "Défiance envers les élites" in prompts[1]
    assert all("Insight clé" not in p for p in prompts)


# ── 26. Extraits de livres propres, sources citées existantes ────────────────

def test_extraits_bruites_ecartes():
    from core.rag import extrait_bruite
    assert extrait_bruite("# Extraits pertinents — 011.md --- id: \"011\" title: \"X\" author: \"Le Bon\"")
    assert extrait_bruite("BEHAVIORAL ECONOMICS TABLE OF CONTENTS 1. INTRODUCTION ...... 3 ...... 9 ...... 12 copyright 2020")
    index = " ".join(f"Word{chr(97 + i % 26)}x, {i * 3}," for i in range(20))
    assert extrait_bruite(index)
    assert not extrait_bruite("La frustration naît quand un but attendu est bloqué ; elle pousse à "
                              "l'objection ou au retrait selon l'énergie disponible (Dollard, 1939).")


def test_sources_citees_par_les_cartes_existent():
    import os
    from core import rag
    for dom in ("psychologie", "socioculturel"):
        dispo = {f.replace("extracted_", "") for f in os.listdir(f"agents/psychologue/rag/{dom}/raw_sources")}
        for carte in rag.load_concept_cards(dom):
            manquantes = [f for f in carte.get("source_files", []) if f not in dispo]
            assert not manquantes, (carte["id"], manquantes)


# ── 28. Les courants reçoivent de vrais commentaires (pas des paires brutes) ─

def test_courants_recoivent_les_commentaires(monkeypatch, deterministic_vader):
    vus = []
    monkeypatch.setattr(analyzer, "call_llm", lambda *a, **k: '{"placeholder": true}')
    monkeypatch.setattr(analyzer, "_NLP_AVAILABLE", False)
    monkeypatch.setattr(analyzer.time, "sleep", lambda *_: None)
    monkeypatch.setattr(analyzer, "_courants_de_pensee", lambda comments, title="": vus.append(comments) or {})
    comments = [{"text": f"Avis numéro {i} sur la vidéo", "likes": 0} for i in range(10)]
    comments.append({"text": "https://spam.example", "likes": 0})
    analyzer.analyze_comments(comments, title="Sujet")
    recus = vus[0]
    assert all(isinstance(c, dict) and "text" in c for c in recus)
    assert len(recus) == 10 and all("spam.example" not in c["text"] for c in recus)


# ── 30. Le PDF reprend toute l'analyse, état d'esprit compris ───────────────

def test_pdf_complet():
    import io
    pypdf = pytest.importorskip("pypdf")
    from services.gen_pdf import generate_analysis_pdf
    full = {
        "meta": {"total_commentaires": 150, "avertissements": ["Lecture du sens en mode simplifié."]},
        "kpis": {"engagement": {"score": 62, "label": "Fort"}, "alignement": {"score": None, "label": "Non mesuré"}},
        "interpretation": {"tension_centrale": {"interpretation": "Vouloir croire sans être dupe."},
                           "psychologique": {"main_insight": "Ils doutent des promesses.", "fears": ["Être trahis"]},
                           "socio_culturelle": {"main_insight": "Deux camps se répondent.", "cultural_codes": ["Ironie"]}},
        "courants_de_pensee": {"courants": [{"nom": "Défiance", "pct": 42.5, "nb_commentaires": 51, "exemples": ["Ils se servent."]}]},
        "marketing": {"angles_de_contenu": ["Montrer les coulisses"]},
        "identitaire": {"recit_dominant": "Le peuple contre les élites"},
        "marches_caches": {"angle_differentiant": "Les déçus silencieux"},
        "transformation": {"le_pont": {"message_de_passage": "Je veux pouvoir y croire"}},
        "personas": [{"nom": "Paul", "etat_esprit": "Lassé mais attentif"}],
    }
    pdf = generate_analysis_pdf({"full_result": full, "title": "Test"}, include_strategy=False)
    texte = " ".join(p.extract_text() for p in pypdf.PdfReader(io.BytesIO(pdf)).pages)
    texte = " ".join(texte.split())
    for attendu in ("mode simplifié", "Non mesuré", "Vouloir croire sans être dupe", "Ils doutent des promesses", "Deux camps se répondent",
                    "Défiance", "Montrer les coulisses", "Le peuple contre les élites", "Les déçus silencieux",
                    "Je veux pouvoir y croire", "Lassé mais attentif"):
        assert attendu in texte, attendu


def test_etat_bibliotheque_enregistre_quand_elle_repond(monkeypatch, deterministic_vader):
    """Constaté en direct le 6/12 : l'état de la bibliothèque n'était plus enregistré,
    l'écran annonçait « indisponible » alors que cartes et extraits étaient chargés."""
    from core import rag
    monkeypatch.setattr(analyzer, "call_llm", lambda *a, **k: '{"placeholder": true}')
    monkeypatch.setattr(analyzer, "_NLP_AVAILABLE", False)
    monkeypatch.setattr(analyzer.time, "sleep", lambda *_: None)
    monkeypatch.setattr(rag, "ensure_loaded", lambda agent: True)
    monkeypatch.setattr(rag, "search", lambda q, agent, top_k=4: [{"text": "Extrait", "source": "x", "score": 0.8}])
    res = analyzer.analyze_comments([{"text": f"Avis numéro {i} sur la vidéo", "likes": 0} for i in range(8)], title="Sujet")
    assert all(res["meta"]["rag"].values())
    assert not any("Bibliothèque" in a for a in res["meta"]["avertissements"])


def test_pas_de_note_ia_sur_livrables_ni_de_commentaire_sur_chiffre_absent(monkeypatch):
    """Vu à l'écran le 6/12 : « Confiance 0.88 » notée par l'IA, et un commentaire sur un alignement non mesuré."""
    monkeypatch.setattr(analyzer, "call_llm", lambda *a, **k:
                        '{"lecture_sujet": {"conclusion": "x", "score_confiance": 0.88}}')
    liv = analyzer._generate_livrables_ia([], "", "", {}, {"embedding_mode": "semantic"}, {"x": {"conclusion": "y"}}, {})
    assert "score_confiance" not in liv["lecture_sujet"]
    comments = [{"text": "Très bonne vidéo", "likes": 1}]
    rs = analyzer.score_comments_math(comments, None, "Sujet")
    kpis, _ = analyzer.calculate_math_kpis(comments, [r["score"] for r in rs], scored=rs, nlp_data=None)
    assert kpis["alignement"]["score"] is None and "pas pu être mesuré" in kpis["alignement"]["description"]


# ── 15 (suite). Une étiquette d'extrait ne ressemble pas à un identifiant de carte ──

def test_extrait_de_livre_sans_crochets_de_carte():
    from core import rag
    res = [{"source": "001_codes_culturels", "text": "texte"}]
    assert "[001_codes_culturels]" in rag.format_context(res)  # comportement des autres agents inchangé
    ctx = rag.format_context(res, crochets=False)
    assert "[001_codes_culturels]" not in ctx and "001_codes_culturels" in ctx
