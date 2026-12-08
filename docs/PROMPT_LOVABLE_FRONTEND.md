# Prompt Lovable — Front-end complet de Gabriel (Psychologue · Stratège · Créateur)

> À coller dans Lovable. Il décrit le produit, le fonctionnement réel de chaque agent
> (tel qu'il est codé aujourd'hui côté backend) et le design attendu. Lovable ne fait
> **que le front** : composants visuels qui reçoivent des données en props. L'intégration
> technique (appels API, état, polling) est faite ensuite à la main sur le vrai backend.

---

## 0. Règles de livraison (à respecter strictement)

1. **Composants purement visuels.** Aucun `fetch`, aucun appel réseau, aucun Supabase, aucune
   auth dans le code livré. Chaque écran = un composant qui reçoit `props` (données + callbacks)
   et rend du JSX. Les données de démo vivent dans un fichier `mocks.ts` séparé, avec **exactement
   les formes de données listées ci-dessous** (mêmes noms de champs).
2. **Un état = un rendu.** Pour chaque écran, livrer tous les états : `vide`, `chargement`,
   `en cours`, `résultat`, `erreur`. Un sélecteur d'état de démo en bas de page (dev seulement)
   est bienvenu pour les prévisualiser.
3. **Stack** : React + TypeScript + Tailwind. Pas de librairie de composants lourde ; icônes
   `lucide-react` ; animations en CSS / `framer-motion` uniquement si léger.
4. **Pas de texte inventé côté produit.** Les titres et libellés ci-dessous sont les vrais. Si une
   donnée n'existe pas (champ absent), la carte qui en dépend **disparaît** — jamais de placeholder
   « N/A » ni de chiffre inventé.
5. **Français partout**, tutoiement interdit, ton sobre et précis (pas de jargon technique visible :
   jamais « job », « payload », « pipeline », « LLM », « token »).
6. **Accessibilité** : contrastes AA, focus visible, `prefers-reduced-motion` respecté (toute
   animation doit pouvoir être coupée), cibles tactiles ≥ 40 px, responsive mobile → desktop.
7. **Dark mode** : prévoir dès le début (tokens CSS), le produit a un interrupteur clair/sombre.

---

## 1. Le produit en une phrase

**Gabriel** est une plateforme d'intelligence de décision pour créateurs et entrepreneurs. Elle
transforme une **audience réelle** (ses commentaires) en **décision business**, puis en
**contenus prêts à publier**. Trois spécialistes se passent le relais :

```
Psychologue  →  Stratège (Ariane)  →  Créateur
comprendre      décider                produire
```

Principe de produit à faire sentir dans le design : **chaque étape nourrit la suivante**. L'utilisateur
voit toujours d'où vient une donnée (« Source : analyse de l'audience du 12 oct. ») et ce qui manque
encore. Gabriel **ne prétend jamais savoir** ce qui n'a pas été fourni.

---

## 2. Identité visuelle (partir de l'existant)

Le front actuel (shell « gabriel-v2 ») utilise déjà ces tokens — les **conserver** et les raffiner,
ne pas partir d'une palette neuve :

| Rôle | Valeur actuelle |
|---|---|
| Fond / canvas | `#f5f5f7` (clair) · surface blanche `#ffffff` · `soft` `#fbfbfc` |
| Encre / texte | `#1d1d1f` · corps `#515154` · atténué `#86868b` · filet `#e5e5e7` |
| Champagne (accent des **décisions**, rare) | `#b89563` / `#b08a52` · soft `#f5f1ea` · deep `#765c42` |
| Ardoise (**Ariane / Stratège**) | `#66727d` |
| Sauge (**Psychologue**, validations) | `#718078` |
| Terracotta (**Créateur**) | `#b66f57` |
| Succès / danger | `#16a34a` / `#dc2626` |
| Titres | **Space Grotesk** · Texte **Inter Tight** · Données/étiquettes **JetBrains Mono** |

