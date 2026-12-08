# Prompt Lovable : design complet du Stratège, étape par étape

À donner tel quel à Lovable, avec `docs/brief-lovable-synthese-mobile.md` (même direction visuelle) et `docs/analyse-exemple.json`.

**Ce que tu dois faire :** designer **tout le parcours du Stratège**, sur **mobile d'abord** (390 × 844 px), puis sur **ordinateur**. Le Créateur n'est pas à redessiner. Ce document explique **chaque étape** : à quoi elle sert, pourquoi elle existe, ce que fait chaque bouton, et ce que l'utilisateur doit ressentir. Tout ce qui est décrit comme « existant » correspond au vrai produit ; ce qui est marqué **[Proposition]** est une amélioration que tu peux dessiner mais qui n'existe pas encore.

---

## 0. Comprendre le Stratège

**Qui est-il ?** Le deuxième des trois agents de Gabriel. Le **Psychologue** a compris l'audience (émotions, peurs, désirs, personas). **Le Stratège** transforme cette compréhension en **décisions** : quoi vendre, à quel prix, sur quelle plateforme, quoi faire cette semaine. **Le Créateur** écrit ensuite les contenus.

**Pourquoi il existe ?** Savoir ce que ressent son audience ne suffit pas : le client veut savoir **quoi faire**. Mais une bonne décision dépend aussi de la situation réelle de l'entreprise (son offre, son budget, ses contraintes). Le Stratège a donc deux sources : **l'analyse d'audience** (du Psychologue) et **un entretien** où il apprend à connaître l'entreprise.

**Sa posture.** Un conseiller exigeant et honnête. Il pose **une question à la fois**, refuse les réponses vagues, **ne prétend jamais savoir ce qui n'a pas été dit**, et fait relire sa décision par une seconde voix indépendante. Le design doit exprimer : **sérieux, calme, clarté, transparence**. Pas de gadget.

**Photo :** portrait d'une femme brune à lunettes (déjà dans le projet). Dans la capsule des trois visages, c'est le deuxième.

**Coût :** une stratégie consomme **50 crédits**. Le client doit le savoir **avant** de lancer (voir étape 4).

## Direction visuelle (à respecter exactement)

- Noir et blanc, épuré, beaucoup d'espace. **Un seul accent : vert menthe `#43D98A`.** Aucune autre couleur.
- Fond de page gris neutre `#eeeeec`, cartes **blanc pur** très arrondies (16 à 24 px), sans bordure, ombre très douce. Les écrans d'accueil et de conversation sont sur fond blanc.
- Encre `#131211`, textes secondaires gris `#6f6b64` / `#8a857c`. Titres Space Grotesk, texte Inter Tight. Gros chiffres très fins (poids 300).
- **Titres en deux tons** : première ligne grise `#a29d94`, seconde en encre, plus appuyée.
- Petit picto dans un cadre en pointillés à gauche des titres de carte. Un seul bouton plein noir par écran. Zones tactiles de 44 px minimum. Tailles sobres, jamais « trop gros ».
- **En-tête mobile commun à tous les agents :** menu (trois traits, le dernier plus court) à gauche, **capsule de trois visages** au centre (le visage actif entouré d'un cercle noir ; un appui ouvre la liste des trois agents), icône crédits à droite. Aucune barre d'onglets en bas.
- **Barres en 24 segments verts** pour tout pourcentage important (même composant que la synthèse du Psychologue).
- **Listes d'étapes** pendant les attentes : rond coché (noir), titre, phrase, pastilles cochées. Jamais un simple spinner.
- Pas d'animation de relais entre agents (essayée puis retirée).

---

## 1. Les portes d'entrée : comment on arrive au Stratège

**But :** que l'utilisateur ne se retrouve jamais devant un écran qui ne sait pas quoi faire de lui. Selon l'état du dossier, le Stratège choisit l'écran d'accueil.

| Situation | Ce qui se passe | Écran |
|---|---|---|
| Une **stratégie existe déjà** pour ce dossier | Elle s'ouvre directement | Résultat (étape 6) |
| Une **analyse existe**, pas de stratégie | Le Stratège propose de générer à partir de l'analyse | Étape 2 |
| **Aucune analyse** | Le Stratège démarre par l'entretien | Étape 4 |
| Arrivée **depuis le Psychologue** (bouton « Passer au Stratège ») | Un résumé de l'analyse est transmis ; une bannière le confirme | Étape 4 avec bannière |

**Pendant le chargement initial** (quelques instants) : écran calme avec le texte « Chargement… ». **[Proposition]** un squelette de carte plutôt qu'un texte seul.

**Bannière « Analyse Psychologue détectée »** : phrase « Analyse Psychologue détectée — elle sera prise en compte dans la stratégie. » Elle s'affiche en haut de l'entretien quand l'utilisateur vient du Psychologue (le transfert n'est valable que 10 minutes). **But :** rassurer, montrer que l'agent a bien reçu le travail du précédent, que rien n'est à ressaisir. Design : bandeau fin, petite coche verte, pas de bouton.

