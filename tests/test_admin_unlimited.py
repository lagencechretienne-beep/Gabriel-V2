import uuid
import pytest

ADMIN = str(uuid.uuid4())


def test_admin_n_est_jamais_debite(monkeypatch):
    monkeypatch.setenv('ADMIN_USER_IDS', ADMIN)
    import app as app_module
    appels = []
    monkeypatch.setattr(app_module._db, 'deduct_credits', lambda *a, **k: appels.append(a))
    app_module._deduct_legacy_credits(ADMIN, 50, 'stratege')
    assert appels == []
    app_module._deduct_legacy_credits(str(uuid.uuid4()), 50, 'stratege')
    assert len(appels) == 1


def test_session_admin_exemptee_des_limites(monkeypatch):
    monkeypatch.setenv('ADMIN_USER_IDS', ADMIN)
    import app as app_module
    from core import security
    with app_module.app.test_request_context('/'):
        from flask import session
        session['user_id'] = ADMIN
        assert security._is_admin_session() is True
        session['user_id'] = str(uuid.uuid4())
        assert security._is_admin_session() is False


def test_verifier_un_lien_ne_consomme_pas_la_limite_d_analyse(monkeypatch):
    import app as app_module
    with app_module.app.test_request_context('/analyze', method='POST', json={'preview_only': True}):
        assert app_module._is_preview_request() is True
    with app_module.app.test_request_context('/analyze', method='POST', json={'content': 'x'}):
        assert app_module._is_preview_request() is False
