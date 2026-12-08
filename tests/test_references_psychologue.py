"""Catalogue des références : complet, statuts connus, et chaque auteur cité par l'identité v2 y figure."""
import json
import os
import re

os.environ.setdefault('NLP_PRELOAD', 'false')

CHAMPS = {'id', 'nom', 'discipline', 'definition', 'bibliographie', 'conditions', 'limites', 'statut', 'verifie_par'}


def test_catalogue_complet_et_coherent():
    cat = json.load(open('core/references_psychologue.json', encoding='utf-8'))
    refs = cat['references']
    assert len({r['id'] for r in refs}) == len(refs)
    for r in refs:
        assert CHAMPS <= set(r), r['id']
        assert r['statut'] in cat['statuts'], r['id']
        assert r['bibliographie'] and all(r[k] for k in ('definition', 'conditions', 'limites'))


def test_identite_v2_garde_toutes_les_references_et_les_range():
    from core.analyzer import GABRIEL_SYSTEM, GABRIEL_SYSTEM_V2
    cat = json.dumps(json.load(open('core/references_psychologue.json', encoding='utf-8')), ensure_ascii=False)
    auteurs = set(re.findall(r"\b(Munroe|Frankl|Jung|Kahneman|Maslow|Freud|Girard|Haidt|Bourdieu|Durkheim|Godin|Miller|Sinek|Cialdini|Sutherland)\b", GABRIEL_SYSTEM))
    assert len(auteurs) == 15
    for a in auteurs:
        assert a in GABRIEL_SYSTEM_V2 and a in cat, a        # rien de supprimé
    assert 'RÈGLE SÉCURITÉ ABSOLUE' in GABRIEL_SYSTEM_V2


def test_identite_v1_reste_par_defaut(monkeypatch):
    from core import analyzer as A
    monkeypatch.delenv('GABRIEL_PROMPT_IDENTITE', raising=False)
    assert A._psychology_grid() == A.GABRIEL_SYSTEM
    monkeypatch.setenv('GABRIEL_PROMPT_IDENTITE', 'v2')
    assert A._psychology_grid() == A.GABRIEL_SYSTEM_V2
