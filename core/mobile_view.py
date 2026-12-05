"""Version mobile officielle de Gabriel : détection des téléphones.

La version mobile est une application navigateur séparée (frontend-mobile, servie à /m). Elle n'est active que si
MOBILE_VERSION_ENABLED=true : par défaut, rien ne change pour personne.

Règles :
- seuls les TÉLÉPHONES sont redirigés (pas les tablettes, pas les ordinateurs) ;
- /m est la seule version mobile : un téléphone ne peut pas revenir à la version ordinateur ;
- seules les pages d'application sont concernées (pas la page d'accueil publique, pas l'API).
"""
import re

# Pages d'application qui basculent vers /m pour un téléphone.
APP_PATHS = frozenset({'/orchestrateur', '/psychologue', '/stratege', '/createur'})

_PHONE = re.compile(r'iphone|ipod|windows phone|blackberry|opera mini|iemobile', re.I)
_ANDROID = re.compile(r'android', re.I)
_TABLET = re.compile(r'ipad|tablet|kindle|silk|playbook', re.I)


def is_enabled(env):
    return str((env or {}).get('MOBILE_VERSION_ENABLED', '')).strip().lower() == 'true'


def is_phone(user_agent):
    """Vrai pour un téléphone. Une tablette (iPad, Android sans « Mobile ») reste sur la version ordinateur."""
    ua = user_agent or ''
    if not ua or _TABLET.search(ua):
        return False
    if _PHONE.search(ua):
        return True
    # Android : « Mobile » est présent sur les téléphones, absent des tablettes.
    return bool(_ANDROID.search(ua) and re.search(r'\bmobile\b', ua, re.I))


def should_redirect(env, path, method, user_agent, args=None):
    """Faut-il renvoyer cette requête vers la version mobile ?"""
    if not is_enabled(env) or method != 'GET' or path not in APP_PATHS:
        return False
    if args and str(args.get('embedded', '')) == '1':  # pages chargées dans le cadre de la version ordinateur
        return False
    return is_phone(user_agent)