Intention : **ivoire/blanc, encre froide, aucune couleur décorative**. Chaque agent a *un* accent
discret (sauge / ardoise / terracotta) utilisé seulement pour un point, un trait ou un état actif.
Le champagne est réservé aux moments de décision (CTA principal d'un résultat, priorité n°1).

Style : minimal, beaucoup d'air, bordures 1 px très légères, rayons 12–24 px, ombres quasi
inexistantes (une seule ombre douce pour les éléments flottants), typographie qui fait le travail.
Étiquettes en `JetBrains Mono` majuscules espacées (ex. `ARIANE · ÉCOUTE`, `DÉJÀ COMPRIS`).

### Animations (petites, jamais décoratives)
- Apparition des blocs : fondu + translation 4–8 px, 300–450 ms, `cubic-bezier(.2,.8,.2,1)`,
  **échelonnée** (60–80 ms entre éléments).
- Jauges / barres : remplissage animé 0 → valeur, 0,8–1,1 s, une seule fois à l'apparition.
- Hover cartes : légère élévation 1–2 px + bordure un ton plus foncée.
- Chargement : une ligne qui se dessine + libellé d'étape qui change (jamais un spinner seul).
- Onde vocale : barres fines qui oscillent pendant l'écoute / la lecture.
- Curseur clignotant `_` sur les libellés qui « travaillent ».
- Tout est coupé par `prefers-reduced-motion`.

---

## 3. Le shell commun (cadre de toute l'application)

### But
Un espace de travail unique où l'utilisateur garde **un dossier (workspace)** par sujet et passe
d'un agent à l'autre sans perdre le contexte.

### Structure (desktop, 3 colonnes)
1. **Rail gauche** (54 px, icônes) + **volet de navigation** repliable (≈220 px) :
   Accueil · Analyses · Cross Analyses · Stratégies · Espaces de travail · Bibliothèque · Agents.
   En bas : bascule clair/sombre, guide de prise en main, compte. Sur mobile : tiroir.
2. **Colonne centrale** :
   - En-tête : titre du workspace (menu déroulant pour changer / créer), fil d'Ariane
     « Workspace › Psychologue », boutons : mode sombre, tarifs, panneau de contexte, **crédits**
     (pastille `✦ 140 crédits`), avatar (menu compte : solde, « Mettre à niveau »).
   - **Onglets** : `Conversation · Psychologue · Ariane (Stratège) · Créateur · Activité · Mémoire`.
     Les trois onglets d'agents portent un **petit portrait rond** + le nom.
   - Contenu de l'onglet actif.
3. **Panneau de contexte droit** (≈320 px, repliable) — dépend de l'agent actif (voir sections
   suivantes).

### Écran « Hall » (Conversation, état d'accueil)
- Grand titre centré : « Que puis-je faire pour vous ? » + sous-titre « Décrivez votre besoin. Gabriel
  clarifie la demande et mobilise les bons experts au bon moment. »
- **Composeur** large et arrondi : zone de texte, `+` (ajouter du contexte), pièce jointe, lien,
  micro (dictée), bouton envoi rond.
- **Trois raccourcis** (chips avec icône) : *Analyser une audience* · *Clarifier une offre* ·
  *Préparer une stratégie*.
- Après le premier message : fil de conversation (messages Gabriel / Vous), puis une **carte
  « Gabriel a défini la prochaine étape »** (ex. « Analyse d'audience — Comprendre les émotions,
  motivations et freins… ») avec les infos requises, et le panneau droit « Mission Gabriel »
  (équipe mobilisée, livrables prévus).

