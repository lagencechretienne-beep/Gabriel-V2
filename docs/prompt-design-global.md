# Prompt : design global de Gabriel, dans la continuité de la version mobile

Copie tout ce qui suit dans une nouvelle session.

---

## Contexte

Gabriel est un produit français d'analyse du comportement humain (Flask + React, repo `Gabriel V2`). Trois agents se suivent : le **Psychologue** (porte d'entrée, analyse d'audience à partir de commentaires), **Le Stratège** (décision), **Le Créateur** (contenus). Les textes sont en français, simples, sans jargon.

Nous venons de redessiner la **version mobile** (largeur ≤ 640 px) en profondeur, d'abord par une maquette (`docs/maquette-mobile-psychologue.html`), puis dans l'application. Ta mission : **étendre cette même direction au reste du site** (ordinateur, pages publiques, Stratège, Créateur), sans rien casser de ce qui existe.

## La direction de design (à respecter exactement)

**Esprit :** noir et blanc, épuré, beaucoup d'espace, « Apple senior designer ». Le vide est un luxe. Peu d'éléments par écran, une seule action principale.

**Couleurs (une seule couleur d'accent) :**
- Fond de page : gris neutre clair `#eeeeec` (accueil : blanc).
- Cartes : blanc pur `#ffffff`, sans bordure, ombre très douce.
- Encre : `#131211`. Textes secondaires : `#6f6b64`, `#7a7a76`, `#8a857c`, `#a29d94`.
- **Unique accent : le vert menthe `#43D98A`** (jauges, contour de photo, pastille « positif », carte « insight » en verre vert). Jamais de violet, rose, orange ou rouge.
- Pas de dorure (l'ancien or `#b08a52` est abandonné), pas de « bulle 3D », pas de halos colorés.

**Typographie :** Space Grotesk pour les titres, Inter Tight pour le texte. Titres en **deux tons** : première ligne en gris `#a29d94`, seconde en encre, plus appuyée (ex. « Psychologie / avancée. », « Décryptage de / votre audience… »). Gros chiffres très fins (poids 300). Pas de police à chasse fixe, pas de petites majuscules espacées.

**Formes :** cartes très arrondies (16 à 24 px), boutons en pilule, un seul bouton plein noir par écran. Petit picto dans un cadre en pointillés à gauche des titres de carte. Boutons de navigation (menu, compte) **sans cercle ni cadre**, simples icônes.

**Tailles :** sobres. Jamais « trop gros » (l'utilisateur l'a demandé plusieurs fois). Titres d'écran 22 à 26 px, texte 13,5 à 16,5 px.

## Ce qui est déjà fait sur mobile (modèle à décliner)

- **En-tête :** menu à gauche, **capsule de trois visages** (Psychologue, Stratège, Créateur, vrais portraits) au centre, icône crédits à droite. Un appui sur la capsule ouvre la liste des agents avec leurs noms. Plus de barre d'onglets en bas.
- **Menu (burger) :** liste simple façon application de chat (Conversation, Activité, Mémoire, Analyses, Cross Analyses, Stratégies, Bibliothèque, puis Espaces de travail), bouton noir flottant « + Analyse » et bouton Paramètres en bas. Paramètres en cartes arrondies, avec crédits, profil, plan, guide, suppression, déconnexion en rouge.
- **Accueil Psychologue :** cerveau numérique en traits fins (encre sur blanc), titre en deux tons, phrase courte, zone de saisie blanche en pilule en bas (« + », champ, bouton rond noir). Bandeau « Dernière analyse » collé au-dessus de la saisie.
- **Écran d'analyse :** titre en deux tons, orbe de points, puis **liste verticale d'étapes** (rond coché, titre, phrase, pastilles cochées).
- **Synthèse du Psychologue (le plus important) :** **d'abord le tableau de bord** (anneau en traits des émotions avec le pourcentage dominant au centre dans une carte verre vert ; tonalité ; audience hommes/femmes et âge ; peurs et aspirations ; indicateurs), **puis les personas** (cartes qu'on fait glisser, fiche détaillée en feuille par le bas), puis les 10 commentaires les plus likés. Bouton « Détail » pour l'ancien affichage complet, et « Passer au Stratège ».

Fichiers de référence : `frontend-react/src/gabriel-v2/` → `components/WorkspaceTabs.jsx`, `components/Sidebar.jsx` (bloc `.gv2-mm`), `components/MobileResult.jsx`, `psy-v2/PsychoScene.tsx`, `psy-v2/BrainMark.tsx`, `styles.css` (blocs « Mobile » ajoutés à la fin).

## Ce que tu dois faire

1. **Lis d'abord** ces fichiers et regarde les captures/maquette avant de proposer quoi que ce soit.
2. **Propose un plan court** (quels écrans, dans quel ordre), puis attends mon accord.
3. Ordre suggéré : (a) synthèse du Psychologue sur ordinateur dans la même logique (tableau de bord d'abord, personas ensuite), (b) accueil et écran d'analyse sur ordinateur, (c) Stratège, (d) Créateur (ses étapes réelles : comprend l'intention, rédige, se critique, vérifie qu'aucun fait n'est inventé, renforce les points faibles), (e) pages publiques (landing, tarifs).
4. Pour chaque écran : montre une **capture** avant de continuer. Ne décris pas, montre.

## Règles à ne jamais enfreindre

- **Aucune donnée inventée.** Un chiffre affiché vient du résultat d'analyse. Si c'est une estimation, une petite note honnête le dit (ex. « Chaque trait pèse environ 1,4 % des commentaires analysés »).
- **Performance et fluidité d'abord :** chargement à la demande, affichage progressif, attente soignée (étapes visibles), rien qui bloque l'écran.
- **Ne casse pas l'existant :** la version ordinateur reste inchangée tant que je n'ai pas validé un écran. Tout le style mobile est sous `@media (max-width: 640px)`.
- **Respecte `prefers-reduced-motion`** et la lisibilité (contrastes, zones tactiles de 44 px minimum).
- **Réponds-moi en phrases simples**, sans jargon technique. Je dicte à la voix : si un message est coupé ou confus, signale-le au lieu de deviner.
- **Git :** ne commite jamais sans demande. Ne touche pas aux fichiers de l'autre session (Stratège : `AppShell`/`styles.css` partagés avec prudence), ne commite pas le bundle `static/gabriel-v2/`.
- Les captures mobiles se font en 390×844 ; l'application se lance avec `AUTH_ENABLED=false NLP_PRELOAD=false PORT=5050 venv/bin/python3 app.py`, le front se construit avec `npm run build:gabriel-v2` dans `frontend-react`.

## Idées enregistrées, pas encore faites

- Avatar du Psychologue qui lit à voix haute la fiche persona (avec copier / télécharger).
- Relais visuel entre agents (anneau qui glisse d'un visage à l'autre) : testé puis **retiré** à ma demande, n'y reviens pas sans que je le redemande.
- Nuage de points par persona : impossible tant que le serveur ne renvoie pas une valeur par commentaire.
