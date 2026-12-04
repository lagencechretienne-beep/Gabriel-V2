from core.text_hygiene import clean_text, clean_analysis


def test_jargon_traduit():
    assert "token" not in clean_text("avec les tokens dominants 'erreur' et 'problème'").lower()
    assert "42.581" not in clean_text("La répétition de 'merci' (42.581 tokens) montre")
    assert "PSY-004" not in clean_text("protège contre la peur de l’échec (cf. [PSY-004]).")
    assert clean_text("Cluster 0 : 19.0% des commentaires") .startswith("groupe 1")
    assert "Polarisation_score" not in clean_text("Polarisation_score = 25.2 sur ce sujet")


def test_donnees_intactes():
    data = {"top_tokens": [{"token": "merci", "score": 1.2}], "texte": "Les tokens clés", "video_id": "abc_def"}
    out = clean_analysis(data)
    assert out["top_tokens"] == data["top_tokens"] and out["video_id"] == "abc_def"
    assert out["texte"] == "Les mots clés"
    assert data["texte"] == "Les tokens clés"  # l'entrée n'est pas modifiée


def test_extrait_ne_coupe_pas_un_mot():
    from core.text_hygiene import excerpt
    out = excerpt("Une IA très performante avec autant de paramètres, c'est presque mon rêve", 60)
    assert out.endswith("…")
    assert "rêv…" not in out and len(out) <= 61


def test_anciens_extraits_coupes_recoivent_des_points_de_suspension():
    from core.text_hygiene import clean_analysis
    old = ("x " * 50)[:99] + "y"
    assert len(old) == 100
    assert clean_analysis({"examples": [old]})["examples"][0].endswith("…")
    assert clean_analysis({"examples": ["Phrase complète."]})["examples"][0] == "Phrase complète."


def test_etiquettes_sans_tiret_bas():
    from core.text_hygiene import clean_analysis
    out = clean_analysis({"signaux_mesures": ["famille_orpheline_d_un_savoir", "école"]})
    assert out["signaux_mesures"] == ["famille orpheline d un savoir", "école"]


def test_guillemets_doubles_fusionnes():
    from core.text_hygiene import clean_text
    assert clean_text("frustration (« « cours compliqués », « profs » »)") == "frustration (« cours compliqués », « profs »)"


def test_guillemets_doubles_autour_de_l_italique():
    from core.text_hygiene import clean_text
    assert clean_text("frustration (« *« cours compliqués »*, *« devoirs »*)") == "frustration (« *cours compliqués »*, *« devoirs »*)"