### Données du shell (props)
```ts
type Workspace = {
  folder_id: string; title: string; objective?: string;
  analysis_id?: string;        // une analyse Psychologue existe
  cross_analysis_id?: string;
  strategy_id?: string;        // une stratégie existe
  creator_output_id?: string;  // un contenu Créateur existe
  source_type?: string; source_summary?: string;
};
type User = { name: string; email: string; credits: number };
```
États d'avancement affichés dans le panneau « Contexte business » : Psychologue ✓/—,
Stratège ✓/— (grisé tant qu'il n'y a pas d'analyse), Créateur ✓/— (grisé tant qu'il n'y a pas de
stratégie).

---

## 4. LE PSYCHOLOGUE — « Comprendre mon audience »

### But
Lire **ce que ressent, veut, craint et refuse** une audience, à partir de ses **commentaires**
(YouTube, Instagram, TikTok, texte collé, fichier importé). Résultat : une compréhension humaine et
actionnable, pas des statistiques brutes.

### Utilisation (parcours réel)
1. L'utilisateur choisit une **source** : YouTube, Instagram, TikTok (lien), « Autre source »
   (coller des commentaires / importer un fichier). Google est annoncé mais **désactivé** (afficher
   « Bientôt », jamais un faux bouton actif).
2. Il colle un lien → une **prévisualisation** apparaît (miniature, titre, chaîne, nombre de
   commentaires collectés) pour confirmer la source avant de lancer.
3. Il lance l'analyse (coûte des crédits — afficher le coût avant clic).
4. **Chargement long** : une analyse prend ~4 minutes, une Cross Analyse ~10 minutes. Il doit y
   avoir une vraie **attente premium** : barre de progression, libellé d'étape, durée estimée,
   possibilité de quitter la page sans perdre l'analyse (« Votre analyse continue, vous pouvez
   revenir »).
5. Résultat en **onglets**, avec actions de sortie : copier, exporter PDF, **« Passer au Stratège »**,
   **« Passer au Créateur »**.

### Deux modes (sélecteur en chips en haut, façon « composer »)
- **Analyser une audience** : une source → un rapport.
- **Cross-analyse** : **2 à 5 vidéos** comparées → ce qui est commun, ce qui diverge, ce qui s'oppose.

### Écran de saisie — design
- Titre + une phrase de promesse. Composeur central avec : changement de source (pastilles
  `YouTube · Instagram · TikTok · Fichier · Google (bientôt)`), champ lien, bouton d'action.
- En Cross-analyse : une liste de 2–5 lignes « source » avec prévisualisation chacune, bouton
  « Ajouter une vidéo », compteur « 2/5 ».
- Historique en dessous : « Analyses récentes » (cartes : titre, date, plateforme, nb de
  commentaires).

### Écran de résultat — onglets et contenu réel
Hero de résultat : titre de la source, plateforme, nb de commentaires analysés, **niveau de qualité
de l'échantillon** (badge `Élevée / Moyenne / Faible`) et la **synthèse en une phrase**.

