# Brief Lovable : écran « Résultats du Psychologue » (mobile)

Ce document décrit **un écran mobile** (390 × 844 px) à recréer. Il contient deux parties : (A) ce que montrent les croquis dessinés à la main, (B) ce qu'il faut ajouter pour que l'utilisateur comprenne son audience en moins d'une minute.

## Le produit en deux phrases

Gabriel analyse les commentaires d'une vidéo (YouTube) pour révéler **qui est l'audience : ses émotions, ses peurs, ses aspirations, sa douleur, sa vision du monde**. Cet écran est ce que voit l'utilisateur quand l'analyse est terminée. Il doit **délivrer de la valeur tout de suite** : quelqu'un qui arrive veut comprendre son audience, pas lire des paragraphes.

## Direction visuelle (à respecter)

- Noir et blanc, épuré, beaucoup d'espace. **Un seul accent : vert menthe `#43D98A`.** Pas d'autre couleur.
- Fond de page gris neutre `#eeeeec`. Cartes **blanc pur**, très arrondies (16 à 24 px), sans bordure, ombre très douce.
- Encre `#131211`. Textes secondaires en gris (`#6f6b64`, `#8a857c`).
- Titres : Space Grotesk. Texte : Inter Tight. Gros chiffres très fins (poids 300).
- Petit picto dans un cadre en pointillés à gauche du titre de chaque carte.
- Tailles sobres : jamais « trop gros ». Zones tactiles de 44 px minimum.
- Un seul bouton plein noir par écran.

---

## A. Ce que montrent les croquis (description précise)

Deux dessins du même écran : le premier est la vue complète sur un téléphone, le second est un agrandissement de la partie haute avec le texte.

**De haut en bas :**

1. **Barre du haut (une seule ligne).**
   - À gauche : icône menu (trois traits, le dernier plus court).
   - Au centre : une **capsule** ovale contenant **trois visages ronds** côte à côte (les trois agents : Psychologue, Stratège, Créateur). Le visage actif est entouré d'un cercle noir.
   - À droite : un « + » (sur le croquis). Dans l'application, c'est une icône crédits ; garde un simple pictogramme sans cadre.

2. **Deux onglets sous la barre : « Synthèse » | « Personas ».** Un petit sélecteur segmenté (deux cases accolées). **Synthèse est actif.** Taper sur Personas bascule vers la vue des personas (voir C).

3. **Carte d'en-tête de l'analyse.** Un rectangle arrondi horizontal :
   - **À gauche, une vignette carrée** (hachurée sur le croquis = une image) : **la miniature de la vidéo analysée**.
   - **À droite, le titre de la vidéo**, sur deux ou trois lignes, par exemple : « L'intégrale : le grand débat avec G. Attal… » (tronqué avec « … »).

4. **Titre de section « Émotions dominantes »** (petit, à gauche, au-dessus de la carte).

