# Prompt Lovable n°0 — Notre design actuel, ce qui ne va pas, ce que tu dois améliorer

> À envoyer **en premier**, avant `PROMPT_LOVABLE_FRONTEND.md` et `PROMPT_LOVABLE_PARCOURS.md`.
> Il explique d'où l'on part. Tu ne repars pas d'une page blanche : tu **améliores** un produit
> existant, sans casser son fonctionnement ni ses données.

## 1. Ce qui existe aujourd'hui (le constat factuel)

Gabriel est une application React (« shell gabriel-v2 ») servie par un backend Python. Elle est
**fonctionnelle de bout en bout** : l'analyse d'audience, l'entretien vocal du Stratège et la
génération de contenus tournent pour de vrai. Le problème n'est pas ce que ça fait, c'est **comment
ça se présente**.

### Structure actuelle
- **Rail d'icônes** à gauche (54 px) + volet de navigation repliable (~220 px).
- **Barre d'onglets** en haut : Conversation · Psychologue · Ariane · Créateur · Activité · Mémoire,
  avec de petits portraits ronds pour les trois agents.
- **Colonne centrale** : le contenu de l'agent.
- **Panneau de contexte** à droite (~320 px) : change selon l'agent (mission, « Lecture
  stratégique » pour Ariane, « Atelier » de réglages pour le Créateur).
- Thème clair (ivoire/blanc, encre froide) + mode sombre.

### Ce qui est déjà bien (à conserver)
- La **palette sobre** : fonds `#f5f5f7` / blanc, encre `#1d1d1f`, texte `#515154`, filets `#e5e5e7`.
- Les **trois accents d'agent** : sauge `#718078` (Psychologue), ardoise `#66727d` (Ariane),
  terracotta `#b66f57` (Créateur) ; champagne `#b08a52` réservé aux décisions.
- Les polices : **Space Grotesk** (titres), **Inter Tight** (texte), **JetBrains Mono** (étiquettes).
- Le **ton éditorial** d'Ariane (grand texte, peu de décor) — c'est la direction à étendre.
- Le principe « un bloc sans donnée disparaît » (jamais de placeholder).

## 2. Ce qui ne va pas (diagnostic honnête)

Le design a été construit par couches successives, par plusieurs mains. Résultat mesuré dans le code :

1. **Échelle typographique incohérente.** Une quinzaine de tailles différentes, dont l'essentiel entre
   **9 et 13 px** (8, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13 px…). C'est trop petit et sans
   hiérarchie : tout a le même poids visuel, la lecture fatigue, les panneaux latéraux sont presque
   illisibles.
2. **Trop de variantes pour la même chose.** Une dizaine de rayons de bordure différents
   (8, 9, 10, 12, 20 px, pilules…), de nombreux gris proches (`#f2f3f3`, `#e4e4e4`, `#9a9a9a`,
   `#ffffff`…). Les cartes, pastilles et boutons ne forment pas une famille.
3. **Densité d'outil interne, pas de produit premium.** Beaucoup d'informations par écran, peu d'air,
   des étiquettes en 8–10 px en majuscules, des panneaux qui répètent ce que dit la colonne centrale.
4. **Pas de moment fort.** Chaque écran commence par un titre et un champ, jamais par une vraie
   *hero* qui dit pourquoi l'agent existe et donne envie d'agir. L'arrivée dans un agent est froide.
5. **Résultats en « cartes empilées ».** Le rapport du Psychologue (plusieurs milliers de lignes de
   rendu) et celui d'Ariane ressemblent à des listes de boîtes identiques : pas de rythme, pas de
   chiffre-héros, pas de mise en scène des données (jauges, donuts, frises) alors que ce sont les
   points forts du produit.
6. **Peu de vie.** Quasi aucune animation d'entrée, états de chargement basiques, transitions entre
   agents inexistantes. On ne sent pas que « le travail se fait ».
7. **Incohérence entre agents.** Le Créateur est le plus abouti (conversation + Atelier), Ariane est
   en cours d'habillage, le Psychologue est le plus dense. Trois univers visuels côte à côte.
