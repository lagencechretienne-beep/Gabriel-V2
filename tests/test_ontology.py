"""Objets analytiques 2.0 (sujets + douleurs) : l'IA propose, le code vérifie et compte."""
import json
import os

os.environ.setdefault('FLASK_SECRET_KEY', 'test-secret-ontologie')
os.environ.setdefault('MISTRAL_API_KEY', 'test-key')
os.environ.setdefault('SUPABASE_URL', '')
os.environ.setdefault('SUPABASE_KEY', '')
os.environ['RATE_LIMIT_ENABLED'] = 'false'

from core import ontology as onto

COMMENTS = [{'text': t, 'likes': i} for i, t in enumerate([
    "Le prix est beaucoup trop cher pour ce que c'est",           # c1
    "Trop cher, je ne peux pas me le permettre",                  # c2
    "J'ai peur de me faire arnaquer encore une fois",             # c3
    "Le service client ne répond jamais",                         # c4
    "Abonnez-vous à ma chaîne !!!",                               # c5 (spam)
    "Encore un prix délirant, ils ont perdu la tête",             # c6
    "Personne ne répond au service client, c'est épuisant",       # c7
    "Merci pour la vidéo",                                        # c8
])]
LAYER1 = [{'emotion': e, 'sentiment': 'negatif', 'is_spam': s} for e, s in [
    ('Colère', False), ('Frustration', False), ('Peur', False), ('Frustration', False),
    (None, True), ('Colère', False), ('Fatigue', False), ('Gratitude', False)]]

PROPOSITION = {
    'topics': [
        {'label': 'Prix jugé trop élevé', 'comment_ids': ['c1', 'c2', 'c6', 'c99', 'c1'],
         'observation': 'Plusieurs personnes trouvent le prix excessif.', 'hypothesis': 'Pourrait traduire un sentiment d’injustice.',
         'plain': 'Les gens trouvent que c’est trop cher.', 'alternatives': ['Budget serré'], 'limits': 'Peu de commentaires'},
        {'label': 'ont', 'comment_ids': ['c1', 'c2', 'c3', 'c6']},                       # mot isolé : rejeté
        {'label': 'Qualité du service client', 'comment_ids': ['c4', 'c7']},
        {'label': 'Remerciements au créateur', 'comment_ids': ['c8']},                   # un seul appui : rejeté
    ],
    'pains': [
        {'label': 'Peur de se faire arnaquer', 'explicit_ids': ['c3'], 'implicit_ids': ['c1', 'c3']},
        {'label': 'Sentiment d’être ignoré', 'explicit_ids': ['c4', 'c7'], 'implicit_ids': []},
        {'label': 'Spam qui pollue', 'explicit_ids': ['c5', 'c5b'], 'implicit_ids': []},  # c5 non éligible
    ],
}


def _build(prop=PROPOSITION):
    return onto.build_ontology(COMMENTS, LAYER1, llm=lambda *a, **k: json.dumps(prop),
                               parse=lambda t, *_: json.loads(t))


def test_identifiants_stables_et_spam_non_eligible():
    _, index = _build()
    assert [c['id'] for c in index] == [f'c{i}' for i in range(1, 9)]
    assert [c['id'] for c in index if not c['eligible']] == ['c5']


def test_mot_outil_rejete_signal_faible_garde_hors_top_jamais_de_remplissage():
    bloc, _ = _build()
    labels = [o['canonical_label'] for o in bloc['objects']]
    assert 'ont' not in labels and 'Spam qui pollue' not in labels          # mot outil ; aucun commentaire éligible
    merci = next(o for o in bloc['objects'] if o['canonical_label'] == 'Remerciements au créateur')
    assert merci['evidence']['strength'] == 'weak_signal'                    # 1 commentaire : gardé comme signal faible
    assert bloc['weak_topics'] == [merci['object_id']] and merci['object_id'] not in bloc['top_topics']
    assert len(bloc['top_topics']) == 2 and len(bloc['top_pains']) == 2      # pas complété à 5
    assert {r['label'] for r in bloc['rejected']} == {'ont', 'Spam qui pollue'}


