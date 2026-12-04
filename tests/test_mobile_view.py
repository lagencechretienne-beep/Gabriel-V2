"""Version mobile : détection des téléphones, redirection, choix de l'utilisateur, route /m."""
import os
os.environ.setdefault('FLASK_SECRET_KEY', 'test-secret-mobile-view-0123456789')
os.environ.setdefault('MISTRAL_API_KEY', 'test-key')
os.environ['AUTH_ENABLED'] = 'false'
os.environ['NLP_PRELOAD'] = 'false'
os.environ['RATE_LIMIT_ENABLED'] = 'false'

import pytest
import app as application
from core import mobile_view

IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
ANDROID_PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Mobile Safari/537.36'
ANDROID_TABLET = 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36'
MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'


def test_detection_des_telephones():
    assert mobile_view.is_phone(IPHONE)
    assert mobile_view.is_phone(ANDROID_PHONE)
    assert not mobile_view.is_phone(IPAD)
    assert not mobile_view.is_phone(ANDROID_TABLET)
    assert not mobile_view.is_phone(MAC)
    assert not mobile_view.is_phone('')


def test_inactif_par_defaut():
    assert not mobile_view.should_redirect({}, '/orchestrateur', 'GET', IPHONE, {}, {})


def test_regles_de_redirection():
    env = {'MOBILE_VERSION_ENABLED': 'true'}
    go = lambda path='/orchestrateur', ua=IPHONE, args=None, cookies=None, method='GET': mobile_view.should_redirect(env, path, method, ua, args or {}, cookies or {})
    assert go()
    assert go('/psychologue') and go('/stratege') and go('/createur')
    assert not go('/')                                   # la page publique n'est jamais redirigée
    assert not go('/analyze', method='POST')             # l'API non plus
    assert not go(ua=IPAD) and not go(ua=MAC)            # tablettes et ordinateurs restent
    assert not go(args={'vue': 'ordinateur'})            # choix explicite
    assert not go(cookies={'gabriel_view': 'ordinateur'})  # choix mémorisé
    assert go(args={'vue': 'mobile'}, cookies={'gabriel_view': 'ordinateur'})  # ?vue=mobile reprend la main
    assert not go(args={'embedded': '1'})                # cadre de la version ordinateur


@pytest.fixture
def client():
    c = application.app.test_client()
    with c.session_transaction() as s:
        s['user_id'] = 'test-mobile'
        s['user_email'] = 'mobile@example.test'
    return c


@pytest.fixture
def mobile_on(monkeypatch):
    monkeypatch.setenv('MOBILE_VERSION_ENABLED', 'true')


def test_route_m_absente_quand_desactivee(client, monkeypatch):
    monkeypatch.delenv('MOBILE_VERSION_ENABLED', raising=False)
    assert client.get('/m').status_code == 404
    r = client.get('/orchestrateur', headers={'User-Agent': IPHONE})
    assert r.status_code == 200  # aucune redirection


def test_telephone_renvoye_vers_m(client, mobile_on):
    r = client.get('/orchestrateur', headers={'User-Agent': IPHONE})
    assert r.status_code == 302 and r.headers['Location'].endswith('/m')


def test_ancienne_adresse_agent_passe_aussi_par_m(client, mobile_on):
    r = client.get('/stratege', headers={'User-Agent': IPHONE}, follow_redirects=True)
    assert r.request.path == '/m'


def test_ordinateur_et_tablette_restent_sur_la_version_actuelle(client, mobile_on):
    assert client.get('/orchestrateur', headers={'User-Agent': MAC}).status_code == 200
    assert client.get('/orchestrateur', headers={'User-Agent': IPAD}).status_code == 200


def test_choix_ordinateur_memorise(client, mobile_on):
    r = client.get('/orchestrateur?vue=ordinateur', headers={'User-Agent': IPHONE})
    assert r.status_code == 200
    assert 'gabriel_view=ordinateur' in r.headers.get('Set-Cookie', '')
    # La requête suivante, sans paramètre, respecte le cookie.
    assert client.get('/orchestrateur', headers={'User-Agent': IPHONE}).status_code == 200
    # ?vue=mobile efface le choix.
    r = client.get('/orchestrateur?vue=mobile', headers={'User-Agent': IPHONE})
    assert r.status_code == 302 and r.headers['Location'].endswith('/m')
    assert 'gabriel_view=;' in r.headers.get('Set-Cookie', '') or 'Expires=Thu, 01 Jan 1970' in r.headers.get('Set-Cookie', '')


def test_page_m_charge_l_application_et_la_cle_anti_doublon(client, mobile_on):
    r = client.get('/m', headers={'User-Agent': IPHONE})
    assert r.status_code == 200
    html = r.get_data(as_text=True)
    assert 'id="gabriel-mobile-root"' in html
    assert 'gabriel-mobile/app.js' in html and 'gabriel-mobile/app.css' in html
    assert 'gabriel-idempotency.js' in html and 'installGabrielIdempotency' in html
    assert 'mobile@example.test' in html  # données de départ : utilisateur
    assert 'no-store' in r.headers['Cache-Control']
    # Les sous-adresses de l'application servent la même page (rechargement).
    assert client.get('/m/analyses', headers={'User-Agent': IPHONE}).status_code == 200


def test_page_m_exige_la_connexion(mobile_on, monkeypatch):
    monkeypatch.setenv('AUTH_ENABLED', 'true')
    anonyme = application.app.test_client()
    r = anonyme.get('/m', headers={'User-Agent': IPHONE})
    assert r.status_code in (302, 401)


def test_page_m_reservee_aux_telephones(monkeypatch):
    import app as app_module
    monkeypatch.setenv('MOBILE_VERSION_ENABLED', 'true')
    client = app_module.app.test_client()
    with client.session_transaction() as sess:   # utilisateur connecté, quel que soit le réglage d'authentification
        sess['user_id'] = '00000000-0000-4000-8000-000000000001'
        sess['email'] = 'test@example.com'
    desktop = client.get('/m', headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120'})
    assert desktop.status_code == 302 and '/orchestrateur' in desktop.headers['Location']
    phone = client.get('/m', headers={'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148'})
    assert phone.status_code in (200, 302) and '/orchestrateur' not in phone.headers.get('Location', '')
