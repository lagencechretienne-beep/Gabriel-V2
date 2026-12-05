export const STRATEGY_COST = 50;

export const strategyDimensions = [
  "Identité de l’entreprise",
  "Vision",
  "Modèle économique",
  "Ressources",
  "Contraintes",
  "Historique",
  "Objectif actuel",
] as const;

// Scénario de démonstration : il remplace temporairement les réponses du serveur.
export const interviewScript = [
  {
    dimension: strategyDimensions[0],
    question: "Quelle vision porte ce projet, et quel changement voulez-vous rendre possible ?",
    observation: "Votre offre est posée. La vision permettra maintenant de choisir ce qu’il faut prioriser.",
  },
  {
    dimension: strategyDimensions[1],
    question: "Comment votre activité génère-t-elle des revenus aujourd’hui ?",
    observation: "La vision est explicite. Il faut maintenant vérifier qu’elle repose sur un modèle économique tenable.",
  },
  {
    dimension: strategyDimensions[2],
    question: "Quelles ressources pouvez-vous réellement mobiliser cette semaine : temps, équipe et budget ?",
    observation: "Le modèle est identifié. Les ressources vont déterminer une ambition réaliste.",
  },
  {
    dimension: strategyDimensions[3],
    question: "Quelle contrainte ne faut-il surtout pas ignorer dans cette décision ?",
    observation: "Vos moyens sont cadrés. Je vérifie maintenant les limites à respecter.",
  },
  {
    dimension: strategyDimensions[4],
    question: "Qu’avez-vous déjà essayé, et quel résultat avez-vous observé ?",
    observation: "La contrainte est nommée. L’historique évitera de recommander une action déjà invalidée.",
  },
  {
    dimension: strategyDimensions[5],
    question: "Quel résultat concret voulez-vous obtenir dans les 90 prochains jours ?",
    observation: "Les essais passés sont pris en compte. Il reste à fixer une priorité mesurable.",
  },
  {
    dimension: strategyDimensions[6],
    question: "Votre situation est suffisamment claire pour établir un premier diagnostic.",
    observation: "Les sept dimensions sont documentées dans ce scénario d’exemple.",
  },
] as const;

