"""L'entretien du Stratège s'appuie sur l'analyse du Psychologue et sur sa base stratégique,
sans appel LLM supplémentaire et sans jamais casser si l'un des deux manque."""
from agents.context_builder import audience_brief as ab
from agents.stratege import _build_psycho_context

FULL = {
    "brief": {"qui": "Des jeunes actifs qui veulent réussir sans sacrifier leur famille"},
    "dashboard": {"dominant_emotion": "espoir"},
    "emotions": {"repartition": [{"emotion": "frustration"}, {"emotion": "espoir"}]},
    "psychologie": {"peurs_implicites": ["Rester bloqué", "Décevoir ses proches"], "desirs_caches": ["Être reconnu"]},
    "courants_de_pensee": {"dominant": "La réussite sans sacrifice", "courants": [
        {"nom": "La réussite sans sacrifice", "these": "On peut tout concilier.", "pct": 40.0},
        {"nom": "Le travail avant tout", "these": "Il faut tout donner.", "pct": 20.0},
    ], "pct_sans_opinion": 40.0},
    "demographique": {"genre": {"femmes": 60, "hommes": 40}, "localisation": {"pays": ["France"]}, "metiers_probables": ["commercial"]},
    "personas": [{"nom": "Léa", "emotion_dominante": "espoir"}],
}


def setup_function():
    ab._brief_cache.clear()
    ab._hints_cache.clear()


def test_brief_reprend_les_faits_mesures_et_signale_l_estimation():
    text = ab.build_audience_brief(FULL)
    assert "La réussite sans sacrifice (40.0 %)" in text
    assert "60 % femmes / 40 % hommes" in text and "pas une mesure" in text
    assert "Rester bloqué" in text and "espoir" in text and "Léa" in text
    assert len(text) <= ab.MAX_BRIEF_CHARS


def test_brief_vide_ou_ancienne_analyse_sans_courants():
    assert ab.build_audience_brief({}) == ""
    old = {k: v for k, v in FULL.items() if k not in ("courants_de_pensee", "demographique")}
    text = ab.build_audience_brief(old)
    assert "Courants" not in text and "Profil estimé" not in text and "Qui :" in text


def test_brief_charge_une_seule_fois_par_analyse_et_survit_a_une_panne():
    calls = []

    def loader(aid, uid):
        calls.append((aid, uid))
        return {"full_result": FULL}

    assert ab.audience_brief_for("u1", "a1", loader)
    ab.audience_brief_for("u1", "a1", loader)
    assert calls == [("a1", "u1")]

    def broken(aid, uid):
        raise RuntimeError("base injoignable")

    assert ab.audience_brief_for("u1", "a2", broken) == ""
    assert ab.audience_brief_for("u1", "a2", loader)  # une panne n'est pas mise en cache
    assert ab.audience_brief_for("u1", "", loader) == ""


def test_reperes_d_expert_routes_par_sujet_et_mis_en_cache():
    seen = []

    def search(query, agent, sources, top_k=3):
        seen.append((agent, tuple(sources)))
        return [{"text": "Un prix d'entrée bas lève l'objection du risque.", "source": "pricing_logic"}]

    hints = ab.expert_hints("business_model", "audience", search=search)
    assert "prix d'entrée" in hints
    assert seen == [("stratege", ("pricing_logic", "conversion", "offer_design"))]
    ab.expert_hints("business_model", "audience", search=search)
    assert len(seen) == 1
    assert ab.expert_hints("inconnu", search=search) == ""


def test_reperes_d_expert_silencieux_si_le_rag_echoue():
    def broken(*a, **k):
        raise RuntimeError("modèle absent")

    assert ab.expert_hints("history", search=broken) == ""


def test_section_de_prompt():
    assert ab.prompt_section("", "") == ""
    section = ab.prompt_section("Qui : X", "- règle")
    assert "PSYCHOLOGUE" in section and "REPÈRES D'EXPERT" in section and "N'invente rien" in section


def test_l_orchestrateur_passe_le_contexte_au_rendu(monkeypatch):
    from agents.context_builder import orchestrator as orch

    monkeypatch.setattr(orch.db, "get_analysis_by_id", lambda aid, uid: {"full_result": FULL})
    monkeypatch.setattr(orch.ab, "expert_hints", lambda dim, audience="": f"- repère {dim}")
    ctx = orch._context_for("u1", "a1", "business_model")
    assert "La réussite sans sacrifice" in ctx and "repère business_model" in ctx
    assert "PSYCHOLOGUE" not in orch._context_for("u1", "", "business_model")


def test_intro_ne_pretend_pas_connaitre_l_audience_sans_analyse():
    from agents.context_builder import orchestrator as orch

    assert orch._intro_utterance(True)["display_text"].startswith("Je connais déjà votre audience")
    assert "Je connais déjà" not in orch._intro_utterance(False)["display_text"]


def test_le_stratege_recoit_courants_et_profil_estime():
    ctx = _build_psycho_context(FULL)
    assert ctx["courants_de_pensee"]["dominant"] == "La réussite sans sacrifice"
    assert ctx["courants_de_pensee"]["courants"][0]["pct"] == 40.0
    assert ctx["profil_audience_estime"]["pays"] == ["France"]
    assert "estimation" in ctx["profil_audience_estime"]["nature"]
    assert "courants_de_pensee" not in _build_psycho_context({})
