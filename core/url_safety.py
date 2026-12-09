"""Garde-fou réseau : n'autoriser que des adresses publiques.

Toute adresse venue d'Internet ou de l'utilisateur est non fiable. Sans ce
contrôle, le serveur pourrait être poussé à contacter son propre réseau
(métadonnées cloud, services internes, localhost) : c'est une faille SSRF.

``resolve_public_url`` renvoie l'adresse IP déjà vérifiée : l'appelant se
connecte à *cette* IP, ce qui empêche un nom de domaine de changer de cible
entre la vérification et la connexion (DNS rebinding).
"""
import ipaddress
import socket
from urllib.parse import urlsplit

_ALLOWED_PORTS = {None, 80, 443}


class UnsafeUrl(ValueError):
    """L'adresse n'est pas une page web publique."""


def _public_ip(value):
    ip = ipaddress.ip_address(value)
    if getattr(ip, 'ipv4_mapped', None):  # ::ffff:127.0.0.1 doit compter comme 127.0.0.1
        ip = ip.ipv4_mapped
    return ip if ip.is_global and not ip.is_multicast else None


def resolve_public_url(url):
    """(url découpée, ip publique vérifiée) ou lève UnsafeUrl."""
    try:
        parts = urlsplit(str(url or '').strip())
        port = parts.port
    except ValueError as error:
        raise UnsafeUrl('adresse illisible') from error
    if parts.scheme not in ('http', 'https') or not parts.hostname:
        raise UnsafeUrl('seules les adresses http(s) sont autorisées')
    if parts.username or parts.password:
        raise UnsafeUrl('adresse avec identifiants refusée')
    if port not in _ALLOWED_PORTS:
        raise UnsafeUrl('port non autorisé')
    try:
        infos = socket.getaddrinfo(parts.hostname, port or (443 if parts.scheme == 'https' else 80),
                                   type=socket.SOCK_STREAM)
    except socket.gaierror as error:
        raise UnsafeUrl('nom de domaine introuvable') from error
    # Une seule adresse non publique suffit à refuser : on ne devine pas laquelle sera utilisée.
    publiques = [_public_ip(info[4][0]) for info in infos]
    if not publiques or any(ip is None for ip in publiques):
        raise UnsafeUrl('adresse non publique refusée')
    return parts, str(publiques[0])