def test_force_des_objets():
    assert onto.force(5, 10) == 'dominant' and onto.force(5, 9.9) == 'secondary'
    assert onto.force(2, 28.6) == 'secondary'
    assert onto.force(1, 50) == 'weak_signal' and onto.force(2, 1.3) == 'weak_signal'


def test_chaine_des_denominateurs():
    bloc, _ = _build()
    assert (bloc['collected_comments'], bloc['excluded_comments'], bloc['eligible_comments'],
            bloc['classified_comments'], bloc['not_sent_comments']) == (8, 1, 7, 7, 0)
    # c1 c2 c3 c4 c6 c7 c8 rattachés (c8 par le signal faible) : aucun commentaire classé laissé sans objet
    assert bloc['assigned_comments'] == 7 and bloc['unassigned_comments'] == 0


def test_identifiant_invente_ou_double_ecarte():
    bloc, _ = _build()
    prix = next(o for o in bloc['objects'] if o['canonical_label'] == 'Prix jugé trop élevé')
    assert prix['evidence']['comment_ids'] == ['c1', 'c2', 'c6']


def test_prevalence_calculee_par_le_code_sur_les_commentaires_classes():
    bloc, _ = _build()
    assert bloc['eligible_comments'] == 7 and bloc['classified_comments'] == 7
    prix = next(o for o in bloc['objects'] if o['canonical_label'] == 'Prix jugé trop élevé')
    assert prix['metrics']['count'] == 3
    assert prix['metrics']['prevalence_pct'] == round(3 / 7 * 100, 1)
    assert prix['metrics']['rank_by_prevalence'] == 1
    assert prix['metrics']['emotion_distribution'] == {'Colère': 2, 'Frustration': 1}
    assert prix['metrics']['emotional_intensity'] is None                          # non mesuré : null explicite


def test_douleur_explicite_et_implicite_separees():
    bloc, _ = _build()
    peur = next(o for o in bloc['objects'] if o['canonical_label'] == 'Peur de se faire arnaquer')
    assert peur['evidence']['explicit_comment_ids'] == ['c3']
    assert peur['evidence']['implicit_comment_ids'] == ['c1']                     # c3 déjà explicite
    assert peur['metrics']['explicit_count'] == 1 and peur['metrics']['implicit_count'] == 1


def test_cooccurrence_entre_sujet_et_douleur():
    bloc, _ = _build()
    service = next(o for o in bloc['objects'] if o['canonical_label'] == 'Qualité du service client')
    ignore = next(o for o in bloc['objects'] if o['canonical_label'] == 'Sentiment d’être ignoré')
    assert service['relations'][0]['target_id'] == ignore['object_id']
    assert service['relations'][0]['basis'] == {'shared_comments': 2, 'pct_of_source': 100.0}


def test_contrat_versionne_et_interpretation():
    bloc, _ = _build()
    o = bloc['objects'][0]
    assert bloc['schema_version'] == o['schema_version'] == '2.0'
    assert o['interpretation']['alternative_explanations'] == ['Budget serré']
    assert o['interpretation']['limitations'] == ['Peu de commentaires']
    assert o['interpretation']['scientific_reference_ids'] is None


def test_echec_de_l_ia_donne_un_bloc_indisponible_avec_raison():
    def casse(*a, **k):
        raise RuntimeError('429')
    bloc, index = onto.build_ontology(COMMENTS, LAYER1, llm=casse, parse=json.loads)
    assert bloc['status'] == 'unavailable' and bloc['reason'] and bloc['objects'] == []
    assert len(index) == 8


def test_libelles():
    assert not onto.label_ok('ont')
    assert not onto.label_ok('les gens')
    assert onto.label_ok('Prix trop élevé')
    assert onto.label_ok('Inflation') and onto.label_ok('Solitude')


def test_sujets_recurrents_ne_comptent_plus_les_sous_chaines():
    from core.nlp_engine import extract_lexical_signals
    textes = ["Ils ont raison", "Ils ont tort", "Ils sont montés", "On ont"]
    tokens = [t['token'] for t in extract_lexical_signals(textes)['top_tfidf']]
    assert 'ont' not in tokens


