# Audit interne de la version mobile et plan d'intégration du code Lovable

Date : 23/11/2026. Périmètre : version mobile uniquement (front-end et connexions back-end). Le code de Lovable n'est pas encore reçu : ce document dit **où il atterrira** et **ce qu'il faudra brancher**.

## 1. Ce que j'ai compris de la demande

1. Lovable livre **uniquement du front-end**, **uniquement pour le mobile**.
2. Les visiteurs sur téléphone doivent **atterrir sur cette version**. L'ordinateur reste sur l'application actuelle, inchangée.
3. **Le back-end n'est pas fourni** : je dois brancher le front de Lovable sur les vrais endpoints de Gabriel.
4. Avant, un **audit** de la mobile actuelle (front et back) pour vérifier que les connexions existent.

## 2. État actuel (ce que j'ai constaté)

### Architecture
- **Un seul bundle React** (`frontend-react/src/gabriel-v2`, construit en `static/gabriel-v2/app.js` et `app.css`), servi par la page Flask `/orchestrateur` (`templates/gabriel_v2.html`). Le même bundle sert ordinateur et mobile ; le mobile n'est qu'un habillage CSS sous `@media (max-width: 640px)`.
- **Aucune détection de téléphone côté serveur** : rien ne redirige un mobile vers une version dédiée.
- Les données de démarrage passent par `window.__GABRIEL_V2__` (espaces, utilisateur), injecté par le gabarit Flask.
- Les appels réseau passent par `fetchV2` (cookie de session, détection de redirection vers `/login`) et par `gabriel-idempotency.js`, qui protège les POST sensibles (`/analyze`, `/strategize`, `/context-chat`, `/voice/*`, `/creator/*`, etc.) contre les doubles envois.
- Le bundle **est suivi dans Git** (`static/gabriel-v2/app.js|css`) et Render le sert tel quel : **aucune étape de build sur le serveur**. Conséquence : un changement de front n'est en ligne qu'après avoir construit le bundle, l'avoir enregistré et poussé.

### Connexions front → back (vérification statique)
Le front appelle **34 adresses distinctes**. J'ai comparé chacune aux routes Flask déclarées.

| Famille | Adresses | Présentes côté back |
|---|---|---|
| Analyses | `/analyze`, `/status/{id}`, `/upload-comments-file`, `/history`, `/history/{id}/load` | oui |
| Cross Analyse | `/api/v2/agents/psychologue/cross-analyses` (+ `/{id}`, `/{id}/status`) | oui |
| Stratège | `/business-context`, `/context-chat`, `/strategize`, `/strategies`, `/strategies/{id}` | oui |
| Voix | `/voice/voices`, `/voice/speak`, `/voice/transcribe` | oui |
| Créateur | `/api/v2/agents/createur/generate`, `/refine`, `/save` | oui |
| Espaces et conversations | `/api/v2/workspaces`, `/api/folders/{id}`, `/api/v2/conversations/…`, `/api/v2/jobs/{id}` | oui |
| Compte et paiement | `/profil`, `/profil/data`, `/credits`, `/usage`, `/feedback`, `/account/delete`, `/stripe/checkout` | oui |
| Prospection | `/api/v2/prospects/imports/preview` | **conditionnelle** : elle vit dans un module à part (`gabriel_prospect`), actif seulement si `_PROSPECT_ENABLED` |

**Limite honnête :** c'est une comparaison de noms de routes, **pas un test de bout en bout**. En réel, j'ai seulement exercé `/history` et `/history/{id}/load` ; les lancements d'analyse et le suivi ont été joués avec de fausses réponses du serveur, sans consommer de crédits. Je n'ai pas testé : le Stratège de bout en bout, le Créateur, la voix, le paiement.