---

## 2. Écran « Une analyse est disponible » (le choix de départ)

**Quand :** le dossier contient une analyse d'audience mais pas encore de stratégie.

**But de l'écran :** laisser le choix entre **deux chemins** sans les opposer :
- **Rapide :** générer tout de suite à partir de l'analyse et du profil business déjà rempli.
- **Approfondi :** répondre à un entretien pour que la stratégie soit plus précise.

**Contenu :**
- Petit libellé gris : « Le Stratège ».
- Titre (deux tons) : « Une analyse est disponible / pour ce dossier ».
- Phrase : « Gabriel peut générer une stratégie à partir de l'analyse d'audience déjà réalisée et de votre profil business. »
- **Carte de contexte [Proposition] :** miniature de la vidéo analysée + titre + « 150 commentaires lus » pour que l'utilisateur voie sur quoi la stratégie va s'appuyer.

**Boutons :**
- **« Générer la stratégie »** (bouton noir plein, principal). *Fonction :* lance la génération directement à partir de l'analyse et du profil business enregistré. *Objectif :* le chemin le plus court vers une décision. Si le profil est incomplet, mène à l'étape 3.
- **« Ou décrivez-moi votre activité maintenant → »** (lien discret). *Fonction :* ouvre l'entretien (étape 4). *Objectif :* pour quelqu'un qui n'a pas rempli son profil ou veut une stratégie plus fine.
- **[Proposition]** afficher « 50 crédits » en petit sous le bouton noir.

---

## 3. Écran « Profil business incomplet »

**Quand :** le serveur refuse de générer parce que des informations obligatoires manquent.

**But :** dire **exactement** ce qui manque, sans blâmer, et offrir deux sorties.

**Contenu :**
- Libellé « Le Stratège ». Titre : « Votre profil business est incomplet ».
- Phrase : « Gabriel a besoin de ces informations pour générer une stratégie fiable : »
- **Liste de pastilles**, une par information manquante (les libellés viennent du serveur, par exemple « Ce que vous proposez », « À qui vous vous adressez »).

**Boutons :**
- **« Compléter mon profil business »** (lien/bouton principal). *Fonction :* ouvre les paramètres, section profil business. *Objectif :* remplir une fois pour toutes ces informations qui servent à tous les agents.
- **« Ou décrivez-moi votre activité maintenant »** (secondaire). *Fonction :* ouvre l'entretien. *Objectif :* éviter un formulaire ; l'entretien recueille les mêmes informations en conversation.

---

## 4. L'entretien stratégique (le cœur du parcours)

### 4.1 À quoi sert l'entretien
**But :** apprendre à connaître l'entreprise **comme le ferait un consultant**, pour que la décision soit adaptée à sa réalité (budget, équipe, contraintes) et pas générique.

**Pourquoi une conversation plutôt qu'un formulaire ?** Les gens répondent plus naturellement à une question à la fois, et une seule réponse libre peut remplir plusieurs champs (« je travaille seul, j'ai 1 000 € »). Le Stratège extrait les informations lui-même.

### 4.2 Comment il fonctionne
- Le Stratège pose **une question à la fois**.
- Il suit **7 dimensions** : **Identité de l'entreprise**, **Vision**, **Modèle économique**, **Ressources**, **Contraintes**, **Historique**, **Objectif actuel**.
- Il pose au maximum **3 questions sur une même dimension** avant de passer à la suivante.
- Il **refuse les réponses trop vagues** et le dit (« rejected_vague ») : il redemande une précision au lieu d'accepter du flou.
- Quand il a **assez d'informations**, il le dit et propose de générer.
- Chaque réponse du Stratège peut contenir une **observation stratégique** : une phrase de constat qu'il a vraiment produite, affichée sous sa réponse. **Elle n'est jamais inventée côté interface.**