export const strategyExample = {
  confidence: 72,
  strategistScore: 74,
  criticalScore: 61,
  verdict: "À ajuster",
  decision: "Lancer un atelier en ligne de 90 minutes pour apprendre à décoder les promesses politiques sans jargon.",
  thisWeek: "Obtenir 20 préinscriptions avec une page simple, trois exemples concrets et une date d’atelier.",
  objective: "Valider qu’une audience en recherche de clarté est prête à payer pour une méthode d’analyse concrète et accessible.",
  centralDecision: "Tester une offre courte et utile avant d’investir dans une série de contenus ou une plateforme plus large.",
  price: "29 €",
  priceRange: "19 € — 39 €",
  offer: {
    target: "Citoyens curieux qui suivent les débats mais se sentent dépassés par les discours et les promesses.",
    problem: "Une information abondante qui ne se transforme pas en grille de décision.",
    promise: "Repartir avec une méthode en cinq questions pour examiner n’importe quelle promesse.",
    result: "Une grille personnelle complétée sur un débat réel et un plan d’action citoyen réaliste.",
    format: "Atelier visio de 90 minutes, limité à 30 participants, avec support réutilisable.",
    salesMessage: "Ne subissez plus le débat : apprenez à le lire, à vérifier les promesses et à formuler votre propre position.",
    justification: "Un prix accessible pour un premier test, suffisamment élevé pour mesurer une intention réelle.",
  },
  value: [
    ["Pourquoi cette valeur compte", "L’audience ne demande pas seulement davantage d’information : elle veut retrouver de l’autonomie de jugement."],
    ["Ce qu’elle achète vraiment", "Un sentiment de clarté, une méthode et la possibilité de participer sans se sentir incompetent."],
    ["Écart à combler", "Passer d’une émotion confuse à une première décision vérifiable et utile."],
    ["Message central", "Comprendre, vérifier, décider : une méthode simple pour reprendre place dans le débat."],
    ["Angle positionnel", "Un atelier pratique et non partisan, centré sur des cas plutôt que sur des opinions."],
  ],
  psychology: [
    ["Problème principal", "La confusion empêche de passer de l’intérêt à l’action."],
    ["Désir principal", "Retrouver de l’espoir par des résultats concrets."],
    ["Peur principale", "Être manipulé ou déçu par une nouvelle promesse."],
    ["Frustration clé", "Le sentiment d’être ignoré et peu considéré."],
    ["Objection principale", "« Est-ce vraiment utile et applicable à ma situation ? »"],
    ["Valeurs recherchées", "Justice, reconnaissance, transparence et action collective."],
  ],
  monetization: [
    ["Dans 24 h", "Publier la page de préinscription et contacter dix personnes pour vérifier que la promesse est comprise."],
    ["Dans 7 jours", "Atteindre 20 préinscriptions, fixer la date et préparer le cas pratique."],
    ["Offre à tester", "Atelier à 29 €, remboursé si la méthode ne paraît pas actionnable."],
    ["Appel à l’action", "« Réservez votre place et apportez une promesse à examiner. »"],
    ["Mesure clé", "Taux de préinscription parmi les visiteurs qualifiés de la page."],
  ],
  opportunities: [
    {
      title: "Transformer un débat en cas pratique",
      decision: "Utiliser un extrait court et neutre comme support d’apprentissage.",
      action: "Préparer trois promesses à comparer avec la grille en cinq questions.",
      measure: "Au moins 70 % des participants terminent la grille pendant l’atelier.",
      signal: "La confusion domine, mais l’espoir et l’admiration montrent une disponibilité pour apprendre.",
      reading: "Le contenu doit réduire la complexité sans imposer une conclusion.",
    },
    {
      title: "Créer une preuve avant une grande offre",
      decision: "Reporter tout abonnement et valider d’abord l’atelier unique.",
      action: "Recueillir cinq retours filmés ou écrits après la première session.",
      measure: "Cinq témoignages précis et trois demandes pour une session suivante.",
      signal: "La peur de la trahison rend les preuves plus importantes que les promesses.",
      reading: "Une petite réussite documentée est plus crédible qu’un programme ambitieux.",
    },
  ],
  branding: {
    platform: "YouTube",
    format: "Une vidéo de 8 minutes, chapitrée en cinq questions.",
    angle: "Décoder une promesse sans dire à l’audience quoi penser.",
    firstContent: "« Comment vérifier une promesse politique en cinq questions ».",
    priority: "Publier la vidéo et inviter à l’atelier dans les trois premières minutes et en conclusion.",
    frequency: "Une vidéo utile par semaine, puis un court extrait pédagogique.",
    tone: "Calme, précise, accessible et non partisane.",
    avoid: ["Discours militant", "Jargon technique", "Promesses de transformation instantanée", "Attaques personnelles"],
  },
  priorities: [
    ["Valider la promesse auprès de dix personnes", "Confusion dominante", "Clarté immédiate", "24 heures"],
    ["Ouvrir les préinscriptions", "Besoin de résultats concrets", "Intention mesurable", "48 heures"],
    ["Produire la grille et le cas pratique", "Peur des discours abstraits", "Utilité démontrable", "5 jours"],
    ["Publier la première vidéo", "Audience déjà présente sur YouTube", "Acquisition organique", "7 jours"],
  ],
  ninetyDays: [
    { phase: "Jours 1 — 15", title: "Prouver l’utilité", actions: ["Tenir le premier atelier", "Mesurer la compréhension avant et après", "Documenter cinq retours précis"] },
    { phase: "Jours 16 — 45", title: "Répéter ce qui fonctionne", actions: ["Organiser deux sessions", "Ajuster la grille avec les objections", "Publier trois cas pratiques"] },
    { phase: "Jours 46 — 90", title: "Décider de la suite", actions: ["Comparer les canaux d’acquisition", "Tester une seconde date à 39 €", "Choisir entre ateliers réguliers ou arrêt"] },
  ],
  criticalReview: [
    ["Point faible principal", "L’intérêt pour un débat ne prouve pas une intention de payer pour un atelier."],
    ["Ce qu’un contrarien ferait", "Commencer par vingt entretiens gratuits et supprimer toute production avant d’avoir cinq paiements."],
    ["Risque non couvert", "Le positionnement non partisan peut être contesté selon les extraits choisis."],
    ["Ajustement recommandé", "Faire relire le cas pratique par deux personnes aux sensibilités différentes et publier la méthode de sélection."],
  ],
  risks: [
    ["Peu de préinscriptions", "Réécrire la promesse avec les mots des entretiens avant d’augmenter la diffusion."],
    ["Atelier trop abstrait", "Consacrer au moins la moitié du temps à un cas guidé et à un exercice individuel."],
    ["Perception de partialité", "Utiliser plusieurs débats et expliciter les critères de choix des extraits."],
  ],
  successIndicators: ["20 préinscriptions", "5 premiers paiements", "70 % d’exercices terminés", "3 demandes de session suivante"],
  questions: ["Le prix de 29 € reste-t-il acceptable après le premier atelier ?", "Le format de 90 minutes est-il compatible avec les disponibilités réelles ?", "Quelle sensibilité politique doit être représentée dans les prochains cas ?"],
} as const;

export function buildStrategyReport() {
  return `# Votre stratégie — Exemple\n\n${strategyExample.decision}\n\n## Cette semaine\n${strategyExample.thisWeek}\n\n## Décision centrale\n${strategyExample.centralDecision}\n\n## Offre recommandée\n- Cible : ${strategyExample.offer.target}\n- Promesse : ${strategyExample.offer.promise}\n- Format : ${strategyExample.offer.format}\n- Prix : ${strategyExample.price}\n\n## Plan d’action sur 90 jours\n${strategyExample.ninetyDays.map((phase) => `### ${phase.phase} — ${phase.title}\n${phase.actions.map((action) => `- ${action}`).join("\n")}`).join("\n\n")}\n\n## Relecture critique indépendante\nVerdict : ${strategyExample.verdict}\nScore du Stratège : ${strategyExample.strategistScore} %\nRelecture critique : ${strategyExample.criticalScore} %\n\nContenu d’exemple — aucune stratégie réelle n’a été générée.\n`;
}