5. **Grande carte « Émotions dominantes ».**
   - **À gauche : un grand cercle** (anneau) avec au centre **« 59 % »** en gros et dessous le mot **« Confusion »** (l'émotion dominante).
   - **À droite : une légende de quatre lignes**, chacune avec **un petit rond** (puce de couleur) puis le nom de l'émotion et, aligné à droite, son pourcentage.

6. **Deux cartes carrées côte à côte** sous la grande carte. Chacune contient **une liste de lignes courtes, chacune précédée d'une petite puce ronde** (3 lignes dans celle de gauche, 2 ou 3 dans celle de droite). Ce sont deux listes de points (voir B pour leur contenu).

Les cartes ont un contour légèrement irrégulier sur le croquis (c'est du dessin à la main) : l'intention est des **cartes blanches nettes, très arrondies**.

---

## B. Ce qu'il faut ajouter : répondre à « Qui sont-ils et que veulent-ils ? »

L'utilisateur arrive, il veut comprendre son audience **en une minute**. Il lui faut, dans cet ordre :

### Onglet « Synthèse » (ordre final)

1. **Carte d'en-tête** (comme au croquis) : miniature de la vidéo + titre. **Ajouter dessous**, en petit gris : plateforme · nombre de commentaires · « 40 analysés » · niveau de fiabilité (ex. « Modérément fiable »). *Pourquoi : la miniature permet à la personne de se projeter dans « son » analyse, et la fiabilité reste honnête.*

2. **Carte « En bref » (nouvelle, la plus importante).** 3 ou 4 phrases courtes, dans une carte au fond vert menthe très léger (effet « insight » lumineux) :
   - **Qui sont-ils** (« Des citoyens en quête de reconnaissance… »),
   - **Leur état d'esprit** dominant,
   - **L'insight principal** (« Ils veulent croire à une révolution douce, mais doutent… »).
   Texte lisible d'un coup d'œil, maximum 5 lignes.

3. **« Émotions dominantes »** (croquis) : anneau fait de **72 petits traits** colorés selon l'émotion (vert pour la dominante, noir et gris pour les autres), pourcentage dominant au centre, légende à droite. Petite note : « Chaque trait pèse environ 1,4 % des commentaires analysés. »

4. **Ligne de deux cartes : « Tonalité » et « Audience ».**
   - **Tonalité** : barre segmentée positif (vert) / neutre (gris clair) / négatif (noir) avec les pourcentages.
   - **Audience** : barre hommes / femmes + **âge moyen**. *Mention honnête en petit : « estimation à partir des personas ».*

5. **Carte « Qualité de l'audience » (nouvelle).** Titre + question « Les gens apportent-ils de la matière, ou seulement des réactions courtes ? ». Barres en **24 segments verts** : *longueur moyenne des avis par camp* (favorables, neutres, nuancés, opposés, en mots), puis *Hors sujet* (barre noire, en %), puis une phrase de lecture sur fond vert menthe léger (ex. « Des commentaires courts : surtout des réactions rapides. Les opposés écrivent les avis les plus longs. »). Données : `dashboard.argument_density`, `dashboard.lexique.moy_mots`, `fiabilite.pct_hors_sujet`. Ne pas afficher la « diversité des idées » si elle vaut exactement 0,5 (valeur par défaut quand le modèle n'a pas tourné). **Aucun score global inventé.**

6. **Ligne de deux cartes : « Ce qu'ils craignent » et « Ce qu'ils veulent »** (les deux cartes du croquis), 3 à 4 lignes chacune, avec puces.

7. **Carte « Leur douleur » (nouvelle).** Liste de 3 à 5 frustrations et ressentiments (ex. « Sentiment d'être ignorés », « Discours creux des autres partis »).

8. **Carte « Leur vision du monde et leurs besoins » (nouvelle).** Deux blocs courts : *Vision du monde* (1 phrase) et *Besoin profond* (1 phrase).

9. **« Les 10 commentaires les plus likés »** : liste numérotée de 1 à 10, **tous visibles** (pas cachés derrière un lien). Chaque ligne : rang, texte (3 lignes max), auteur, nombre de « j'aime ».

10. **Indicateurs** (alignement, authenticité, engagement) : en bas de la synthèse, en petites cartes avec jauge verte. *C'est du vocabulaire d'analyste : secondaire pour un nouvel utilisateur.*

11. **Barre fixe en bas :** bouton secondaire **« Détail »** (ouvre la lecture longue complète, textes et sections) et bouton noir plein **« Passer au Stratège »**.

### C. Onglet « Personas » : un cadre en trois niveaux

**Principe (identique sur mobile et sur ordinateur) :** une carte courte, une fiche moyenne, un détail complet. Ce qui est en haut répond à « qui est-ce ? », le milieu à « comment lui parler ? », le bas à « pourquoi pense-t-il ainsi ? ».

L'onglet reprend l'en-tête (barre du haut, onglets, carte vidéo compacte). Les personas sont des cartes à faire glisser horizontalement (points de pagination), ou empilées. **L'écran s'adapte à 1, 2, 3 personas ou plus.**

**Niveau 1 : la carte (visible sans rien ouvrir).** Cinq informations seulement :
1. **Qui :** photo ronde (contour vert menthe), nom du groupe (ex. « Les Gardiens de l'Espoir Radical »), âge, métier en quelques mots (coupé à la première proposition, pas de longue liste).
2. **Poids :** pastille « 45 % de l'audience ».
3. **Émotion dominante :** un seul mot (ex. « Frustration »), pastille grise.
4. **Peur principale :** une ligne, libellé « Peur ».
5. **Désir principal :** une ligne, libellé « Désir ».
Puis le lien « Voir la fiche ». En petit et discret : le **niveau de confiance** du persona (ex. « Fiabilité du profil : élevée »).

**Niveau 2 : la fiche (feuille qui monte du bas, coins supérieurs arrondis, poignée).** Ordre exact :
1. **Vision du monde** (une phrase).
2. **Peurs** (3), **Désirs** (3), **Frustrations** (3), en listes courtes.
3. **Objection principale** : ce qui le bloque.
4. **Ce qui le ferait acheter** / **Ce qui le ferait fuir.**
5. **La preuve qu'il attend** (ex. des témoignages concrets).
6. **Le message à lui dire** : une phrase prête à utiliser, dans un bloc mis en valeur (fond vert menthe léger).
7. **Sa façon de parler** : une citation typique entre guillemets.
8. Bouton « Voir tout le détail » vers le niveau 3.

**Niveau 3 : le détail (sections repliables).** Archétype, tension existentielle, mission cachée, biais cognitifs, état d'esprit (cognitif, émotionnel), rapport à l'argent, à l'autorité, déclencheurs émotionnels, messages impactants, habitudes digitales, monologue intérieur, ombre, potentiel non exprimé, signaux mesurés (mots-clés).

**Sur ordinateur :** les trois niveaux côte à côte : liste des personas à gauche (niveau 1), fiche au centre (niveau 2), détail dans un volet à droite (niveau 3). Mêmes cartes, même ordre, mêmes libellés.

**Règles d'affichage des personas :**
- **Raccourcir à l'affichage, jamais dans les données.** Les textes contiennent parfois des astérisques de mise en forme et de longues phrases entre parenthèses : retirer les astérisques, couper à une ligne sur la carte avec « … », garder le texte complet dans la fiche.
- **Honnêteté du poids.** Si le persona n'est pas rattaché à un groupe mesuré de commentaires (`cluster_grounded: false`), ne pas afficher « de l'audience » de façon affirmative : écrire « poids estimé » en petit.
- **La fiabilité du profil** vient du champ `confiance` (0 à 1) : afficher une étiquette simple (faible, moyenne, élevée), pas le nombre brut.

### Règles de contenu importantes

- **Aucun chiffre inventé** : tout vient de l'analyse. Si c'est une estimation, une note discrète le dit.
- **Phrases courtes**, mots simples, pas de jargon.
- **La miniature de la vidéo apparaît en haut de chaque écran de résultat** (synthèse et personas) : c'est le fil rouge qui rattache les chiffres à la vidéo analysée.

## Données disponibles (pour que le mapping soit réaliste)

| Élément | Source dans l'analyse |
|---|---|
| Miniature | `https://i.ytimg.com/vi/{video_id}/hqdefault.jpg` (le `video_id` est dans les commentaires) |
| Titre de la vidéo | `video_context` |
| En bref | `brief.qui`, `brief.insight`, `brief.action` |
| Émotions | `dashboard.emotion_distribution` |
| Tonalité | `dashboard.sentiment_distribution` (positive / neutral / negative) |
| Hommes / femmes / âge | texte `genre` et `age` de chaque persona (estimation) |
| Peurs | `psychologie.peurs_implicites` |
| Aspirations | `aspirations.ambitions`, `psychologie.desirs_caches` |
| Douleur | `psychologie.frustrations` |
| Besoins | `emotions.besoins_sous_jacents`, `psychologie.besoins_identitaires` |
| Vision du monde | `culturel.visions_du_monde`, `psychologie.systeme_de_valeurs` |
| 10 commentaires | `top_comments` (texte, auteur, likes) |
| Personas, niveau 1 | `nom`, `age`, `métier`, `poids`, `emotion_dominante_mesurée`, `peurs[0]`, `desirs[0]`, `confiance`, `cluster_grounded` |
| Personas, niveau 2 | `vision_monde`, `peurs`, `desirs`, `frustrations`, `objection_principale`, `ce_qui_le_ferait_acheter`, `ce_qui_le_ferait_fuir`, `preuve_attendue`, `message_a_lui_dire`, `langage_typique` |
| Personas, niveau 3 | `archetype_jungien`, `tension_existentielle`, `mission_cachee`, `biais_cognitifs`, `état_esprit`, `rapport_argent`, `rapport_autorité`, `déclencheurs_emotionnels`, `messages_impactants`, `habitudes_digitales`, `histoire_interieure`, `ombre_jungienne`, `potentiel_non_exprimé`, `signaux_mesurés` |
