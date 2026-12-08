"""Mesure réelle (appelle Mistral) d'une analyse Psychologue, objets 2.0 coupés (off) puis activés (on).

Chemin mesuré = celui de l'écran : partial_cb actif, le classement arrive après l'analyse principale.
Usage : ./venv/bin/python3 scripts/mesure_ontologie.py off on > mesure.log 2>&1
Les appels et jetons se lisent ensuite dans les lignes « [LLM] » du journal (une ligne par appel réussi).
"""
import json, os, sys, threading, time
sys.path.insert(0, os.getcwd())
from dotenv import load_dotenv; load_dotenv(os.path.join(os.getcwd(), '.env'))
from core.analyzer import analyze_comments

fichier = os.environ.get('CORPUS', 'tests/fixtures/psychologue_gold_lisnard.json')
d = json.load(open(fichier))
comments = [{'text': c['texte'], 'likes': c.get('likes', 0)} for c in d['commentaires']]
out = {}
for mode in sys.argv[1:]:
    os.environ['GABRIEL_ONTOLOGY'] = mode
    print(f'===== MODE {mode} — {len(comments)} commentaires', flush=True)
    t0 = time.perf_counter()
    moments, onto, fini = {}, {}, threading.Event()

    def partiel(cle, data):
        moments.setdefault(cle, round(time.perf_counter() - t0, 1))
        if cle == 'ontology':
            onto.update(data); fini.set()

    r = analyze_comments(comments, title='', partial_cb=partiel)
    t_main = round(time.perf_counter() - t0, 1)
    if mode == 'on' and (r.get('ontology') or {}).get('status') == 'pending':
        fini.wait(900)
    bloc = onto.get('ontology') or r.get('ontology') or {}
    out[mode] = {
        'premier_resultat_s': min(moments.values()) if moments else None,
        'analyse_principale_s': t_main,
        'enrichissement_complet_s': moments.get('ontology'),
        'moments_partiels_s': moments,
        'onto': {k: bloc.get(k) for k in ('status', 'reason', 'eligible_comments', 'classified_comments',
                                          'assigned_comments', 'coverage_pct', 'rejected')} if bloc else None,
        'objets': [(x['type'], x['canonical_label'], x['metrics']['count'], x['evidence']['strength'])
                   for x in bloc.get('objects', [])],
    }
    print(json.dumps({mode: out[mode]}, ensure_ascii=False), flush=True)
print('===== RESUME')
print(json.dumps(out, ensure_ascii=False, indent=1))
