# Prompt Lovable n°2 — Fonctionnalités précises et parcours client (Hero · Psychologue · Ariane · Créateur)

> Complète `PROMPT_LOVABLE_FRONTEND.md` (design system, shell, écrans, props). Celui-ci dit
> **quoi faire concrètement** dans chaque agent, **dans quel ordre**, et comment **personnaliser
> à l'extrême**. Mêmes règles de livraison : composants visuels, props, mocks fidèles, tous les états.
> Chiffres cités = ceux du produit réel (crédits, limites). Ne pas en inventer d'autres.

Repères produit : **1 500 crédits offerts** à l'inscription · coûts : **Psychologue 80 · Stratège 50 ·
Créateur 20**. Offres : Early Access 29 € · Standard 49 € · PME 99 €.

Principe directeur de tout parcours : **un seul geste principal par écran**, la personnalisation
vient d'**une chose que l'utilisateur donne** (un lien, une phrase, un ton) — jamais d'un formulaire
à 15 champs. Plus le contexte s'enrichit, plus l'écran suivant est précis, et **on le lui montre**
(« Pris en compte : audience ✓ · offre ✓ · ton ✓ »).

---

## A. PARCOURS HERO / ACCUEIL PUBLIC (landing → premier résultat)

**Objectif** : en moins de 60 secondes, un visiteur comprend « Gabriel transforme mon audience en
décision », puis **vit un début de résultat** avant même de s'engager.

### Séquence de la page (défilement, une idée par écran)
1. **Hero** — titre fort : « Prenez la bonne décision ». Sous-titre en une phrase : « Gabriel lit
   votre audience, décide avec vous, puis écrit ce qu'il faut publier. » Un seul CTA principal
   (**« Analyser mon audience »**) + un lien discret (**« Voir un exemple de rapport »**). À droite
   ou dessous : **mini-démo vivante** (voir ci-dessous). Animation d'entrée : titre mot à mot,
   puis sous-titre, puis CTA (≈ 600 ms total).
2. **Frise « Comprendre. Décider. Créer. »** — 3 cartes reliées par un trait qui se dessine au
   scroll : Psychologue (sauge) → Ariane (ardoise) → Créateur (terracotta). Chaque carte : portrait
   rond, verbe, une phrase, un résultat concret (« 3 personas », « un plan 90 jours », « un script
   prêt à tourner »).
