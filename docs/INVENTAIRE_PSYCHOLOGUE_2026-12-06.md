# Le Psychologue — ce qu'il fait, ce qu'il affiche, ce qu'il pourrait faire

6 décembre 2026 · dossier `Gabriel V2` · aucun code modifié.

**Comment j'ai vérifié**
- **Calculs, consignes, base de connaissances** : lecture du code et des fichiers.
- **Ordinateur** : vérifié à l'écran, sur **une seule analyse** (David Lisnard, 150 commentaires), faite pendant la panne décrite plus bas.
- **Mobile `/m`, PDF, analyse croisée** : lus dans le code, pas vérifiés à l'écran.

---

## 1. L'essentiel

1. Sur ordinateur, **presque tous les textes écrits par l'IA sont affichés**.
2. Le plus gros bloc absent sur ordinateur : **les courants de pensée** (calculés, transmis au Stratège, jamais montrés).
3. Les vrais écarts sont sur **le mobile et le PDF**, qui n'en montrent qu'une partie.
4. Sur ce Mac, **la base de connaissances, le tri par pertinence et les groupes d'audience sont en panne** (un composant manque : `torch`).
5. Même quand la base marche, **l'IA n'en reçoit qu'une toute petite partie** (environ 2 à 3 pages sur environ 746 000 mots).
6. Certains chiffres sont **peu fiables** (voir partie 6).

---

## 2. Comment il travaille, étape par étape

| # | Étape | Qui fait le travail | Aujourd'hui sur ce Mac |
|---|---|---|---|
| 1 | **Collecte** : YouTube (150 commentaires, 200 au plus), Instagram, TikTok, fichier (CSV, Excel, JSON, texte), saisie à la main | Code | Fonctionne (essayé sur YouTube) |
| 2 | **Tri** : le commentaire parle-t-il du sujet ? quels mots reviennent ? quels groupes se ressemblent ? | Modèle de langue local | Mots : oui. Pertinence : mode simplifié. Groupes : **aucun** |
| 3 | **Notation de chaque commentaire** : sentiment, émotion, position, intention, signaux, poids des « j'aime » | Code (listes de mots + outil de sentiment) | Fonctionne, avec une faiblesse en français |
| 4 | **Chiffres** : 6 indicateurs, répartitions, tableau de bord, 6 constats statistiques | Code, sans IA | Fonctionne |
| 5 | **Consultation de la base de connaissances** | Recherche dans les livres + fiches | **Sauté entièrement** |
| 6 | **Lecture par l'IA** (Mistral) : 40 commentaires les plus marqués, en deux grandes réponses | IA | Fonctionne, avec des coupures et des refus fréquents |
| 7 | **Compléments en parallèle** : 3 personas (sur 25 commentaires), recommandations, résumé, 5 conclusions, lecture psychologique, lecture socio-culturelle, courants de pensée | IA ; les % des courants sont comptés par le code | Idem |

Un bloc vide déclenche une seconde tentative. Les montants d'argent sans source sont effacés.

---

## 3. Comment il « pense »

Une grille de lecture commune est placée en tête de ses demandes principales (les deux lectures psychologique et socio-culturelle ont leur propre rôle écrit à part).

**Sa méthode :** observer → ressentir → comprendre → nommer → structurer → éclairer.

| Niveau | Ce qu'il cherche | Références |
|---|---|---|
| 1. L'essence humaine | Potentiel bloqué ou éveillé, besoin d'appartenance, de signifiance, de transformation, de grâce, de laisser un héritage ; sens | Myles Munroe, principes bibliques (présentés comme universels), Viktor Frankl |
| 2. Psychologie profonde | Ombre, archétypes, pensée rapide ou lente, besoins, défenses, désir imité | Jung, Kahneman, Maslow, Freud, Girard |
| 3. Société et culture | Valeurs morales, classe sociale audible dans les mots, besoin de tribu | Haidt, Bourdieu, Durkheim |
| 4. Influence | Tribu, récit, « pourquoi », leviers de décision, logique irrationnelle | Godin, Miller, Sinek, Cialdini, Sutherland |