# ─── Route de lecture ───────────────────────────────────────────────────────────

def _client(monkeypatch, entree):
    import app as _app
    monkeypatch.setenv('AUTH_ENABLED', 'false')   # d'autres tests du lot laissent l'authentification active
    monkeypatch.setattr(_app, 'current_user', lambda: {'user_id': 'A'})
    vus = []
    def lire(aid, uid):
        vus.append(uid)
        return entree if uid == 'A' else None
    monkeypatch.setattr(_app._db, 'get_analysis_by_id', lire)
    return _app.app.test_client(), vus


def test_route_objet_pagine_les_commentaires_sans_appel_ia(monkeypatch):
    bloc, index = _build()
    oid = bloc['top_topics'][0]
    c, vus = _client(monkeypatch, {'full_result': {'ontology': bloc, 'comment_index': index}})
    r = c.get(f'/api/psychologue/x/objets/{oid}?per_page=2&page=2')
    assert r.status_code == 200 and vus == ['A']
    d = r.get_json()
    assert d['total'] == 3 and [x['id'] for x in d['comments']] == ['c6']


def test_route_analyse_ancienne_ou_d_un_autre(monkeypatch):
    c, _ = _client(monkeypatch, {'full_result': {'brief': {}}})
    assert c.get('/api/psychologue/x/objets/topic_1').status_code == 404
    import app as _app
    monkeypatch.setattr(_app, 'current_user', lambda: {'user_id': 'B'})
    assert c.get('/api/psychologue/x/objets/topic_1').status_code == 404


def test_identifiants_sans_prefixe_acceptes():
    prop = {'topics': [{'label': 'Prix jugé trop élevé', 'comment_ids': [1, '2', 'C6']}], 'pains': []}
    bloc, _ = _build(prop)
    assert bloc['objects'][0]['evidence']['comment_ids'] == ['c1', 'c2', 'c6']


def test_sujets_recurrents_comptent_le_mot_entier():
    from core.analyzer import _compute_dashboard
    textes = ["Le prix est trop haut", "Ils comprisent rien", "Quel prix !", "Sympa", "Bof"]
    layer1 = [{'text': t, 'score': 0.5, 'sentiment': 'neutre', 'emotion': None, 'stance': 'neutre',
               'signals': [], 'is_spam': False, 'likes': 0} for t in textes]
    nlp = {'lexical': {'top_tfidf': [{'token': 'prix', 'score': 1.0}]}}
    sujets = _compute_dashboard(layer1, nlp, 5)['sujets_recurrents']
    assert sujets[0]['mot'] == 'prix' and sujets[0]['count'] == 2      # « comprisent » n'est pas compté


def test_format_un_commentaire_une_ligne():
    raw = {'topics': [{'key': 'T1', 'label': 'Prix jugé trop élevé'}],
           'pains': [{'key': 'P1', 'label': 'Peur de se faire arnaquer'}],
           'assignments': {'c1': 'T1 P1I', 'c2': 'T1', 'c3': 'P1E', 'c4': '-', 'c6': 't1'}}
    conv = onto.from_assignments(raw)
    assert conv['topics'][0]['comment_ids'] == ['c1', 'c2', 'c6']
    assert conv['pains'][0]['explicit_ids'] == ['c3'] and conv['pains'][0]['implicit_ids'] == ['c1']
    assert conv['_unassigned_declared'] == 1
    bloc, _ = _build({**raw})
    assert bloc['prompt_version'] == 'ontologie-2.2'


def test_prefixe_de_force_retire_du_libelle():
    bloc, _ = _build({'topics': [{'label': 'Signal faible : Humour noir et résignation', 'comment_ids': ['c8']}], 'pains': []})
    assert bloc['objects'][0]['canonical_label'] == 'Humour noir et résignation'