### 4.3 L'écran, de haut en bas (mobile)

1. **En-tête commun** (menu, capsule, crédits).
2. **Bannière** « Analyse Psychologue détectée… » si l'utilisateur vient du Psychologue.
3. **Carte « Ce que j'ai compris »** (repliable, en haut). *C'est la transparence du Stratège.* Deux listes :
   - **« Déjà compris »** : une puce verte cochée par dimension comprise (ex. « Identité de l'entreprise », « Vision »).
   - **« À éclaircir »** : une puce vide par dimension restante.
   *But :* l'utilisateur voit où en est l'entretien et ce qu'il reste à dire. Sur ordinateur, c'est le volet de droite. *Les listes viennent telles quelles du serveur : l'interface ne déduit jamais un fait.* **[Proposition]** une jauge fine « 3 / 7 » en haut de la carte.
4. **Le fil de conversation.** Messages du Stratège (petit visage rond à gauche, bulle blanche) et de l'utilisateur (bulle noire à droite). Le **premier message du Stratège est mis en valeur** (plus grand, « hero ») : c'est l'invitation, qui doit donner envie de répondre. L'observation stratégique s'affiche sous la réponse, en petit, avec un picto.
5. **État « réflexion » :** pendant que l'utilisateur attend, une bulle « Le Stratège structure votre réponse… » avec trois points animés.
6. **Le bloc « prêt » :** quand l'entretien est terminé, un bloc apparaît dans le fil : « Votre situation est suffisamment claire. Le Stratège peut maintenant produire votre diagnostic. » avec le bouton noir **« Générer mon diagnostic stratégique → »**.
7. **La zone de saisie** en bas (voir 4.4).

### 4.4 La saisie et la voix

**Pourquoi la voix ?** Beaucoup d'entrepreneurs expliquent leur activité plus facilement à l'oral qu'à l'écrit, surtout sur téléphone. La voix est un élément fort du Stratège.

**Au début (aucune réponse encore donnée), le bouton d'invitation :**
- **« Commencer l'entretien à la voix »** (grand bouton). *Fonction :* active le micro et transcrit au fil de l'eau. *Objectif :* faire démarrer vite, sans taper. N'apparaît que si le navigateur permet le micro.

**La zone de saisie (en bas, comme sur l'accueil du Psychologue) :**
- **Bouton micro** (rond, à gauche). *Fonction :* démarre ou arrête la dictée. Pendant l'écoute, il devient un petit carré noir avec un halo vert (pas de rouge dans la charte). *Objectif :* répondre à la voix.
- **Champ de texte** : « Écrivez votre réponse… » (« Micro actif… » pendant l'écoute). S'agrandit sur plusieurs lignes.
- **Bouton « Envoyer »** (rond noir avec flèche sur mobile). Désactivé tant que le champ est vide. *Fonction :* envoie la réponse. *Objectif :* faire avancer la conversation.
- **Sur ordinateur seulement :** la phrase d'aide « Entrée pour envoyer · Maj + Entrée pour un saut de ligne » sous le champ. **Sur mobile, ne pas l'afficher.**
- **Au-dessus de la saisie :** une petite pilule **« Mode vocal »** (interrupteur). *Fonction :* quand elle est activée, **Gabriel lit ses réponses à voix haute.** *Objectif :* écouter plutôt que lire. Quand elle est activée, un petit sélecteur **« Voix de Gabriel »** (« Voix par défaut » + choix) apparaît à côté. Design : pilule grise, point vert quand actif.

### 4.5 Les états de la voix (trois cartes, à designer)

1. **Écoute** (l'utilisateur parle). Carte blanche arrondie : libellé « Le Stratège · Écoute », **minuteur** (00:12), **onde sonore animée**, texte transcrit en direct (« Parlez, je transcris au fil de l'eau… » avant le premier mot, curseur clignotant). Deux boutons : **« Terminer »** (noir, plein : valide et laisse le texte dans le champ) et **« Annuler »** (secondaire : efface). *Objectif :* l'utilisateur voit que le micro l'entend.
2. **Micro indisponible.** Carte « Le Stratège · Micro indisponible » avec la cause (permission refusée, pas de micro). Boutons **« Réessayer le micro »** et **« Continuer par écrit »** (noir). *Objectif :* ne jamais bloquer l'utilisateur ; il peut toujours écrire.
3. **Le Stratège répond à voix haute** (mode vocal actif). Lecteur en **verre** : bouton rond **Pause / Reprendre**, titre « Le Stratège vous répond », onde sonore, bouton **« Réécouter »** (flèche circulaire). Le débit de la voix s'adapte au ton de la réponse (plus lent quand il contredit ou recommande). *Objectif :* une expérience de conversation, pas de lecture de texte.

### 4.6 Le bouton « Générer mon diagnostic stratégique → »
*Fonction :* lance la génération (étape 5) à partir de tout ce qui a été compris. Si une analyse du Psychologue est liée, elle est utilisée avec le contexte de l'entretien ; sinon, la stratégie se base sur l'entretien seul. *Objectif :* c'est **le moment de bascule** de tout le parcours. **[Proposition]** afficher le coût (« 50 crédits ») et le solde juste au-dessus, avec la phrase « Cela prend environ 1 à 2 minutes. »

---

## 5. La génération (l'attente)

**But :** pendant que le Stratège travaille, **rassurer** et **montrer qu'il travaille vraiment**. L'attente dure typiquement de 25 secondes à 2 minutes, parfois plus.

**Comment ça fonctionne :** la génération se lance en arrière-plan ; l'écran vérifie son avancement toutes les 3 secondes (jusqu'à environ 8 minutes). La progression affichée est une **estimation** basée sur le temps, pas une mesure exacte.

**Contenu actuel :** une fine ligne qui se remplit, le titre « Le Stratège structure votre stratégie », et une étape qui change : **Synthèse → Diagnostic → Priorités → Plan d'action**.

**À designer (même style que l'écran d'analyse du Psychologue) :**
- Titre en deux tons : « Construction de / votre stratégie… ».
- **Liste verticale de 4 étapes** : « Synthèse », « Diagnostic », « Priorités », « Plan d'action ». L'étape en cours a un rond qui tourne ; les terminées ont un rond noir coché et une phrase (ex. « Lecture de l'audience et de votre contexte »). *Les pastilles sous une étape n'apparaissent que pour ce qui est réellement produit.*
- **Rappel honnête, en petit :** « Vous pouvez quitter cet écran : la stratégie reste disponible dans votre dossier. » **[Proposition, à vérifier avec l'équipe]**

**Les trois issues possibles :**
1. **Succès** → écran Résultat.
2. **Crédits insuffisants** → message : « Il vous faut 50 crédits pour une stratégie — il vous en reste X. » avec un bouton **« Voir les tarifs »**. *Objectif :* transformer un blocage en prochaine étape claire.
3. **Informations manquantes** → retour à l'écran de l'étape 3.
4. **Erreur ou délai dépassé** → écran « Un problème est survenu » (étape 7).

---

## 6. Le résultat : « Votre stratégie »

**But :** donner **une décision claire en 10 secondes**, puis permettre de creuser. C'est l'écran qui doit « délivrer de la valeur tout de suite ».

**En-tête :** libellé « Le Stratège · Restitution », titre « Votre stratégie », phrase « Diagnostic établi à partir de l'entretien stratégique conduit par le Stratège. » **[Proposition]** ajouter la carte de contexte avec la miniature de la vidéo analysée (« D'après l'analyse : … »).

**Deux actions en en-tête :**
- **« Télécharger »** : télécharge le rapport. *Objectif :* garder ou partager la stratégie.
- **« Nouvelle analyse »** : relance un nouvel entretien (vide la conversation et revient à l'étape 4). **Attention :** le libellé est trompeur (c'est un nouvel **entretien**, pas une nouvelle analyse d'audience). **[Proposition]** le renommer « Nouvel entretien » et demander une confirmation.

**La structure : 5 sections, numérotées** (la numérotation est justifiée : c'est une vraie séquence de lecture) :

### 01 · Synthèse (la plus importante, tout en haut)
**Question à laquelle elle répond :** « Qu'est-ce que je dois faire ? »
- **Décision prioritaire :** une phrase claire dans une **grande carte à fond vert menthe très léger** (effet « insight »). Sous-ligne **« Cette semaine »** : l'action immédiate.
- **Niveau de confiance :** grand chiffre fin (ex. 90 %) et **barre en 24 segments verts**.
- **Valeur à créer :** pourquoi cette valeur compte, ce que l'audience achète vraiment, l'écart à combler, message central, angle positionnel.
- **Offre recommandée :** cible précise, problème traité, promesse, résultat attendu, format, message de vente, **prix recommandé** (chiffre mis en avant), justification du prix.
- **Indicateurs :** alignement avec l'audience, prix recommandé, impact attendu (trois petits chiffres).
- **Décision centrale** et **Objectif reformulé** (le Stratège reformule ce que le client veut vraiment).
- **« Psychologie audience · signaux actifs » :** problème principal, désir principal, peur principale, frustration clé, objection principale, valeurs recherchées. *But :* montrer que la stratégie s'appuie sur le travail du Psychologue (le lien entre les agents).

### 02 · Marketing
**Question :** « Comment vendre, à quel prix, et par où commencer ? »
- **Logique de prix :** fourchette, **valeur perçue**, **douleur du marché**, **budget cible** (trois petites jauges), justification.
- **Plan de monétisation immédiate :** **24 h**, **7 jours**, offre à tester, appel à l'action, métrique clé à surveiller. *Format idéal :* une frise courte (aujourd'hui → 7 jours).
- **Opportunités de marché détectées :** pour chacune : décision recommandée, action concrète, mesure de succès, signal détecté, lecture stratégique.

### 03 · Branding
**Question :** « Où et comment m'exprimer ? »
- **Décision réseau social :** la plateforme recommandée (en grand), le format, l'angle, **le premier contenu à créer**, la priorité de la semaine. *Fait le lien direct avec le Créateur.*
- **Stratégie de contenu :** format prioritaire, fréquence, tonalité, **sujets à éviter** (pastilles).

### 04 · Plan d'action
**Question :** « Dans quel ordre ? »
- **Priorités classées par impact :** pour chacune : le signal d'origine, l'impact attendu, le délai.
- **Plan d'action sur 90 jours :** phases successives, chacune avec son titre et ses actions. *Format idéal :* une chronologie verticale.

### 05 · Décision (la partie « honnêteté »)
**Question :** « Puis-je me fier à cette stratégie ? »
- **« Deux lectures de la même décision » :** le **Score du Stratège** et la **Relecture critique indépendante** (deux pourcentages). *Pourquoi :* un second avis indépendant relit la décision. **L'écart entre les deux compte plus que le premier chiffre seul.** Phrase de lecture sous les deux chiffres.
- **Étiquette de verdict :** **Solide**, **À ajuster** ou **Fragile** (en noir et gris, jamais en rouge).
- **Regard critique · 2ᵉ avis indépendant :** point faible principal, ce qu'un contrarien ferait, risque non couvert, **ajustement recommandé**.
- **Risques à surveiller :** chaque risque avec sa **mitigation**.
- **Indicateurs de succès :** pastilles.
- **Points à clarifier :** les questions que la stratégie n'a pas pu trancher.

### Navigation dans le résultat
- **Mobile :** les 5 sections sont des **cartes repliables**, la Synthèse ouverte par défaut. Un **sélecteur horizontal** (01 à 05) reste collé en haut pendant le défilement, avec la section active soulignée. **[Proposition]** une version courte « En bref » (décision + confiance + cette semaine) en haut, puis « Détail » pour déplier le reste.
- **Ordinateur :** un **sommaire fixe à gauche** (01 Synthèse, 02 Marketing, 03 Branding, 04 Plan d'action, 05 Décision) avec la section active surlignée pendant le défilement, et une **fine barre de progression de lecture** tout en haut.

### Le bouton final : « Le Créateur → »
*Fonction :* ouvre le Créateur avec **la stratégie déjà transmise** (dossier et stratégie reliés). *Objectif :* **le Stratège ne s'arrête pas à un rapport**, il débouche sur la production de contenus. C'est le geste final de l'écran : bouton noir plein, fixe en bas sur mobile. Libellé conseillé : **« Passer au Créateur »**. N'apparaît que si la stratégie est bien enregistrée.

---

## 7. L'écran d'erreur

**Quand :** la génération échoue, est interrompue ou dépasse le délai.
**But :** dire simplement ce qui s'est passé et permettre de recommencer sans rien perdre.
- Titre : « Un problème est survenu ». La cause en une phrase (ex. « La génération prend plus de temps que prévu. »).
- **« Réessayer »** (noir). *Fonction :* relance **exactement le même déclencheur** que la dernière fois (génération depuis l'analyse ou depuis l'entretien). *Objectif :* aucun effort pour l'utilisateur.
- **[Proposition]** une phrase rassurante : « Vos réponses à l'entretien sont conservées. »

---

## 8. Le volet de contexte (ordinateur) : « Clarté du contexte stratégique »

Sur ordinateur, un **volet à droite** accompagne l'entretien. Deux onglets :
- **Progression :** les listes **« Déjà compris »** (puces cochées) et **« À éclaircir »**. Avant que l'entretien n'ait démarré : « Rien pour le moment. »
- **Historique :** les échanges déjà faits.
*But :* l'utilisateur sait toujours **ce que le Stratège sait de lui**. C'est ce qui rend l'agent crédible. Sur mobile, ce volet devient la carte repliable « Ce que j'ai compris » (étape 4.3).

---

## 9. Récapitulatif des boutons (pour ne rien oublier)

| Écran | Bouton | Ce qu'il fait | Pourquoi |
|---|---|---|---|
| Analyse disponible | Générer la stratégie | Génère depuis l'analyse + profil | Chemin le plus court |
| Analyse disponible | Ou décrivez-moi votre activité… | Ouvre l'entretien | Stratégie plus fine |
| Profil incomplet | Compléter mon profil business | Ouvre les paramètres | Renseigner une fois pour tous les agents |
| Profil incomplet | Ou décrivez-moi votre activité… | Ouvre l'entretien | Éviter un formulaire |
| Entretien | Commencer l'entretien à la voix | Active la dictée | Démarrer sans taper |
| Entretien | Micro | Démarre/arrête la dictée | Répondre à la voix |
| Entretien | Envoyer | Envoie la réponse | Faire avancer |
| Entretien | Mode vocal | Gabriel lit ses réponses | Écouter plutôt que lire |
| Entretien | Voix de Gabriel | Choisit la voix | Personnaliser |
| Voix (écoute) | Terminer / Annuler | Valide / efface la dictée | Contrôle |
| Voix (erreur) | Réessayer le micro / Continuer par écrit | Relance / bascule en texte | Ne jamais bloquer |
| Voix (lecture) | Pause-Reprendre / Réécouter | Contrôle la lecture | Écouter à son rythme |
| Entretien prêt | Générer mon diagnostic stratégique → | Lance la génération | Moment de bascule |
| Résultat | Télécharger | Télécharge le rapport | Conserver / partager |
| Résultat | Nouvelle analyse (à renommer) | Relance un entretien | Repartir de zéro |
| Résultat | Le Créateur → | Ouvre le Créateur avec la stratégie | Passer à la production |
| Erreur | Réessayer | Relance la même génération | Zéro effort |

---

## 10. Règles à ne jamais enfreindre

- **Un seul vert**, noir et gris sinon. Pas de rouge, pas de bleu, pas de violet. Le verdict « Fragile » se dit par un libellé et une forme, pas par une couleur.
- **Aucune donnée inventée.** Les contenus d'exemple sont marqués « Exemple ». L'interface **n'invente jamais** un fait business, ne recalcule pas la complétude de l'entretien, ne fabrique pas de contenu stratégique. Tout vient du serveur.
- **Transparence d'abord :** toujours montrer ce que le Stratège a compris et ce qu'il lui reste à apprendre.
- **L'attente est visible** : étapes réelles, jamais un écran vide ni un simple spinner.
- **Une question à la fois**, un seul bouton principal par écran.
- Phrases courtes, français simple, pas de jargon (« diagnostic », « décision », « priorités », oui ; « executive_decision », « brain_profile », non).
- Accessibilité : contrastes, cibles de 44 px, `prefers-reduced-motion` respecté.
- **Le Créateur n'est pas à redessiner.**

## Ce que tu dois me livrer

1. **Mobile :** les écrans des étapes 2, 3, 4 (avec les trois états de la voix et le bloc « prêt »), 5 (génération), 6 (résultat, sections repliables), 7 (erreur).
2. **Ordinateur :** l'entretien avec le volet de droite, et le résultat avec sommaire fixe.
3. **Composants réutilisables :** carte « Décision » (fond vert léger), barre de confiance à segments, carte « Ce que j'ai compris », bulle de conversation avec observation, trois cartes de voix, liste d'étapes de génération, sélecteur 01–05, bouton « Passer au Créateur ».
4. Une courte note par écran : **« ce que cet écran fait gagner à l'utilisateur »**, pour vérifier que chaque élément a une raison d'être.
