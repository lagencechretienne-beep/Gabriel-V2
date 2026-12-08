"""Boucle d'apprentissage de la mémoire stratégique (correctif du 2026-12-07).

Avant : les boutons « Oui, elle a marché » / « Appliquée, sans résultat »
envoyaient « fonctionne » / « sans_resultat », rangés sous ``result_observed``,
alors que la mémoire lisait ``resultat`` == « positif » / « negatif » : aucun
pattern ne se formait jamais. Et le flux Entretien stratégique stockait des cas
à l'empreinte d'audience vide, qui ne ressemblaient à rien.

La base (Supabase) est simulée ; le calcul de similarité et la mise en forme
du contexte sont le vrai code de production.
"""

import os
import sys

os.environ['AUTH_ENABLED'] = 'true'
os.environ.setdefault('FLASK_SECRET_KEY', 'test-secret-key-memory-loop')
os.environ.setdefault('MISTRAL_API_KEY', 'test-key')
os.environ.setdefault('SUPABASE_URL', '')
os.environ.setdefault('SUPABASE_KEY', '')
os.environ['RATE_LIMIT_ENABLED'] = 'false'
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import app as _app
import core.memory as memory_module
from core.memory import GabrielMemory, normaliser_resultat

PSYCHO = {
    'emotions': {'repartition': [{'emotion': 'Espoir', 'pourcentage': 40}]},
    'aspirations': {'ce_qu_ils_veulent_devenir': 'entrepreneur libre et reconnu',
                    'transformation_visee': 'quitter le salariat'},
    'psychologie': {'frustrations': ['manque de temps', 'peur de se lancer'],
                    'motivations_profondes': ['liberté', 'reconnaissance']},
    'marketing': {'positionnement_recommande': 'Accompagnement premium'},
}


def _cas(case_id, decision, user_id='u1'):
    return {
        'case_id': case_id, 'user_id': user_id, 'date': '2026-12-01',
        'fingerprint': GabrielMemory()._fingerprint(PSYCHO, {}),
        'audience': {}, 'strategie': {'decision_centrale': decision},
        'contexte_business': {}, 'feedback': None, 'satisfaction': None, 'performance': None,
    }


def test_traduit_le_vocabulaire_des_boutons():
    assert normaliser_resultat('fonctionne') == 'positif'
    assert normaliser_resultat('sans_resultat') == 'negatif'
    assert normaliser_resultat('positif') == 'positif'
    assert normaliser_resultat('') == ''
    assert normaliser_resultat('peut-être') == ''


def test_le_retour_terrain_forme_enfin_des_patterns(monkeypatch):
    cas = [_cas('a1', 'Offre premium à 490 €'), _cas('a2', 'Webinaire gratuit')]
    monkeypatch.setattr(memory_module._db, 'get_memory_cases', lambda uid: cas)
    ecrits = []
    monkeypatch.setattr(memory_module._db, 'update_memory_case_field',
                        lambda cid, field, value, user_id=None: ecrits.append((cid, field, value, user_id)) or True)

    mem = GabrielMemory('u1')
    # Exactement ce que la route /feedback construit à partir des boutons.
    assert mem.record_feedback('a1', {'result_observed': 'fonctionne'})
    assert mem.record_feedback('a2', {'result_observed': 'sans_resultat'})

    assert [e[2]['resultat'] for e in ecrits] == ['positif', 'negatif']
    assert all(e[3] == 'u1' for e in ecrits), "l'écriture doit être limitée au compte"
    contexte = mem.get_memory_context(PSYCHO, {}, user_id='u1')
    assert 'PATTERNS OBSERVÉS (2 cas évalués)' in contexte
    assert 'Offre premium à 490 €' in contexte.split('Décisions à succès')[1]
    assert 'Webinaire gratuit' in contexte.split("n'ont pas fonctionné")[1]


def test_lobjectif_de_lentretien_strategique_compte_dans_lempreinte():
    fp = GabrielMemory()._fingerprint(PSYCHO, {'objective': 'Lancer une offre premium'})
    assert fp['objectif_business'] == 'lancer une offre premium'


def test_la_route_feedback_atteint_un_cas_indexe_par_strategy_id(monkeypatch):
    vus = []
    monkeypatch.setattr(_app.GabrielMemory, '__init__', lambda self, uid=None: setattr(self, 'cases', []))
    monkeypatch.setattr(_app.GabrielMemory, 'record_feedback',
                        lambda self, case_id, fb: vus.append((case_id, fb.get('result_observed'))) or case_id == 's1')
    monkeypatch.setattr(_app._db, 'save_feedback', lambda *a, **k: False)
    client = _app.app.test_client()
    with client.session_transaction() as s:
        s['user_id'] = 'u1'
    r = client.post('/feedback', json={'strategy_id': 's1', 'analysis_id': '', 'resultat': 'fonctionne'})
    assert r.get_json()['success'] is True
    assert vus == [('s1', 'fonctionne')]


def test_lempreinte_utilise_le_vrai_rapport_du_dossier(monkeypatch):
    monkeypatch.setattr(_app, '_orchestrator_load_context',
                        lambda folder_id, uid, agents: {'psycho_data': PSYCHO})
    resume = {'brief': {'insight': 'texte court'}}
    assert _app._audience_for_memory(resume, {}, 'f1', 'u1') is PSYCHO


def test_sans_rapport_lempreinte_nest_plus_vide():
    resume = {'brief': {'insight': 'ils veulent devenir libres et reconnus'}}
    profil = {'client_transformation': 'quitter le salariat sereinement', 'target': 'salariés'}
    audience = _app._audience_for_memory(resume, profil, None, 'u1')
    fp = GabrielMemory()._fingerprint(audience, profil)
    assert {'quitter', 'salariat', 'libres', 'reconnus'} <= set(fp['asp_keywords'])
    assert audience['brief'] == resume['brief'], 'le résumé du Psychologue est conservé'