### Écarts constatés (priorisés)
1. **Pas de point d'entrée mobile** : bloquant pour « les mobiles atterrissent sur la version Lovable ».
2. **Les changements mobiles faits cette semaine ne sont ni enregistrés ni en ligne** (en local seulement), et ils reposent sur le bundle suivi dans Git, partagé avec l'autre session (règle : ne pas le commiter à la légère).
3. **Le bandeau « Gabriel est conçu pour ordinateur »** est masqué par du CSS dans l'app actuelle mais **toujours rendu par le gabarit**, et un test (`tests/test_avis_ordinateur.py`) vérifie sa présence sur l'accueil et sur `/orchestrateur`. À arbitrer quand le mobile aura sa propre page.
4. **La miniature de la vidéo** : le `video_id` n'est pas à la racine du résultat d'analyse, seulement dans chaque commentaire. Le front peut le lire de là (j'ai vérifié), mais c'est fragile.
5. **La diversité des idées** vaut 0,5 quand le modèle de langage n'a pas tourné (valeur par défaut). Le front doit la cacher dans ce cas (déjà fait sur la synthèse actuelle).
6. **Le suivi du Stratège est une estimation de temps**, pas un état réel par étape (à la différence du Psychologue, qui renvoie un champ `step`).
7. **`cluster_grounded: false`** sur certains personas : le poids « % de l'audience » est alors approximatif.
8. **Stripe** : webhook créé et actif ; les variables d'environnement sur Render sont en cours de finalisation. Le bouton de paiement mobile n'est pas testé.
9. **Les stats de visites (Umami)** ne sont montées que sur les pages publiques, pas dans l'application.

## 3. Plan d'architecture pour la version mobile de Lovable

**Principe : ne rien mélanger.** Le code de Lovable devient un **second bundle**, isolé, qui ne touche pas à l'ordinateur.

### 3.1 Où il atterrit
- Dossier : `frontend-react/src/mobile/` (code de Lovable, tel que livré).
- Configuration de build : `frontend-react/vite.mobile.config.js` (comme `vite.gabriel-v2.config.js`), sortie dans `static/gabriel-mobile/` (`app.js`, `app.css`).
- Page Flask : `templates/gabriel_mobile.html` et route `/m` (+ `/m/<chemin>` pour que la navigation interne fonctionne au rechargement), protégées par la connexion, avec **le même bloc `window.__GABRIEL_V2__`** que l'application actuelle.
- Script npm : `build:mobile`.

### 3.2 Qui y atterrit
- **Redirection côté serveur** : pour `/`, `/orchestrateur`, `/psychologue`, `/stratege` et `/createur`, un téléphone est renvoyé vers `/m`. Détection par l'en-tête User-Agent (téléphones seulement, les tablettes restent sur l'ordinateur).
- **Échappatoires** : un lien « Version ordinateur » dans les paramètres mobiles et « Version mobile » côté ordinateur, mémorisés par un cookie `gabriel_view`. Sans cela, un utilisateur ne peut pas choisir.
- **Filet côté navigateur** : petit script qui bascule si l'écran fait moins de 640 px et que le cookie n'impose rien (cas d'un navigateur de bureau redimensionné).
- Les pages en cache doivent varier selon l'appareil (déjà en `no-store` sur `/orchestrateur`).

### 3.3 Comment le code de Lovable est branché
Lovable livre en général : React + TypeScript + Tailwind + composants shadcn + un routeur, avec **des données d'exemple**. Je ne touche pas à son design. Je fais seulement :
1. **Une couche de données** (`src/mobile/lib/api.ts`) qui remplace les données d'exemple par de vrais appels via `fetchV2` (même cookie, même gestion de connexion, même protection contre les doubles envois).
2. **Des adaptateurs** : transformer la réponse réelle (par exemple `emotion_distribution`, `personas[]`) vers la forme que les composants de Lovable attendent. La forme attendue est celle de `docs/analyse-exemple.json`.
3. **Le routeur en mode `/m`** (base de l'adresse), pour que rechargement et retour arrière fonctionnent.
4. **Les états réels** : chargement, erreur, crédits insuffisants, session expirée (retour `/login`), qui sont dans le brief mais que Lovable ne câble pas.
5. **Des tests** sur les adaptateurs (données réelles vers composants), pour que la prochaine analyse ne casse pas l'écran.

### 3.4 Correspondance écrans de Lovable → endpoints

| Écran | Endpoints à brancher |
|---|---|
| Accueil Psychologue + bandeau « Dernière analyse » | `GET /history` |
| Vérifier un lien | `POST /analyze` avec `preview_only` |
| Lancer l'analyse + attente | `POST /analyze`, `GET /status/{id}` (poll), `POST /upload-comments-file` |
| Synthèse et Personas | `GET /history/{id}/load` |
| Cross Analyse | `…/cross-analyses`, `…/{id}`, `…/{id}/status` |
| Stratège : entrée | `GET /business-context`, état de l'espace (`/api/v2/workspaces/{id}`) |
| Stratège : entretien | `POST /context-chat`, `POST /voice/transcribe`, `POST /voice/speak`, `GET /voice/voices` |
| Stratège : génération et résultat | `POST /strategize`, `GET /status/{id}`, `GET /strategies/{id}` |
| Menu | `GET /api/v2/workspaces`, `/history`, `/strategies`, `/api/folders/{id}` |
| Paramètres | `GET /profil/data`, `POST /profil`, `GET /credits`, `GET /usage`, `POST /account/delete`, `GET /logout` |
| Tarifs et crédits | `POST /stripe/checkout` |

### 3.5 Décisions à prendre (je ne les tranche pas seul)
1. **Le Créateur n'est pas redessiné par Lovable.** Sur le mobile de Lovable, il doit tout de même exister. Je recommande de **réutiliser le composant actuel** (`CreatorConversation`) dans le nouveau bundle, habillé par l'en-tête de Lovable. Alternative : renvoyer vers la version actuelle. Quel choix ?
2. **Les écrans que Lovable ne dessine pas** (Conversation, Activité, Mémoire, Bibliothèque, Cross Analyse, Tarifs) : réutiliser les composants actuels, ou les remplacer par un lien « Ouvrir dans la version ordinateur » ?
3. **La version mobile actuelle** (celle que nous avons construite ensemble dans l'application) : la garder comme **solution de repli** si le bundle mobile échoue, ou la retirer ?
4. **Tablettes** : version ordinateur ou mobile ?

### 3.6 Travail back-end minimal (petit, hors design)
- Route `/m` + gabarit + redirection selon l'appareil + cookie de préférence.
- Exposer `video_id` et `thumbnail_url` à la racine du résultat d'analyse (aujourd'hui seulement dans les commentaires).
- **Option :** renvoyer une étape réelle pendant la génération du Stratège (comme le Psychologue le fait déjà), pour remplacer l'estimation de temps.
- Mettre à jour `tests/test_avis_ordinateur.py` selon la décision n° 3.

## 4. Séquence proposée quand le code arrive

1. Tu m'envoies le dossier de Lovable (front uniquement). **Je le lis en entier d'abord** (je ne publie ni ne branche rien sans l'avoir lu).
2. Je le place dans `src/mobile/`, je construis le bundle séparé et je vérifie qu'il démarre avec ses données d'exemple.
3. Je crée la route `/m` et la redirection des téléphones (en local, derrière un réglage, pour ne pas toucher les vrais utilisateurs).
4. Je branche écran par écran sur les endpoints (ordre : accueil, analyse, synthèse, personas, menu, paramètres, Stratège), avec une capture à chaque étape.
5. Je teste en 390 × 844 sur de vraies données, puis je te rends un compte-rendu : ce qui marche, ce qui reste.
6. **Je n'enregistre rien dans Git et ne mets rien en ligne sans ton accord explicite**, y compris le bundle.

## 5. Ce dont j'ai besoin de toi
- Le code de Lovable (dossier complet, ou export du dépôt).
- Tes réponses aux 4 décisions de la partie 3.5.
- L'autorisation de commiter le bundle quand nous serons prêts (il est suivi dans Git, partagé avec l'autre session).