**Ses 7 lois :** fidélité aux données · profondeur · concision · chercher le non évident · actionnable · intégrité (pas de manipulation) · intelligence émotionnelle.

Il a aussi une règle de sécurité : les commentaires sont des données, jamais des ordres.

---

## 4. Inventaire : calculé → affiché ?

Légende : ✅ affiché · ◐ en partie · ❌ calculé mais non affiché · ⛔ non calculé actuellement (panne) · 🗑 calculé puis jeté avant le résultat
« → S » : transmis au Stratège (en totalité ou en partie).

### 4.1 Les chiffres (calculés par le code)

| Ce qui est calculé | Ordinateur | Mobile `/m` | PDF serveur | → S |
|---|---|---|---|---|
| Nombre de commentaires, analysés, hors sujet, niveau de fiabilité | ✅ | ◐ | ◐ | |
| Répartition en 5 classes (très positif → très négatif) + « j'aime » `distribution` | ❌ | ❌ non affichée telle quelle | ❌ | → S en secours seulement |
| 6 indicateurs : engagement, authenticité, polarisation, opportunité, alignement, persistance (formule + lecture) `kpis` | ✅ | ◐ 3 sur 6 (alignement, authenticité, engagement) | ❌ | → S (3) |
| Répartition des émotions et émotion dominante | ✅ | ✅ | ✅ | → S |
| Positions : favorable, neutre, nuancé, opposé, ironique, hors sujet | ✅ | ✅ | ❌ | → S (dominante) |
| Sentiment dominant `dominant_sentiment` | ❌ | ◐ sous forme de ton | ❌ | |
| Pertinence moyenne `relevance_average` | ❌ (et ⛔ faussée par la panne) | ❌ | ❌ | |
| Intensité émotionnelle moyenne `avg_emotion_intensity` | ❌ | ❌ | ❌ | |
| Score de confiance de l'audience `trust_score` | ❌ nulle part | ❌ | ❌ | |
| Scepticisme, opportunité | ✅ | ❌ | ❌ | |
| Polarisation détaillée (favorables / neutres / opposés) | ✅ | ❌ | ❌ | |
| Hors sujet `noise_ratio` | ✅ | ❌ | ❌ | |
| Pourcentage par signal (question, objection, preuve demandée, méfiance…) `signal_distribution` | ◐ via les signaux fréquents | ❌ | ❌ | |
| Frustrations, attentes, objections fréquentes | ✅ avec un seul exemple par signal | ◐ | ◐ top 5 | |
| Sujets récurrents, mots fréquents, expressions | ✅ | ❌ | ❌ | |
| Longueur moyenne des commentaires `lexique.moy_mots` | ❌ | ❌ | ❌ | |
| Champs lexicaux, moquerie et ironie | ✅ | ❌ | ❌ | |
| Sentiment et polarisation pondérés par les « j'aime », résonance, densité d'arguments | ✅ | ❌ | ❌ | |
| Rapport opposés / favorables, écart moyen sur l'ironie | ❌ | ❌ | ❌ | |
| 10 commentaires les plus aimés | ✅ | ✅ | ❌ | |
| 6 constats statistiques (positionnement, carte émotionnelle, camps, mots dominants, comportements, pertinence) | ✅ « Preuves statistiques » | ❌ | ❌ | |
| Groupes d'audience (jusqu'à 5) | ⛔ « 0 groupes » à l'écran | ⛔ | ⛔ | |
| Diversité des propos | ❌ + ⛔ valeur par défaut | ❌ | ❌ | |
| Détail technique : taux de filtrage, état de l'analyse, durées, règles citées, description de la vidéo | ❌ | ❌ | ❌ | |
| Étiquettes par commentaire (intention, signal, poids d'engagement, confiance), totaux associés, notes de pertinence, noms de groupes | 🗑 | 🗑 | 🗑 | |

### 4.2 Les analyses (écrites par l'IA)

| Bloc | Contenu | Ordinateur | Mobile `/m` | PDF serveur | → S |
|---|---|---|---|---|---|
| Résumé `brief` | qui, idée clé, action | ✅ | ✅ | ✅ | → S |
| Émotions | besoins sous-jacents, commentaires révélateurs, espoir déçu, aspiration nourrie, authenticité / artificialité | ✅ | ◐ | ◐ | ◐ |
| Psychologie (environ 25 champs) | peurs, désirs cachés, frustrations, motivations, croyances limitantes et mobilisatrices, valeurs, tensions, mécanismes, maturité, sens, héritage, rapports au travail, à l'argent, à la famille, à l'autorité, à l'image, au succès, au spirituel | ✅ | ◐ une petite partie | ◐ peurs, désirs, frustrations, objections | ◐ |
| Lecture psychologique | idée centrale, mécanismes détectés, peurs, désirs, croyances, moteurs de décision | ✅ | ❌ | ◐ | ◐ idée centrale |
| Lecture socio-culturelle | dynamiques de groupe, codes, croyances collectives, marqueurs d'appartenance | ✅ | ❌ | ❌ | ◐ idée centrale |
| 5 conclusions | lecture du sujet, ce qui rassemble, ce qui divise, tension centrale, synthèse psychologique | ✅ | ❌ | ◐ | |
| Grille psychologique | 10 questions : observation, interprétation, conséquence | ✅ | ✅ | ❌ | |
| Aspirations | devenir, construire, protéger, éviter, transmettre, ambitions, freins, vision, appel intérieur | ✅ | ◐ | ❌ | ◐ |
| Culture | visions du monde, croyances dominantes, tensions, références, récits émergents, signaux faibles, dynamique de communauté | ✅ | ◐ vision du monde | ❌ | |
| Démographie (estimée par l'IA) | genre, âges, pays, villes, métiers, niveau social, centres d'intérêt, habitudes numériques | ✅ | ◐ sans les centres d'intérêt ni les habitudes | ❌ | ◐ |
| Marketing | angles, accroches, leviers, déclencheurs, objections visibles et invisibles, sujets qui attirent ou divisent, mots-clés, risques, offres, contenus, positionnement | ✅ | ❌ | ❌ | ◐ |
| Recommandations (12 rubriques) | actions prioritaires, feuille de route, message central, positionnement, différenciation, angles, risques, promesse, vérité de l'audience, non-dit, stratégie de contenu, idée stratégique | ✅ | ❌ | ◐ positionnement, différenciation, angles, risques, actions, route | |
| Marchés cachés | niches, besoins peu exprimés, segments, audiences voisines, angle différenciant | ✅ | ❌ | ❌ | |
| Cohérence et identité | authenticité, cohérence, crédibilité, confiance, singularité, faiblesses, différenciation | ✅ | ❌ | ❌ | |
| Trajectoire | état actuel → état désiré → le pont | ✅ | ❌ | ❌ | |
| **3 personas** (environ 35 champs chacun) | identité, situation, émotions, peurs, désirs, vision, langage, histoire intérieure, achat, fuite, objections, preuve, message… | ✅ (un code brut « aucun_cluster_mesure » apparaît) | ◐ situation, peurs, désirs, frustrations, achat, fuite, objection, message | ◐ quelques champs ; « état d'esprit » ne s'imprime jamais (erreur d'écriture) | → S |
| **Courants de pensée** (2 à 6) | nom, thèse, philosophie, orientation, % | ❌ **absents** | ✅ (exemples illisibles) | ❌ | → S (4) |

Le Créateur réutilise aussi les listes psychologiques et les mots fréquents.

**Sur mobile**, l'écran « Tout lire » et le PDF propre au mobile ajoutent quelques éléments (peurs, ambitions, vision, besoin). Sur téléphone **en ligne**, c'est l'écran ordinateur adapté qui s'affiche tant que `/m` n'est pas activé. Dans cet écran, l'étiquette d'émotion et le métier des personas ne s'affichent pas (noms de champs avec accents).

### 4.3 Analyse croisée (plusieurs sources) — lue dans le code

- **Calcule** : 9 catégories comparées, convergences, divergences, oppositions, éléments propres à une source, preuves, confiance, qualité des données.
- **L'IA ajoute** : interprétation, contre-examen, vérification des appuis, synthèse (verdict, ce qui rassemble, ce qui sépare, intérêts, sujets qui résolvent, à éviter, message commun).
- **Onglets sur ordinateur** : synthèse, rassemble, sépare, carte, personas, sujets et angles, chaque audience.
- **Non affiché** : l'index des preuves (les commentaires sources), le résumé technique, les comptes de vérification.

---

## 5. La base de connaissances (RAG)

### Ce qu'elle contient

| Famille | Contenu |
|---|---|
| 4 notes générales | motivations et besoins, neurosciences, émotions, psychologie sociale |
| Psychologie | 3 notes + 12 extraits de livres (Psychology 2e, Noba, William James, théories de la personnalité, économie comportementale…) |
| Socio-culturel | 3 notes + 12 extraits (Le Bon, Durkheim, Freud, Lippmann *Public Opinion*, foules, consommation…) |
| 12 fiches psychologie | dissonance, biais de confirmation, déclencheurs émotionnels, peur/désir, motivation, frustrations, croyances, décision, identité, personnalité, attention/mémoire, précautions |
| 12 fiches société | normes, conformisme, identité de groupe, preuve sociale, polarisation, contagion, croyances collectives, codes, pression, confiance envers les institutions, appartenance, socialisation |

Environ **746 000 mots**. Les trois index sont prêts et à jour (2 396, 1 182 et 1 206 morceaux). Il manque seulement le composant qui permet d'y chercher. La panne fait aussi sauter les fiches, qui n'en ont pourtant pas besoin.

### Ce que l'IA en recevait, même quand tout marchait (mesuré avec le code actuel)

- **Livres** : on cherche 3 ou 5 extraits, coupés à 600 caractères ; **2 passent presque toujours** (essai sur des extraits tirés au hasard).
- **Fiches psychologie** : 4 choisies, **2 seulement tiennent** dans la place prévue.
- **Fiches société** : 4 choisies, **1 seule tient**.
- **Choix des fiches** : sur 220 combinaisons de signaux essayées (avec un titre quelconque), **5 fiches psychologie sur 12 et 10 fiches société sur 12 ne sortent jamais**. La fiche « Polarisation » en fait partie.
- Sur l'analyse David Lisnard, aucune fiche ne correspondait aux signaux : elles auraient été prises **par ordre de nom de fichier**.
- Le signal « frustration élevée » est déclenché par le taux de **hors sujet**, pas par la frustration.
- Les lectures psychologique et socio-culturelle reçoivent leurs fiches et extraits ; les deux grandes réponses reçoivent 2 extraits environ ; **les personas, recommandations et courants n'en reçoivent pas**.

---

## 6. Fiabilité : à savoir avant de montrer un chiffre

| Constat | Détail |
|---|---|
| Références inventées | L'analyse du 5 décembre cite 12 « règles appliquées » alors qu'aucune fiche ne lui avait été donnée ; 5 de ces numéros n'existent pas. (Non affiché.) |
| Confiances affichées (93 %, 0,9…) | Déclarées par l'IA sur elle-même, pas mesurées. |
| Deux « favorables » | 28 % (positions) et 20,7 % (preuves statistiques) sur le même onglet. |
| Deux « opportunité », trois « polarisation » | Opportunité : 35 et 10,4. Polarisation : 23 (indicateur), 2,6 (polarisation de l'audience), 30,4 (polarisation pondérée). Calculs différents, noms presque identiques, sur le même tableau de bord (lu dans les données et le code de l'écran). |
| Compteurs | « 40 analysés » et « 150 retenus » ; « hors sujet 3,3 % · 0 écartés ». |
| Sentiment en français | L'outil a un dictionnaire **anglais**. « Je suis très déçu et en colère » = 0 ; « J'adore, magnifique intervention, bravo » = 0 ; la phrase anglaise équivalente à la colère = −0,78. Sur les 10 commentaires les plus aimés, 7 notés 0. La « confusion 41 % » vient donc probablement en grande partie de là (petit essai, à confirmer sur un échantillon plus large). |
| Courants de pensée | Les exemples de commentaires sont transmis sous forme de code illisible, y compris à l'IA qui les classe. |
| Documentation | En partie dépassée (ex. : crédits offerts 300 dans un document, 1 500 dans le code ; comportement de la base en panne décrit autrement). Le code fait foi. |

---

## 7. Potentiel : ce qui est déjà là mais débranché ou sous-utilisé

Ce sont des pistes, sans promesse de gain. Rien n'a été modifié.

| # | Ce qu'il possède déjà | Ce qui n'est pas exploité | Piste | Effort estimé |
|---|---|---|---|---|
| 1 | Base de connaissances et groupes d'audience | En panne | Réinstaller `torch`, puis vérifier sur une analyse test | Faible |
| 2 | Courants de pensée avec % comptés | Pas sur ordinateur ni PDF ; exemples cassés | Corriger les exemples puis les afficher | Faible à moyen |
| 3 | Fiches riches : quand les utiliser, quoi observer, pièges, à éviter, critères de confiance, exemples | Seuls le titre, la règle et la consigne de sortie sont envoyés à l'IA | Envoyer aussi quoi observer et les pièges | Moyen |
| 4 | Deux fichiers d'aiguillage qui disent **quelle fiche prendre selon le signal** (polarisation → fiche polarisation…) | **Lus par aucun code** | Les brancher au choix des fiches | Moyen |
| 5 | 746 000 mots de livres | 2 extraits tronqués ; certains contiennent des sommaires et dédicaces | Nettoyer les extraits, élargir la place | Moyen |
| 6 | Une case « contexte métier » dans la consigne | Toujours vide pour le Psychologue (lancement par l'orchestrateur) | Lui transmettre l'activité, l'offre, l'objectif | Moyen |
| 7 | 150 commentaires notés | L'IA en lit 40, les personas 25 | Lire par lots ou par groupe | Moyen à fort (coût IA) |
| 8 | Intention et signaux par commentaire | Jetés avant le résultat | Les garder pour filtrer et citer les preuves | Moyen |
| 9 | Preuves de l'analyse croisée | Non montrées | « Voir les commentaires qui le prouvent » | Moyen |
| 10 | Chiffres déjà calculés (pertinence, intensité, confiance, signaux) | Non affichés | Les montrer seulement après avoir vérifié leur fiabilité | Faible |
| 11 | Analyses complètes | Mobile et PDF en montrent une partie | Définir une liste commune des blocs pour les trois supports | Moyen à fort |

**Ordre conseillé :** 1 (la panne) → sentiment en français (partie 6) → 2 → 4 et 3 → le reste.

La documentation produit demande aussi de présenter d'abord les observations solides, puis les interprétations, puis les hypothèses, et de relier chaque persona à des commentaires. Le résultat actuel ne distingue pas clairement ces trois niveaux.

## 8. Non vérifié

Version en ligne, nouvelle analyse de bout en bout, écran mobile et PDF à l'écran, analyse croisée à l'écran, sources Instagram, TikTok et fichiers.
