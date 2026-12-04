# Lecture du code livré par Lovable (`gabriel-source (1).zip`)

Date : 23/11/2026. Le code a été décompressé dans un dossier isolé (hors du projet). **Rien n'a encore été copié dans Gabriel ni branché.** J'ai lu tous les fichiers de logique et d'interface (les 40 composants `ui/` sont les composants standards de shadcn, non relus ligne à ligne), et exécuté ses tests dans une copie isolée.

## 1. Ce que contient la livraison

- **112 fichiers**, environ 3 700 lignes de code utile (hors composants standards).
- **Stack :** TanStack Start (rendu côté serveur, Nitro, cible Cloudflare), React 19, TypeScript, Tailwind 4, shadcn/Radix, lucide, recharts, pdf-lib, vitest. Gestionnaire : Bun.
- **Une seule route** (`/`) : toute l'application est une machine d'états dans `src/routes/index.tsx` (onglets Accueil, Analyses, Activité, Profil, Stratège ; menu ; dialogue « Nouvelle analyse »). Pas de routeur multi-pages.
- **Écrans réalisés :**
  - Page de garde du Psychologue (cerveau qui se transforme en visage, champ de liens YouTube, plusieurs liens possibles).
  - Résultats : onglets Synthèse / Personas, carte vidéo avec miniature, toutes les cartes de la synthèse, fiches personas en panneau inférieur, 10 commentaires visibles, bouton « Détail », barre d'actions translucide (« Voir les personas » puis « Passer au Stratège »).
  - Entonnoir visible : Synthèse → Personas → Stratège.
  - Menu « Espaces » (raccourcis, recherche, liste d'analyses).
  - **Parcours complet du Stratège** : analyse disponible, profil incomplet, entretien (7 dimensions, « Ce que j'ai compris », voix : écoute, micro indisponible, lecture), génération en 4 étapes, résultat en 5 sections, erreur ; photo personnelle facultative.
  - **Export PDF** de l'analyse, fabriqué dans le navigateur (pdf-lib + police DejaVu), avec lecture ou partage sur téléphone.
- **Le Créateur n'est pas réalisé** (désactivé, « Écran suivant »), conformément à la consigne.
- **Aucun appel réseau vers un serveur de données.** Les seuls accès externes sont Google Fonts (Geist, Inter Tight, Space Grotesk) et les deux fichiers de police pour le PDF. Les fonctions de rapport d'erreurs de Lovable ne s'activent que dans son éditeur.

## 2. Résultats des tests (exécutés dans la copie isolée)

**45 tests sur 46 passent.** Le test en échec vérifie que le bouton « Code » de l'en-tête sert une archive `gabriel-source.zip` : l'archive n'est pas dans la livraison, et ce bouton ne doit de toute façon pas exister en production. Je n'ai **pas** lancé de build de production ni ouvert l'application dans un navigateur : je ne peux donc pas encore confirmer le rendu réel.

## 3. Ce qui bloque ou demande du travail pour l'intégrer à Gabriel

### Bloquant

1. **Le rendu côté serveur est incompatible avec Flask.** TanStack Start produit un serveur (Nitro/Cloudflare). Gabriel sert une page Flask qui charge un script. **Il faut un build « navigateur seulement »** : retirer Start, Nitro, `server.ts`, `start.ts`, `routeTree.gen.ts`, `error-capture.ts`, `error-page.ts`, `lovable-error-reporting.ts`, et monter directement le composant `Index` avec Vite. C'est faisable, car il n'y a qu'une route.
2. **Les composants lisent leurs données en dur.** Six fichiers importent `@/data/demo` directement : `Widgets.tsx`, `PsychologistResults.tsx`, `analysis-pdf.ts`, `StrategyPrimitives.tsx`, `StrategyInterview.tsx`, `routes/index.tsx`. Tant que ça reste ainsi, l'écran affichera toujours le débat politique d'exemple. Il faut un **fournisseur de données** (un contexte) alimenté par l'API réelle, et que ces six fichiers le lisent.
3. **Tout le comportement est simulé :**
   - « Nouvelle analyse » ajoute une entrée fictive dans la liste, sans rien lancer.
   - L'entretien du Stratège suit un **scénario écrit** (`interviewScript`), pas le vrai serveur.
   - La génération du Stratège est un minuteur de 2,8 secondes ; le résultat est un **exemple figé** (`strategyExample`).
   - La voix utilise la synthèse et la dictée **du navigateur**, pas les routes `/voice/*` de Gabriel (voix ElevenLabs choisie).
   - Les profils (« Plan Premium », « 12 analyses », « 1 480 commentaires ») sont inventés.

### À corriger avant toute mise en ligne

4. **Données inventées affichées comme vraies :** `AnalyticsChart` et la série `analytics` (courbes 7 / 30 / 90 jours générées par une formule), profils, historique. Cela enfreint la règle « aucune donnée inventée ». À retirer ou brancher.
5. **Photos Unsplash** (8 références) pour les agents, les profils et les personas. À remplacer par les vrais portraits des agents de Gabriel et, pour les personas, par les 15 portraits à venir.
6. **Le bouton « Télécharger le code »** de l'en-tête (`/downloads/gabriel-source.zip`) et le script `make-source-zip.sh` : à supprimer.
7. **Une partie du code est pensée pour l'ordinateur** (largeurs ≥ 641 px). Comme tu veux le mobile seulement, on ne monte ce bundle que pour les téléphones ; ce CSS reste inutile mais inoffensif.
8. **Le coût du Stratège est écrit en dur** (`STRATEGY_COST = 50`) : à lire depuis le serveur.
9. **Conflits possibles de style :** Tailwind 4 réinitialise le style de toute la page. Sans risque ici car le bundle mobile aura sa **propre page** `/m`, mais il ne faut jamais le charger dans la page actuelle.

### Points positifs
- Code propre, typé, testé, découpé en petits composants.
- Les libellés et le parcours collent exactement aux deux briefs. Le Stratège reprend le vrai fonctionnement (7 dimensions, « Ce que j'ai compris », 3 états de voix, 4 étapes de génération, 5 sections, coût de 50 crédits, miniature et résumé transmis par le Psychologue).
- Le JSON réel que je t'avais préparé est bien utilisé (miniature, brief, émotions, personas, 10 commentaires).
- Les états vides sont prévus pour les données absentes.

## 4. Plan d'intégration proposé

**Emplacement :** nouveau dossier `frontend-mobile/` (son propre `package.json`, ses dépendances), **séparé** de `frontend-react/` (qui n'a ni Tailwind ni React 19 verrouillé). Construction vers `static/gabriel-mobile/`. Route Flask `/m` + gabarit + redirection des téléphones (voir `docs/audit-mobile-et-integration-lovable.md`).

**Étapes**
1. **Rendre le code autonome :** build Vite navigateur seulement, suppression de ce qui est lié au serveur, de Lovable et du bouton de téléchargement. Vérifier qu'il démarre avec ses données d'exemple.
2. **Couche de données** (`lib/api.ts` + contexte) : adaptateurs de la réponse réelle vers les formes de `demo.ts`. Tests sur des analyses réelles.
3. **Psychologue :** accueil et bandeau (`/history`), lien (`/analyze` aperçu), lancement + attente (`/analyze`, `/status`), synthèse et personas (`/history/{id}/load`), historique, menu Espaces.
4. **Stratège :** entretien (`/business-context`, `/context-chat`), voix (`/voice/*`), génération (`/strategize`, `/status`), résultat (`/strategies/{id}`), coût et crédits.
5. **Compte et menu :** crédits, profil business, déconnexion, tarifs/paiement.
6. **Créateur et écrans non conçus** : selon tes décisions (voir ci-dessous).
7. **Route `/m` et redirection des téléphones**, derrière un réglage, avant toute ouverture aux vrais utilisateurs.
8. **Portraits** : remplacer les photos Unsplash.
9. **Vérification** en 390 × 844 avec de vraies données, puis compte-rendu.

**Ce que je ne fais pas sans ton accord :** enregistrer dans Git, pousser, ou mettre en ligne (le bundle de Gabriel est suivi dans Git et servi tel quel par Render).

## 5. Décisions nécessaires (inchangées depuis l'audit)

1. **Créateur** : réutiliser le composant actuel dans le bundle mobile (recommandé), ou renvoyer vers la version actuelle ?
2. **Conversation, Mémoire, Bibliothèque, Cross Analyse, Tarifs** : réutiliser l'existant, ou lien vers la version ordinateur ?
3. **Mobile actuelle** : la garder en solution de repli (recommandé) ou la retirer ?
4. **Tablettes** : ordinateur (recommandé) ou mobile ?
