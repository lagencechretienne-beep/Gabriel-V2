"""Synthèse de fin d'entretien, version de secours : courte, personnelle, sans parler du bouton."""
from agents.context_builder.tone_renderer import completion_fallback


def test_reprend_les_mots_du_dirigeant():
    text = completion_fallback({
        "offer": "Un accompagnement en finances personnelles",
        "target": "Jeunes actifs",
        "expected_result": "100 clients d'ici juin",
        "financial": "Budget de 500 € par mois",
    })
    assert text.startswith("Voici ce que je retiens.")
    assert "Ce que vous proposez : Un accompagnement en finances personnelles." in text
    assert "Pour qui : Jeunes actifs." in text
    assert "Votre cap : 100 clients d'ici juin." in text
    assert "Ce qui vous freine : Budget de 500 € par mois." in text
    assert "lancer la génération" not in text and "—" not in text


def test_sans_champs_reste_naturel():
    text = completion_fallback({})
    assert "plan d'action" in text and "—" not in text


def test_coupe_les_reponses_trop_longues():
    text = completion_fallback({"offer": "mot " * 80})
    line = next(l for l in text.splitlines() if l.startswith("Ce que vous proposez"))
    assert len(line) < 140 and line.endswith("….")