Contenus (chaque bloc **disparaît s'il est vide**) :
- **KPI** (grandes cartes chiffrées, 4–6) : Engagement, Authenticité, Polarisation, Opportunité,
  Alignement, Persistance (score 0–100 + description courte).
- **Émotions** : répartition en **donut** + barres (`joie`, `colère`, `confusion`…), **émotion
  dominante** mise en avant.
- **Positions** : accord / désaccord / neutre (barres), répartition hommes/femmes (barre scindée).
- **Personas** (2–4) : carte avec portrait (photo ou avatar à initiales), nom, émotion dominante,
  ce qu'il ressent / veut / craint, **message qui le toucherait**. Bouton « Copier ce persona ».
- **Grille psychologique** (10 cases) : ce qu'ils ressentent · veulent · refusent · ce qui les bloque ·
  les rassure · les divise · les unit · ce qu'ils valorisent · preuve attendue · opportunité qui émerge.
- **Transformation** en 3 temps lisibles de gauche à droite : **État actuel → Le pont → État désiré**
  (situation, frustration principale, croyance bloquante · besoin, obstacle, déclencheur, message de
  passage · transformation visée, identité aspirée, indicateur de succès).
- **Livrables IA** : lecture du sujet · ce qui rassemble · ce qui divise · **tension centrale** ·
  synthèse psychologique.
- **Signaux** : colonnes « favorables / opposés », citations réelles entre guillemets, champs lexicaux.
- **Recommandations** : insight stratégique clé, vérité de l'audience, promesse authentique,
  actions prioritaires, risques.
- **Prochaines étapes** (3 boutons en bas) : *Générer la stratégie* (principal, champagne) ·
  *Créer du contenu* · *Exporter*.

### Écran Cross-analyse (résultat)
Conclusion générale (grande phrase) → **vidéos comparées** (cartes côte à côte, 2–5) →
**convergences** (ce qui est commun), **divergences** (propre à chaque audience, badge « Propre à X »),
**oppositions** (« Opposé », « Intensité différente ») avec une **barre de comparaison** par dimension
(émotions, aspirations, peurs, frustrations, motivations, croyances, objections, thèmes) →
**personas croisés** → détails techniques repliés. Chaque affirmation porte un badge de confiance
(`solide / modérée / exploratoire / insuffisante`) et un lien « Voir les preuves » (commentaires cités).

### Panneau de contexte droit (Psychologue)
Pas de panneau permanent : le Psychologue garde toute la largeur pour l'analyse.

### Props principales
```ts
type PsychoResultProps = {
  data: {
    brief: { insight?: string; resume?: string };
    dashboard: { emotion_dominante?: string; stance?: string; opportunity_score?: number };
    kpis: Record<string, { valeur: number; description?: string }>;
    emotions: { repartition: { emotion: string; pct: number }[] };
    psychologie: { frustrations: string[]; peurs_implicites: string[]; croyances_limitantes: string[] };
    aspirations: Record<string, string>;
    marketing: { objections_visibles: string[]; objections_invisibles: string[] };
    personas: { nom: string; genre?: string; emotion?: string; frustration_principale?: string;
                peur_principale?: string; desir_principal?: string; messages_impactants?: string[] }[];
    livrables_ia: { lecture_sujet?: string; ce_qui_rassemble?: string; ce_qui_divise?: string;
                    tension_centrale?: string; synthese_psychologique?: string };
    // + grille_psychologique, transformation (etat_actuel/le_pont/etat_desire), recommandations
  };
  onReset: () => void; onGoToStratege: () => void; onGoToCreateur: () => void;
};
type PsychoLoadingProps = { progress: number /*0-100*/; step: string; isCross: boolean; elapsedMs: number };
```

---

## 5. ARIANE (LE STRATÈGE) — « Décider quoi faire »

### But
Transformer la compréhension de l'audience + le contexte business de l'utilisateur en **une
décision marketing immédiate** : offre, prix, canal, plan d'action 90 jours, risques. Ariane est une
**stratège de conseil** : elle **interroge d'abord**, puis livre un diagnostic argumenté et
contredit lui-même (relecture critique).

### Principe clé
Ariane **ne devine rien**. Un entretien structuré (7 dimensions : Identité, Vision, Modèle
économique, Ressources, Contraintes, Historique, Objectif actuel) construit le contexte. Le serveur
dit ce qui est *compris* / *à éclaircir* ; le front **affiche, ne recalcule jamais**.

### Parcours (5 écrans, à concevoir comme un film continu)
**1. Accueil** — Hero très clair : « Bonjour, je suis Ariane, votre stratège. » + une phrase
(« Ensemble, transformons vos ambitions et vos enjeux en une stratégie claire, solide et prête à
être déployée. »). Deux actions : bouton noir pilule **« Commencer l'entretien à la voix »** et lien
**« Continuer par écrit → »**. Léger fondu d'apparition.

**2. Entretien** (voix ou texte) — Fil sobre : questions d'Ariane en grand texte lisible, réponses de
l'utilisateur en petit texte gris aligné à droite. Sous une question, une **« Observation
stratégique »** (petit encadré : ce qu'Ariane retient). États vocaux à représenter dans une
**carte flottante** : `Autorisation` · `Écoute` (onde animée + minuteur + transcription en direct,
boutons *Terminer / Annuler*) · `Transcription` · `Analyse` · `Ariane vous répond` (onde minimale +
*Pause / Réécouter*) · `Micro indisponible` (message + *Réessayer / Continuer par écrit*).
Réponses suggérées (chips) optionnelles. Mode vocal activable (interrupteur « Mode vocal » +
choix de voix).

**3. Prêt** — Quand le serveur indique que le contexte est suffisant : filet, phrase « Votre
situation est suffisamment claire. Ariane peut maintenant produire votre diagnostic. » et un lien
champagne **« Générer mon diagnostic stratégique → »** (afficher le coût en crédits).

**4. Génération** — Écran presque vide : une fine ligne qui se dessine avec 3 points, « Ariane
structure votre stratégie », libellé d'étape qui défile (`Synthèse → Diagnostic → Priorités → Plan
d'action`) avec curseur `_`. Prévoir : crédits insuffisants, profil business incomplet (liste des
champs manquants + bouton « Compléter mon profil »), erreur + « Réessayer ».

**5. Rapport** — **Document éditorial déroulant**, pas un tableau de bord à onglets :
- barre de progression de lecture (1–2 px, ardoise) tout en haut ;
- **sommaire fixe à gauche** numéroté (`01 Synthèse` … `05 Décision`), la section visible est soulignée ;
- en-tête : « ARIANE · RESTITUTION », titre, actions *Télécharger* et *Nouvelle analyse* ;
- sections numérotées avec grands titres et filets fins ;
- bas de page : bouton **« Passer au Créateur → »**.

### Contenu réel du rapport (5 sections ; un bloc vide disparaît)
- **01 Synthèse** : décision prioritaire (grande phrase) + « Cette semaine » ; indicateurs
  (alignement audience %, prix recommandé, impact attendu) ; psychologie d'audience utilisée
  (problème, désir, peur, frustration, objection, valeurs, déclencheurs de décision).
- **02 Marketing** : valeur à créer ; **offre recommandée** (nom, cible précise, promesse,
  livrables, prix, canaux, objections à traiter) ; **logique de prix** (fourchette, valeur perçue,
  budget cible) avec une **échelle de positionnement** Entrée / Milieu / Premium / Ultra-premium
  (n'afficher la position que si elle est connue) ; plan de monétisation immédiate (24 h, 7 jours,
  offre à tester, CTA, métrique clé) ; opportunités de marché (signal → lecture → recommandation →
  action → mesure).
- **03 Branding** : plateforme n°1, format, angle, premier contenu à créer ; stratégie de contenu
  (format prioritaire, fréquence, tonalité, sujets à éviter).
- **04 Plan d'action** : priorités classées par impact (action, signal source, impact, délai) ;
  **plan 90 jours en 3 phases** (objectifs, tâches, livrables, KPIs, décisions clés) affichées en
  3 colonnes ou en frise — **toutes les phases visibles à la suite, aucune « active » simulée**.
- **05 Décision** : **deux jauges côte à côte** — « Score d'Ariane » (champagne) et « Relecture
  critique indépendante » (rouge) — l'écart entre les deux est l'information ; encadré « Regard
  critique · 2ᵉ avis » (verdict *Solide / À ajuster / Fragile*, point faible, ce qu'un contrarien
  ferait, risque non couvert, ajustement recommandé) ; risques + mitigation ; indicateurs de
  succès ; points à clarifier.

### Panneau de contexte droit (Ariane) — « Lecture stratégique »
Portrait + « Ariane · Décision et positionnement » · état (`Entretien non commencé / en cours /
Votre situation est suffisamment claire`) · fine barre de progression `n/7 clarifiés` · onglets
**Progression** (liste *Déjà compris* ✓ et *À éclaircir* avec pastille, la dimension en cours
mise en avant) et **Historique** (transcription de l'échange). Phrase fixe : « Ariane utilise
uniquement les informations réellement reliées à ce workspace. »

### Props principales
```ts
type InterviewProps = {
  messages: { role: 'user' | 'assistant'; content: string; observation?: string }[];
  contextProgress: { understood: string[]; remaining: string[] }; // libellés fournis par le serveur
  currentDimension?: string; interviewReady: boolean;
  voice: { state: 'idle'|'permission'|'listening'|'transcribing'|'analyzing'|'speaking'|'error';
           seconds: number; transcript: string; speechPaused: boolean };
  sending: boolean;
  onSend: (text: string) => void; onMicToggle: () => void; onGenerate: () => void; /* + pause/replay/cancel */
};
type StrategyReportProps = { strategy: Strategy; onGoToCreateur: () => void; onRestart: () => void; onDownload: () => void };
// Strategy = { executive_decision:{one_sentence_decision,what_to_do_this_week,confidence_score(0-1),expected_business_impact},
//   audience_psychology_used, value_to_create, offre_recommandee, pricing_logic, immediate_monetization_plan,
//   opportunites_marche[], social_media_decision, strategie_contenu, recommandations_prioritaires[],
//   plan_90_jours:{phase_1,phase_2,phase_3}, critique_strategique:{verdict,confidence_score_independant,...},
//   risques[], indicateurs_succes[], questions_a_clarifier[] }
```

---

## 6. LE CRÉATEUR — « Produire le contenu »

### But
Écrire des **contenus prêts à publier** (scripts, posts, threads, emails, pages de vente) qui
reprennent la **voix de l'utilisateur**, l'**audience** (Psychologue) et la **stratégie** (Ariane).
Le Créateur peut aussi fonctionner seul, sans contexte, mais il le signale (« Aucune analyse reliée »).

### Utilisation (parcours réel)
1. Écran **conversationnel** : zone de résultat au centre, **composeur en bas**.
2. Avant toute création : carte **« Points de départ »** (masquable) avec 3 prompts-raccourcis —
   *Post LinkedIn · Vidéo courte · Séquence email*.
3. Au-dessus du champ : **sélecteur de format** en pilules `Post · Script · Thread` + bouton
   **« Atelier »** qui ouvre le panneau de réglages.
4. L'utilisateur décrit ce qu'il veut (≤ 2000 caractères, compteur visible, dictée micro).
5. **Génération** : statut vivant (« Le Créateur relie votre demande au contexte du workspace… ») —
   quelques dizaines de secondes à quelques minutes. Pas de spinner nu.
6. **Résultat** : une grande **carte de création** : étiquette du format, nombre de mots,
   « Prêt à relire et affiner », texte mis en forme (titres, listes, citations, gras/italique),
   et une **barre d'actions** : *Raccourcir · Variante A/B · Régénérer · Copier · Télécharger ·
   Sauvegarder* (chaque action a son état : « Copié », « Sauvegarde… », « Sauvegardé »).
   Note : « Le format, la tonalité et le contexte relié ont été pris en compte. »
7. **Affiner sans repartir de zéro** : le composeur passe en mode « Décrivez la modification à
   appliquer… » ; la nouvelle version remplace la précédente dans le fil.
8. Bouton **« Nouvelle création »** pour repartir à vide.

### Panneau « Atelier » (droite)
- **Paramètres de création** : Format (Script court, Script YouTube, TikTok/Reels, Post LinkedIn,
  Thread, Séquence email, Page de vente) · Canal (Automatique, TikTok, YouTube, Instagram, LinkedIn,
  Email, Site web, Publicité) · Tonalité (Expert, Premium, Pédagogique, Storytelling, Direct,
  Émotionnel) · Objectif (Selon la demande, Capter l'attention, Éduquer, Convertir, Installer
  l'autorité, Vendre, Préparer un lancement) · **curseur « Liberté créative » 0–100** ·
  *Options avancées* : Émotion visée (Confiance, Curiosité, Inspiration, Motivation, Urgence,
  Empathie, Autorité) et interrupteur « Proposer une variante ».
- **Contexte relié** : deux lignes ✓/— : *Audience (Analyse disponible)* et *Stratégie (Stratégie
  disponible)*.
- **Pistes de modification** (visibles quand un résultat existe) : *Raccourcir et clarifier ·
  Renforcer le hook · Changer l'angle* (elles pré-remplissent le champ, n'envoient rien).

### Props principales
```ts
type CreatorProps = {
  messages: ({ kind:'intro'|'request'|'status'|'result'|'error'; content?: string; result?: { full_text: string; writing_brief?: object }; label?: string })[];
  settings: { contentType: string; channel: string; tone: string; emotion: string; creativity: number; objective: string; generateVariant: boolean };
  input: string; isGenerating: boolean; hasResult: boolean; saving: boolean; saved: boolean; copied: boolean;
  onSettingsChange: (patch) => void; onSubmit: () => void; onRefine: (instruction: string) => void;
  onRegenerate: () => void; onCopy: () => void; onDownload: () => void; onSave: () => void; onNewCreation: () => void;
};
```

---

## 7. Écrans transverses à livrer aussi
- **Tarifs** : 3 offres (Early Access 29 € mise en avant · Standard 49 € · PME 99 €), badge, CTA,
  liste d'avantages courte.
- **Activité** : chronologie du workspace (sources reliées, analyse, stratégie, contenus).
- **Mémoire** : ce que Gabriel retient du workspace (contexte business) — liste lisible et éditable.
- **Guide de prise en main** : 5 étapes en modale (bienvenue → agents → contexte → crédits → fin).
- **États système** : crédits insuffisants (« Il vous faut 5 crédits — il vous en reste 2 » + CTA),
  session expirée, hors-ligne, erreur serveur (message clair, action « Réessayer », jamais de
  jargon).

---

## 8. Cohérence produit — comment le front est relié au back (à respecter dans le design)
- **Tâches longues** (analyse, stratégie, création) = l'utilisateur lance, voit une progression
  réelle, peut quitter et revenir. Prévoir un **bandeau « analyse en cours »** persistant quand
  il change d'onglet.
- **Crédits** : le coût est annoncé avant l'action ; le solde se met à jour en direct dans l'en-tête.
- **Relais entre agents** : les boutons de fin de résultat (*Passer au Stratège*, *Passer au
  Créateur*) emportent le contexte ; un indicateur discret montre « Contexte relié : audience ✓,
  stratégie ✓ ».
- **Honnêteté des données** : aucune barre de progression simulée, aucune « phase active » inventée,
  aucun score affiché sans valeur réelle. Si l'information n'existe pas, le composant disparaît.
- **Reprise** : rouvrir un workspace ré-affiche le dernier résultat (analyse, stratégie, création)
  sans relancer quoi que ce soit.

---

## 9. Ce que j'attends de toi (Lovable)
1. Un **design system** (tokens, typographie, boutons, cartes, pastilles, jauges, onde vocale,
   onglets, tableaux, carte de résultat, modales) dérivé de la section 2.
2. Le **shell** (section 3) puis, dans l'ordre : **Ariane (5 écrans)**, **Psychologue**, **Créateur**,
   écrans transverses.
3. Pour chaque écran : tous les états (vide / chargement / résultat / erreur), version mobile, mode
   sombre, `mocks.ts` fidèle aux formes ci-dessus.
4. Un design **simple, fluide, épuré** : peu de couleurs, de l'espace, de la hiérarchie
   typographique, de petites animations d'entrée, des cartes propres. Une hero section très claire
   par agent (titre fort, une phrase, une action principale). Rien de décoratif qui ne serve pas
   la lecture.