3. **Une section par agent** (preuve par l'exemple) : à gauche un texte court + 3 puces de bénéfices,
   à droite un **extrait réel animé** du livrable (donut d'émotions qui se remplit, carte persona, jauges
   Ariane, carte de script). Alternance gauche/droite.
4. **« Ce que Gabriel mesure réellement »** — grille de 6 cartes chiffrées (Engagement, Authenticité,
   Polarisation, Opportunité, Alignement, Persistance) qui s'animent au scroll.
5. **Plateformes** — YouTube, Instagram, TikTok actifs ; Google « bientôt » (étiqueté, jamais
   cliquable).
6. **Tarifs en bref** — 3 cartes, Early Access mise en avant ; mention « 1 500 crédits offerts ».
7. **CTA final** — « Prêt à transformer votre audience en décision stratégique ? » + bouton.

### Mini-démo du Hero (le point clé de personnalisation dès la première seconde)
- Un **champ lien** directement dans le Hero : « Collez le lien d'une vidéo YouTube… ».
- Au collage → **prévisualisation instantanée** (miniature, titre, chaîne, nb de commentaires).
- Le bouton devient **« Analyser cette vidéo »** → mène à l'inscription **en conservant le lien**
  (le visiteur ne le retape jamais).
- Sans lien : bouton secondaire « Essayer avec un exemple » qui charge un rapport de démonstration
  (clairement étiqueté *Exemple*).

### Parcours d'inscription (3 étapes max, une question par écran)
1. Connexion (Google ou e-mail + mot de passe) — rassurance : « Vos données sont privées et sécurisées ».
2. **« Que voulez-vous accomplir ? »** — 3 grandes cartes : *Comprendre mon audience* · *Clarifier mon
   offre* · *Préparer une stratégie*. Le choix détermine le premier agent ouvert.
3. Arrivée dans l'espace de travail, **guide en 5 étapes** (skippable) puis agent choisi, avec le lien
   déjà pré-rempli s'il y en avait un.

États à prévoir : lien invalide (message précis : « Ce lien ne ressemble pas à une vidéo YouTube »),
vidéo sans commentaires, plateforme non supportée.

---

## B. LE PSYCHOLOGUE — fonctionnalités et parcours précis

### B1. Fonctionnalités (liste exhaustive à représenter)
1. **Sources** : lien YouTube · lien Instagram · lien TikTok · **commentaires collés** (texte libre) ·
   **fichier importé** (CSV, Excel .xlsx, JSON, TXT) · Google (bientôt). Limite : **500 commentaires**
   analysés par source (l'afficher : « 312 commentaires collectés »).
2. **Prévisualisation avant lancement** : miniature, titre, chaîne, nombre de commentaires, aperçu des
   ~100 premiers commentaires (liste défilante) pour que l'utilisateur **vérifie la matière avant de
   payer**.
3. **Analyse simple** (80 crédits) → rapport complet.
4. **Cross-analyse** : **2 à 5 vidéos YouTube** comparées → convergences, divergences, oppositions,
   personas croisés.
5. **Qualité de l'échantillon** : badge `Élevée / Moyenne / Faible` + explication en une ligne (« 41
   commentaires : lecture indicative »).
6. **Rapport en onglets** : Synthèse · Émotions & positions · Personas · Psychologie profonde · Signaux
   & citations · Recommandations.
7. **Personas** (2–4) : portrait, prénom, émotion dominante, frustration, peur, désir, **messages qui
   le toucheraient**, bouton « Copier ce persona » (texte prêt à coller dans un brief).
8. **Preuves** : chaque affirmation clé a un lien « Voir les commentaires qui le montrent » (ouvre une
   liste de citations réelles). **Aucune conclusion sans verbatim.**
9. **Exports** : copier la synthèse, PDF, copier un persona.
10. **Relais** : « Générer la stratégie » (→ Ariane, analyse déjà reliée) · « Créer du contenu »
    (→ Créateur) · « Comparer avec une autre vidéo » (→ Cross-analyse).
11. **Historique** : liste des analyses passées (titre, date, plateforme, nb de commentaires), rouvrir,
    supprimer. Reprise automatique du dernier résultat à la réouverture du workspace.

### B2. Parcours pas à pas (écran → action → résultat)
1. **Choix du mode** (2 chips) : *Analyser une audience* / *Cross-analyse*.
2. **Choix de la source** (pastilles) → champ adapté (lien, zone de collage, zone de dépôt de fichier).
3. **Collage → prévisualisation** (≤ 3 s) → l'utilisateur voit « C'est bien cette vidéo, 312
   commentaires ».
4. **Précision facultative** (une ligne, repliée par défaut) : *« Que cherchez-vous à comprendre ? »*
   (ex. « Pourquoi ils n'achètent pas »). Si renseignée, le rapport s'ouvre **sur cette question**
   (bandeau « Votre question : … » avec la réponse en tête). C'est le levier de personnalisation n°1.
5. **Lancement** : le coût est affiché sur le bouton (« Lancer l'analyse · 80 crédits »).
6. **Attente premium** (~4 min ; Cross ~10 min) : progression réelle, étape en cours, temps estimé,
   « Vous pouvez quitter cette page, l'analyse continue » + bandeau persistant dans le shell.
7. **Résultat** : hero du rapport = *la phrase qui résume l'audience* + émotion dominante + qualité
   d'échantillon, puis onglets. En bas : les 3 relais.
8. **Variantes** : erreur (« Aucun commentaire trouvé… » + proposer le collage manuel), crédits
   insuffisants (« Il vous faut 80 crédits — il vous en reste 40 » + CTA), source trop petite.

### B3. Personnalisation (ce que l'utilisateur peut régler)
Source · question à éclairer · (Cross) choix et **ordre** des vidéos, nom donné à chaque audience
(« Audience A / B » éditable) · persona favori épinglé · notes personnelles sur un rapport.

---

## C. ARIANE (LE STRATÈGE) — fonctionnalités et parcours précis

### C1. Fonctionnalités
1. **Entretien structuré** en 7 dimensions : Identité de l'entreprise · Vision · Modèle économique ·
   Ressources · Contraintes · Historique · Objectif actuel. Texte **ou voix**.
2. **Voix** : dictée micro (transcription en direct), **lecture vocale des réponses d'Ariane**, choix de
   la voix, pause / réécouter, repli écrit si micro indisponible.
3. **Observation stratégique** après chaque réponse (ce qu'Ariane retient / pourquoi la question).
4. **Progression réelle** : « Déjà compris » / « À éclaircir », dimension en cours, `n/7`. Possibilité
   de **cliquer une dimension pour y revenir** (Ariane reposera la question).
5. **Reprise de session** : on quitte, on revient, l'entretien reprend où il s'était arrêté.
6. **Liaison avec le Psychologue** : bandeau « Analyse d'audience détectée — elle sera prise en compte »
   (choix de l'analyse à relier si plusieurs).
7. **Génération de la stratégie** (50 crédits) quand le contexte est suffisant. Si profil incomplet :
   liste précise des champs manquants + « Compléter mon profil » / « Continuer l'entretien ».
8. **Rapport déroulant** 5 sections : Synthèse · Marketing · Branding · Plan d'action · Décision
   (offre recommandée, prix + échelle de positionnement, plan 90 jours en 3 phases, deux jauges
   score/relecture critique, risques, indicateurs de succès).
9. **Relecture critique indépendante** : second avis visible (verdict Solide / À ajuster / Fragile).
10. **Exports / relais** : télécharger, nouvelle analyse, « Passer au Créateur » (la stratégie devient
    le contexte des contenus), historique des stratégies (ouvrir, supprimer).

### C2. Parcours pas à pas
1. **Entrée** — trois cas, trois écrans d'accueil différents (le contenu s'adapte au contexte réel) :
   - *Analyse d'audience existante* : « Une analyse est disponible pour ce dossier » → boutons
     **Générer la stratégie** (si le profil business est complet) ou **Compléter par un entretien**.
   - *Stratégie déjà générée* : ouverture directe du rapport.
   - *Rien de relié* : accueil Ariane + entretien.
2. **Entretien** : une question à la fois, grande, lisible. Réponses suggérées sous la question
   (2 chips cliquables, toujours modifiables). Le panneau droit se remplit en direct (✓ Identité…).
3. **Moment de bascule** (« Prêt ») : filet + phrase « Votre situation est suffisamment claire » +
   **résumé en une carte** de ce qui a été compris (6 lignes courtes, éditables) → l'utilisateur
   **corrige avant de payer** → bouton **« Générer mon diagnostic stratégique · 50 crédits »**.
4. **Génération** (écran minimal animé, étapes Synthèse → Diagnostic → Priorités → Plan d'action).
5. **Rapport** : lecture continue + sommaire fixe. Chaque recommandation affiche **le signal qui la
   justifie** (« Pourquoi ? » dépliable) — personnalisation visible.
6. **Actions finales** : *Passer au Créateur* (principal) · *Télécharger* · *Régénérer avec une
   contrainte* (champ libre : « Budget max 500 €/mois », « 3 h par semaine »).

### C3. Personnalisation
Contrainte libre au moment de générer (budget, temps, canal imposé) · dimensions modifiables après
coup · voix et vitesse d'Ariane · choix de l'analyse Psychologue reliée · ajout de documents de
contexte (pièce jointe) à l'entretien.

---

## D. LE CRÉATEUR — fonctionnalités et parcours précis

### D1. Fonctionnalités
1. **Formats** : Script court · Script YouTube · TikTok / Reels · Post LinkedIn · Thread · Séquence
   email · Page de vente.
2. **Réglages (Atelier)** : Canal · Tonalité (Expert, Premium, Pédagogique, Storytelling, Direct,
   Émotionnel) · Objectif (Capter l'attention, Éduquer, Convertir, Installer l'autorité, Vendre,
   Préparer un lancement) · **Liberté créative 0–100** · Émotion visée (Confiance, Curiosité,
   Inspiration, Motivation, Urgence, Empathie, Autorité) · **Proposer une variante** (A/B).
3. **Contexte relié automatique** : audience (Psychologue) + stratégie (Ariane) — badges ✓/— ; il
   fonctionne aussi seul, en le disant.
4. **Génération** (20 crédits) avec statut vivant, puis **carte de création** (format, nb de mots,
   texte mis en forme).
5. **Actions sur le résultat** : Raccourcir · Variante A/B · Régénérer · Copier · Télécharger ·
   Sauvegarder.
6. **Affiner par instruction** (« Plus direct », « Ajoute une anecdote ») sans repartir de zéro ;
   historique des versions dans le fil.
7. **Pistes de modification** prêtes à cliquer : Raccourcir et clarifier · Renforcer le hook · Changer
   l'angle.
8. **Dictée vocale** de la demande (≤ 2 000 caractères, compteur).
9. **Bibliothèque de créations** : liste des contenus sauvegardés (format, date, extrait), rouvrir,
   dupliquer, supprimer.
10. **Plan de publication** (à concevoir, vue simple) : transformer une stratégie en suite de contenus
    (ex. « 8 contenus sur 30 jours ») générés un par un.

### D2. Parcours pas à pas
1. **Entrée** — deux portes :
   - *Depuis Ariane / Psychologue* : la demande est **pré-remplie** (« Écris un script qui traite
     l'objection principale : le prix »), le format et le ton déjà choisis d'après la stratégie
     (étiquette « Réglé d'après votre stratégie », modifiable).
   - *Seul* : carte « Points de départ » (Post LinkedIn · Vidéo courte · Séquence email).
2. **Choix du format** (pilules Post / Script / Thread + « Plus de formats »).
3. **Brief en une phrase** + (facultatif) pièce jointe : exemple de style, texte précédent
   (« écris comme ça »).
4. **Atelier** : régler ton / objectif / liberté créative si besoin ; sinon valeurs par défaut sûres.
5. **Génération** → carte de création.
6. **Boucle d'amélioration** : chip d'action ou instruction libre → nouvelle version en dessous (la
   précédente reste consultable).
7. **Sortie** : Copier · Télécharger · Sauvegarder ; ensuite « Créer le contenu suivant » (même
   réglages, nouvel angle).

### D3. Personnalisation (le cœur de l'agent)
- **Voix de la marque** : un profil réutilisable (ton + 3 mots-clés + 3 interdits + exemple de texte
  « qui me ressemble ») appliqué à toutes les créations.
- **Persona cible** : choisir *pour qui* on écrit parmi les personas du Psychologue (chips).
- **Angle** : choisir parmi les opportunités / objections d'Ariane (« Traiter l'objection prix »).
- **CTA** : une ligne libre imposée en fin de contenu.
- Tout choix apparaît dans une ligne **« Écrit pour : [persona] · Ton : Expert · Objectif : Vendre ·
  Angle : objection prix »** au-dessus du résultat — l'utilisateur voit **pourquoi** le texte est ainsi.

---

## E. Cohérence entre les trois parcours (à rendre visible)
- **Fil de contexte** (barre fine sous l'en-tête) : `Audience ✓ → Stratégie ✓ → Contenu 2` — cliquable.
- **Relais « sans ressaisie »** : jamais redemander une info déjà donnée ; afficher ce qui a été repris.
- **Crédits** : coût sur chaque bouton d'action, solde mis à jour en direct, avertissement doux avant
  un parcours qui consommera tout le solde.
- **Reprise partout** : rouvrir un workspace = revoir le dernier état, rien n'est relancé.
- **Zéro donnée inventée** : un bloc sans donnée disparaît ; aucun faux pourcentage, aucune phase
  « active » simulée.

## F. Livrables attendus de Lovable pour ce prompt
1. Page d'accueil publique complète (sections A) + mini-démo du Hero + parcours d'inscription.
2. Pour chaque agent : écrans d'entrée (selon le contexte), écran de saisie, attente, résultat,
   bibliothèque/historique, panneau de réglages — **tous les états**, mobile + sombre.
3. Les composants de personnalisation : champ « Que cherchez-vous à comprendre ? », carte résumé
   « Prêt » éditable, champ « contrainte libre », profil de voix de marque, chips persona/angle, ligne
   « Écrit pour… », fil de contexte.
4. Mocks fidèles (mêmes noms de champs que `PROMPT_LOVABLE_FRONTEND.md`) et sélecteur d'états de démo.
