"""Courants de pensée : l'IA rattache, le code compte. Aucun pourcentage ne vient de l'IA."""
import json

from core.thought_currents import analyze_thought_currents, build_prompt, measure

COMMENTS = [{"text": f"Commentaire numéro {i} sur la réussite et la famille"} for i in range(1, 21)]
TEXTS = [c["text"] for c in COMMENTS]


def test_les_pourcentages_sont_des_comptes_de_commentaires():
    raw = {"courants": [
        {"nom": "La réussite sans sacrifice", "these": "On peut tout concilier.", "philosophie": "Équilibre",
         "orientation": "non marquée", "commentaires": [1, 2, 3, 4, 5, 6, 7, 8], "pct": 99},
        {"nom": "Le travail avant tout", "these": "Il faut tout donner.", "philosophie": "Effort",
         "orientation": "libéral", "commentaires": [9, 10, 11, 12]},
    ]}
    out = measure(raw, TEXTS)
    assert [c["pct"] for c in out["courants"]] == [40.0, 20.0]
    assert out["dominant"] == "La réussite sans sacrifice"
    assert out["commentaires_classes"] == 12 and out["pct_sans_opinion"] == 40.0
    assert out["courants"][0]["orientation"] == ""  # « non marquée » n'est pas affiché
    assert out["courants"][1]["orientation"] == "libéral"
    assert out["courants"][0]["exemples"][0] == TEXTS[0]  # exemple réel, pas inventé


def test_numeros_invalides_ou_en_double_ignores_et_tri_par_taille():
    raw = {"courants": [
        {"nom": "A", "commentaires": [1, 1, 2, 999, "x", 0]},
        {"nom": "B", "commentaires": [2, 3, 4, 5]},
        {"nom": "Vide", "commentaires": [1]},
        {"nom": "", "commentaires": [6]},
    ]}
    out = measure(raw, TEXTS)
    assert [(c["nom"], c["nb_commentaires"]) for c in out["courants"]] == [("B", 3), ("A", 2)]


def test_appel_unique_et_trop_peu_de_commentaires():
    calls = []

    def fake_llm(prompt, **kw):
        calls.append(prompt)
        return json.dumps({"courants": [{"nom": "X", "commentaires": list(range(1, 11))}]})

    out = analyze_thought_currents(COMMENTS, "Titre", llm=fake_llm, parse=lambda t, label="": json.loads(t))
    assert len(calls) == 1 and "« Titre »" in calls[0]
    assert out["courants"][0]["pct"] == 50.0
    assert analyze_thought_currents(COMMENTS[:5], llm=fake_llm, parse=json.loads) == {}


def test_prompt_numerote_et_tronque():
    p = build_prompt(["a" * 500, "b"])
    assert "1. " + "a" * 240 + "\n2. b" in p and "a" * 241 not in p
