"""Compare le texte produit avec l'identité v1 et v2 du Psychologue, sur le même corpus (appelle Mistral).

Usage : MISTRAL_REQ_PER_MIN=2 ./venv/bin/python3 scripts/comparer_identite.py <dossier_sortie>
Écrit <dossier>/v1.json et v2.json, puis un relevé : noms d'auteurs cités, vocabulaire clinique,
formulations prudentes, références spirituelles — ce que la v2 doit faire baisser ou monter.
"""
import json, os, re, sys
sys.path.insert(0, os.getcwd())
from dotenv import load_dotenv; load_dotenv(os.path.join(os.getcwd(), '.env'))
os.environ['GABRIEL_ONTOLOGY'] = 'off'          # on compare l'identité, pas le classement
from core.analyzer import analyze_comments

sortie = sys.argv[1]
os.makedirs(sortie, exist_ok=True)
d = json.load(open(os.environ.get('CORPUS', 'tests/fixtures/psychologue_gold_lisnard.json')))
comments = [{'text': c['texte'], 'likes': c.get('likes', 0)} for c in d['commentaires']]

AUTEURS = r"\b(Munroe|Frankl|Jung|Kahneman|Maslow|Freud|Girard|Haidt|Bourdieu|Durkheim|Godin|Miller|Sinek|Cialdini|Sutherland)\b"
CLINIQUE = r"\b(pathologi\w*|trouble\w*|névros\w*|psychos\w*|narciss\w*|paranoï\w*|dépressi\w*|traumatis\w*)\b"
PRUDENT = r"\b(pourrait|pourraient|semble\w*|peut-être|probablement|hypothèse|suggère\w*)\b"
SPIRITUEL = r"\b(bibl\w*|grâce|âme\w*|esprit|chair|semer|récolte|purpose|legacy)\b"


def releve(r):
    texte = json.dumps({k: v for k, v in r.items() if k not in ('comment_index', 'dashboard', 'layer1', '_timing')},
                       ensure_ascii=False)
    return {nom: len(re.findall(motif, texte, flags=re.I)) for nom, motif in
            (('auteurs', AUTEURS), ('clinique', CLINIQUE), ('prudent', PRUDENT), ('spirituel', SPIRITUEL))} | {
            'caracteres': len(texte)}


tableau = {}
for version in ('v1', 'v2'):
    os.environ['GABRIEL_PROMPT_IDENTITE'] = version
    r = analyze_comments(comments, title='')
    json.dump(r, open(os.path.join(sortie, f'{version}.json'), 'w'), ensure_ascii=False, indent=1, default=str)
    tableau[version] = releve(r)
    print(version, tableau[version], flush=True)
print(json.dumps(tableau, ensure_ascii=False, indent=1))
