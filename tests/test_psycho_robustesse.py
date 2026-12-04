"""Garde-fous constatés sur une vraie analyse (24/11/2026)."""
from core import analyzer, llm_client


def test_patience_face_a_la_saturation_couvre_plus_d_une_minute():
    p = llm_client.RETRY_RESILIENT
    total = sum(min(2 ** i, p.max_delay) for i in range(p.max_attempts - 1))
    assert total >= 75


def test_cles_accentuees_ramenees_aux_cles_lues_par_les_ecrans():
    out = analyzer._normalize_keys({"métier": "x", "état_esprit": "y", "quête_de_sens": "z", "metier_bis": 1})
    assert {"metier", "etat_esprit", "quete_de_sens"} <= set(out)


def test_deux_personas_ne_portent_jamais_le_meme_nom():
    ps = analyzer._distinct_names([
        {"nom": "Les Gardiens Déçus", "metier": ["Enseignant (contractuel)"]},
        {"nom": "Autre"},
        {"nom": "Les Gardiens Déçus", "metier": ["Artisan"]},
    ])
    noms = [p["nom"] for p in ps]
    assert len(set(noms)) == 3 and noms[2] == "Les Gardiens Déçus · Artisan"


def test_le_persona_hybride_connait_les_deux_premiers(monkeypatch):
    prompts = []

    def faux_llm(prompt, **kw):
        prompts.append(prompt)
        n = len(prompts)
        return '{"nom": "Persona %d", "poids": "30%%", "etat_esprit": "état %d"}' % (n, n)

    monkeypatch.setattr(analyzer, "call_llm", faux_llm)
    monkeypatch.setattr(analyzer, "_ground_persona_against_clusters", lambda *a, **k: None)
    ps = analyzer._analyze_personas([({"text": "a"}, 0.5)], "", {}, {}, nlp_data={}, dashboard={})
    assert len(ps) == 3
    assert "PERSONAS DÉJÀ CRÉÉS" in prompts[2] and "Persona 1" in prompts[2] and "Persona 2" in prompts[2]
    assert "PERSONAS DÉJÀ CRÉÉS" not in prompts[0]


def test_repartition_des_emotions_reprend_la_mesure():
    main = {"emotions": {"repartition": [{"emotion": "Nostalgie éducative", "pourcentage": 14}], "dominante": "Colère"}}
    analyzer._aligner_emotions_sur_mesure(main, {"emotion_distribution": {"confusion": 38.0, "admiration": 19.3, "colere": 6.0}})
    rep = main["emotions"]["repartition"]
    assert [r["emotion"] for r in rep] == ["Confusion", "Admiration", "Colère"]
    assert [r["pourcentage"] for r in rep] == [38, 19, 6]
    assert main["emotions"]["dominante"] == "Confusion"


def test_poids_mesure_ou_signale_comme_estimation():
    clusters = [{"cluster_id": 0, "pct": 41.6}]
    p = analyzer._poids_honnete({"poids": "34%", "cluster_source": "groupe 1"}, "Cluster 0", clusters)
    assert p["poids"] == "42%" and p["poids_mesure"] is True and p["cluster_source"] == "Cluster 0"
    h = analyzer._poids_honnete({"poids": "34%"}, "hybride", clusters)
    assert h["poids"] == "≈ 34% (estimation)" and h["poids_mesure"] is False


def test_persona_eclate_par_l_ia_est_recolle():
    p = {"nom": "X", "tension_existentielle": "Tension entre :", "poles": ["fierté vs honte", "désir vs peur"],
         "histoire_interieure": {"monologue": "Ils m'ont fait croire que j'étais nul."}}
    analyzer._recoller_persona(p, {"nom", "tension_existentielle", "histoire_interieure"})
    assert p["tension_existentielle"] == "Tension entre : fierté vs honte ; désir vs peur"
    assert "poles" not in p
    assert p["histoire_interieure"] == "Ils m'ont fait croire que j'étais nul."


def test_livrable_des_etapes_reste_visible():
    r = analyzer._etapes_lisibles({"prochaines_etapes": [{"delai": "cette semaine", "action": "Sonder.", "livrable": "Un rapport."}]})
    assert r["prochaines_etapes"][0]["action"] == "Sonder. Livrable : Un rapport."
    assert r["prochaines_etapes"][0]["horizon"] == "cette semaine"
    r2 = analyzer._etapes_lisibles({"prochaines_etapes": [{"delai": "dans 6 mois", "vision": "Une école.", "livrable": "Un lieu."}]})
    assert r2["prochaines_etapes"][0] == {"action": "Vision : Une école. Livrable : Un lieu.", "horizon": "dans 6 mois"}


def test_listes_orphelines_rangees_en_fin_de_persona():
    p = {"nom": "X", "besoin_d_appartenance": "Une tribu. Exemples :", "tension_existentielle": "Tension entre :",
         "confiance": 0.7, "communautes_cibles": ["Atelier"], "poles": ["fierté vs honte"]}
    analyzer._recoller_persona(p, {"nom", "besoin_d_appartenance", "tension_existentielle", "confiance"})
    assert p["besoin_d_appartenance"] == "Une tribu. Exemples : Atelier"
    assert p["tension_existentielle"] == "Tension entre : fierté vs honte"
    assert "communautes_cibles" not in p and "poles" not in p


def test_reponse_interrompue_par_le_fournisseur_est_reessayee(monkeypatch):
    appels = []

    class Faux(llm_client.LLMProvider):
        name = "faux"
        def complete(self, prompt, **kw):
            appels.append(1)
            fin = "error" if len(appels) == 1 else "stop"
            return llm_client.LLMResponse(text="{}", model="m", prompt_tokens=1, completion_tokens=1, finish_reason=fin)

    monkeypatch.setattr(llm_client.time, "sleep", lambda *_: None)
    monkeypatch.setattr(llm_client.MistralBudgetGuard, "from_env", classmethod(lambda cls: None))
    r = llm_client.complete("x", provider=Faux(), retry=llm_client.RETRY_RESILIENT, throttled=False)
    assert len(appels) == 2 and r.finish_reason == "stop"


def test_livrables_imbriques_remis_a_plat():
    d = analyzer._livrables_a_plat({"livrables": [{"lecture_sujet": {"conclusion": "A"}}, {"ce_qui_divise": {"conclusion": "B"}}]})
    assert d == {"lecture_sujet": {"conclusion": "A"}, "ce_qui_divise": {"conclusion": "B"}}


def test_angles_narratifs_en_objets_deviennent_des_puces():
    r = analyzer._etapes_lisibles({"angles_narratifs": [{"recit": "Le Mythe du Diplôme", "structure": "1. On nous a menti."}, "Récit simple"]})
    assert r["angles_narratifs"] == ["Le Mythe du Diplôme : 1. On nous a menti.", "Récit simple"]


def test_etapes_ecrites_en_deux_morceaux_sont_reunies():
    r = analyzer._etapes_lisibles({"prochaines_etapes": ["cette_semaine:action", {"action": "Sonder."}, "ce_mois:action", {"action": "Publier."}]})
    assert r["prochaines_etapes"] == [{"horizon": "cette semaine", "action": "Sonder."}, {"horizon": "ce mois", "action": "Publier."}]