def test_dite_exige_la_premiere_personne():
    """Une accusation (« c'est une arnaque ») n'est pas une douleur dite : le code la rétrograde en suggérée."""
    bloc, _ = _build({'topics': [], 'pains': [
        {'label': 'Peur de se faire arnaquer', 'explicit_ids': ['c3', 'c6'], 'implicit_ids': []}]})
    ev = bloc['objects'][0]['evidence']
    assert ev['explicit_comment_ids'] == ['c3']           # « J'ai peur… »
    assert ev['implicit_comment_ids'] == ['c6']           # « Encore un prix délirant… » : accusation
    assert onto._PREMIERE_PERSONNE.search("It's shameful, I am very angry")
    assert not onto._PREMIERE_PERSONNE.search("Lisnard est un opportuniste")
    assert not onto._PREMIERE_PERSONNE.search("lisnard ils nous saoulent, on a pas besoin de lui")


def test_suffixe_de_force_retire_du_libelle():
    bloc, _ = _build({'topics': [{'label': 'Retour en arrière social (signal faible)', 'comment_ids': ['c8']}], 'pains': []})
    assert bloc['objects'][0]['canonical_label'] == 'Retour en arrière social'


# ─── Arrivée en différé (l'écran n'attend pas le classement) ────────────────────

def test_analyse_rend_la_main_avant_le_classement(monkeypatch):
    """Avec partial_cb : l'analyse sort avec un bloc « pending », le classement arrive ensuite par le canal partiel."""
    import threading
    import core.analyzer as A
    monkeypatch.delenv('GABRIEL_ONTOLOGY', raising=False)
    feu = threading.Event()
    def faux(prompt, max_tokens=0, fast=False, label='', json_mode=True):
        if label == 'ontologie':
            feu.wait(300)                                  # le classement est lent
            return json.dumps(PROPOSITION)
        return '{"x": 1}'
    monkeypatch.setattr(A, 'call_llm', faux)
    recus, arrive = {}, threading.Event()
    def partiel(cle, data):
        if cle == 'ontology':
            recus.update(data); arrive.set()
    r = A.analyze_comments(COMMENTS, title='Test', partial_cb=partiel)
    assert r['ontology']['status'] == 'pending' and r['comment_index']
    assert not arrive.is_set()
    feu.set()
    assert arrive.wait(10)
    assert recus['ontology']['status'] == 'complete' and recus['comment_index']


def test_fusion_differee_reservee_au_proprietaire(monkeypatch, tmp_path):
    from api import db
    monkeypatch.setattr(db, '_supabase', None)
    monkeypatch.setattr(db, '_HISTORY_FILE', str(tmp_path / 'h.json'))
    (tmp_path / 'h.json').write_text(json.dumps([{'analysis_id': 'a1', 'user_id': 'A', 'full_result': {'brief': 1}}]))
    assert db.merge_analysis_result('a1', {'ontology': {'status': 'complete'}}, user_id='B') is False
    assert db.merge_analysis_result('a1', {'ontology': {'status': 'complete'}}, user_id='A') is True
    fr = json.loads((tmp_path / 'h.json').read_text())[0]['full_result']
    assert fr == {'brief': 1, 'ontology': {'status': 'complete'}}


def test_route_ontologie_en_cours_perdue_ou_d_un_autre(monkeypatch):
    import app as _app
    c, _ = _client(monkeypatch, {'full_result': {'ontology': {'status': 'pending'}, 'comment_index': [1]}})
    monkeypatch.setattr(_app, '_ONTOLOGIES_EN_COURS', {'x': 'A'})
    d = c.get('/api/psychologue/x/ontologie').get_json()
    assert d['ontology']['status'] == 'pending' and d['comment_index'] is None
    monkeypatch.setattr(_app, '_ONTOLOGIES_EN_COURS', {})        # serveur redémarré : plus personne ne classe
    d = c.get('/api/psychologue/x/ontologie').get_json()
    assert d['ontology']['status'] == 'unavailable' and 'interrompu' in d['ontology']['reason']
    monkeypatch.setattr(_app, 'current_user', lambda: {'user_id': 'B'})
    assert c.get('/api/psychologue/x/ontologie').status_code == 404