8. **Marque floue.** Le même écran mélange « Stratège » et « Ariane » ; la page d'accueil publique
   (landing) et l'application n'ont pas le même langage visuel.

## 3. Ce que tu dois faire (objectif de refonte)

**Objectif : un produit qui paraît simple, calme et haut de gamme — et que l'on comprend en 5
secondes.** Pas plus de fonctions, plus de clarté.

### Les 8 chantiers, par ordre de priorité
1. **Une échelle typographique unique et lisible.** Définir 6 niveaux maximum
   (ex. Display 40–56 · H1 28–32 · H2 20–22 · Corps 16 · Secondaire 14 · Étiquette mono 12).
   **Plancher : 12 px** (14 px pour tout texte de lecture). Interdit : tout ce qui est < 12 px.
2. **Un système de tokens** : 1 échelle d'espacement (4/8/12/16/24/32/48/72), **3 rayons**
   (petit 8, carte 16, pilule), **4 niveaux de gris** maximum, 1 ombre douce, 1 filet. Tout
   composant en dérive. Fournir le fichier de tokens (CSS variables) clair + sombre.
3. **Une vraie hero par agent** (voir parcours) : grand titre, une phrase, une action principale,
   un visuel signature animé (onde pour Ariane, constellation d'émotions pour le Psychologue, page
   qui s'écrit pour le Créateur). L'arrivée dans un agent doit être un moment.
4. **Des résultats mis en scène.** Un **chiffre-héros** ou une **phrase-héros** en tête, puis des
   sections avec rythme (pleine largeur / deux colonnes / frise), des visualisations soignées
   (donut, jauges, barres comparatives, frise 90 jours) plutôt que des boîtes identiques. Un résultat
   se lit comme un article éditorial, pas comme un tableau de bord.
5. **De l'air.** Doubler les marges internes actuelles, colonnes de lecture ≤ 70 caractères,
   panneau latéral plus étroit, plus sobre et **fermé par défaut** quand il n'apporte rien.
6. **Du mouvement utile** : entrées échelonnées, jauges qui se remplissent, états de chargement
   narratifs (« Ariane structure votre stratégie… »), transitions douces entre onglets, micro-retours
   sur chaque action (copié, sauvegardé). Jamais décoratif, toujours coupé par
   `prefers-reduced-motion`.
7. **Une identité commune, trois nuances.** Mêmes composants, mêmes tokens ; seule la couleur
   d'accent et le visuel de hero changent par agent. Unifier le nom : **Ariane** partout pour le
   Stratège. Aligner l'application sur la page d'accueil publique (même langage, mêmes cartes).
8. **Mobile et sombre de premier rang**, pas un rattrapage : navigation en tiroir/barre basse,
   composeur ancré, lecture confortable à une main.

### Références de ton (à interpréter, pas à copier)
Éditorial et calme (grande typographie, beaucoup de blanc), précision d'un outil de conseil, chaleur
discrète. **Éviter** : dégradés violets, glassmorphism partout, emojis comme icônes, dashboards
saturés de cartes, couleurs vives décoratives.

## 4. Contraintes techniques (non négociables, pour que l'intégration soit simple)
- Livre des **composants React + TypeScript + Tailwind purement visuels** : données en props,
  callbacks en props, **zéro appel réseau**. Données de démo dans `mocks.ts`, avec les mêmes noms
  de champs que ceux décrits dans les deux autres prompts.
- **Ne change pas le sens des données ni les noms de champs** : l'intégration branche tes composants
  sur le vrai backend sans les réécrire.
- Chaque composant : états `vide / chargement / résultat / erreur`, clair + sombre, mobile.
- Un seul fichier de tokens + une page « design system » listant boutons, cartes, pastilles,
  jauges, onglets, champs, onde vocale, tableaux, modales.

## 5. Ordre de livraison
1. Tokens + design system (page de référence).
2. Shell (navigation, onglets, panneau de contexte, en-tête, crédits).
3. **Ariane** (c'est la direction de référence), puis **Psychologue**, puis **Créateur**.
4. Landing publique + inscription.
5. Écrans transverses (tarifs, activité, mémoire, états d'erreur).
À chaque étape, montre-moi avant de continuer.
