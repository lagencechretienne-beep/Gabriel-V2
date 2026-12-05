// Données de l’interface : résultats fournis pour le Psychologue, valeurs de démonstration ailleurs.
export const profiles = [
  {
    id: "nalay",
    name: "Nalay",
    initials: "NA",
    role: "Stratégie éditoriale",
    image: "",
  },
  {
    id: "camille",
    name: "Camille",
    initials: "CA",
    role: "Analyse d’audience",
    image: "",
  },
  {
    id: "hugo",
    name: "Hugo",
    initials: "HU",
    role: "Recherche & insights",
    image: "",
  },
];

/* Les trois agents de Gabriel : leurs vrais portraits, servis par Flask (static/images). */
export const AGENT_PORTRAITS = {
  psychologue: "/static/images/psychologue-agent.jpeg",
  stratege: "/static/images/personas/p2.jpeg",
  createur: "/static/images/createur-agent.jpeg",
} as const;

export const agents = [
  { id: "psychologue", name: "Psychologue", initials: "PS", role: "Comprendre l’audience", image: AGENT_PORTRAITS.psychologue },
  { id: "stratege", name: "Stratège", initials: "ST", role: "Choisir la décision", image: AGENT_PORTRAITS.stratege },
  { id: "createur", name: "Créateur", initials: "CR", role: "Créer les contenus", image: AGENT_PORTRAITS.createur },
];

// Résultats fournis pour la vidéo omQ6RQwV_vo, en attendant le branchement direct à l’API.
export const analysis: { title: string; tickWeight: number; thumbnail: string | null } = {
  title: "L'INTÉGRALE : Le Grand Débat avec G.Attal, R.Glucksmann, M. Le Pen, J-L.Mélenchon et B.Retailleau — LCI",
  tickWeight: 1.4,
  thumbnail: "https://i.ytimg.com/vi/omQ6RQwV_vo/hqdefault.jpg",
};

export const brief = [
  "Ce sont des citoyens français en quête de reconnaissance politique qui se sentent invisibles par le système actuel, aspirant à passer de l’admiration passive pour un leader (Mélenchon) à un engagement concret (vote, militantisme), mais freinés par leur peur de voir leurs idéaux de justice sociale se transformer en chaos ou en échec.",
  "Ils veulent croire à une révolution douce et efficace, mais doutent que leurs aspirations puissent se concrétiser sans violence ou sans être diluées par les compromis politiques.",
  "Proposez-leur un plan d’action clair et chiffré, porté par des figures crédibles sur le terrain, qui lie émotion (récits humains) et réalisme (solutions tangibles) pour transformer leur espoir en résultats concrets et mesurables.",
];

export const frustrations = [
  "Impuissance face aux inégalités",
  "Manipulation perçue des élites",
  "Discours creux des autres partis",
  "Lenteur des réformes",
  "Sentiment d’être ignorés",
];

export const worldview = {
  vision: "Une vision révolutionnaire mais désenchantée : ces utilisateurs aspirent à un changement radical des structures sociales, mais avec un cynisme latent envers les institutions traditionnelles, révélant une crise de confiance systémique dans les élites politiques. Un système binaire : soit on est avec le peuple (Mélenchon), soit on est contre lui (les autres). Pas de place pour le compromis.",
  need: "Besoin de reconnaissance symbolique : ils veulent être vus comme des justes dans un monde injuste, et Mélenchon leur offre ce miroir. Besoin de se définir comme justes parmi les injustes : leur identité est liée à leur opposition au système et à leur soutien à un sauveur.",
};

export type TopComment = { id: string; text: string; author: string; likes: number };
export const topComments: TopComment[] = [
  { id: "comment-1", text: "Arrêtez de parler de Mélenchon dans les commentaires j'arrive pas à tout liker", author: "@cuauhmeltzbianchi4043", likes: 4550 },
  { id: "comment-2", text: "quand t as une doudoune sans manche entre ta chemise et ta veste de costard, t'es direct disqualifié", author: "@benjaeden8516", likes: 2691 },
  { id: "comment-3", text: "Si les commentaires faisaient office de sondages, le vieux gagnerais à 99%", author: "@citizenDjam", likes: 1970 },
  { id: "comment-4", text: "Glucksmann qui n'a cessé de mettre en avant les gens qui dorment dans la rue, exactement la même promesse facile que Macron en 2017 et qui au final est davantage un slogan plutôt qu'un plan véritablement clair et établi. On voit ce que ça a donné...", author: "@cyel1712", likes: 1377 },
  { id: "comment-5", text: "Glucksmann le naufrage", author: "@mohamedattari5757", likes: 1068 },
  { id: "comment-6", text: "Retailleau qui propose aux mères célibataires qui ont du mal à joindre les 2 bouts, de travailler un peu plus pour gagner 300€ de plus par mois, argent qui va partir dans les frais de garde.", author: "@gabf4082", likes: 955 },
  { id: "comment-7", text: "Glucksmann réussit l'exploit de ralentir le temps quand il parle... C'est un délire.", author: "@gult3", likes: 907 },
  { id: "comment-8", text: "bravo Mélenchon le seul crédible et sérieux...", author: "@mP-zu8pw", likes: 885 },
  { id: "comment-9", text: "Elle ment ! Elle a voté contre toutes les mesures qui pouvaient améliorer nos existences...", author: "@BabaGaYa3", likes: 674 },
  { id: "comment-10", text: "Trés bonne prestation de M. Mélenchon à mon avis, il est surprenant !", author: "@ClaudeFacultati", likes: 669 },
];

export type AnalysisIndicator = { id: string; label: string; value: number; detail: string };
export const indicators: AnalysisIndicator[] = [
  { id: "alignement", label: "Alignement", value: 55, detail: "Bon" },
  { id: "authenticite", label: "Authenticité", value: 77, detail: "Authentique" },
  { id: "engagement", label: "Engagement", value: 100, detail: "Exceptionnel" },
];

export type Persona = {
  id: string;
  name: string;
  age: number;
  job: string;
  image: string | null;
  audienceShare: number;
  /** Vrai quand le persona n'est pas rattaché à un groupe mesuré de commentaires : le poids est une estimation. */
  weightEstimated?: boolean;
  dominantEmotion: string;
  fear: string;
  desire: string;
  fears: string[];
  desires: string[];
  frustrations: string[];
  buyingTriggers: string[];
  turnOffs: string[];
  objection: string;
  message: string;
  /** Situation de vie, quand l'analyse la fournit. */
  situation?: Array<{ label: string; text: string }>;
};

export const personas: Persona[] = [
  {
    id: "gardiens-espoir-radical",
    name: "Les Gardiens de l'Espoir Radical",
    age: 42,
    job: "Employé·e du secteur public ou privé précaire (SMIC, CDD, intérim), ouvrier·ère, fonctionnaire en désillusion, ou jeune actif·ve en précarité économique (freelance, auto-entrepreneur·e en difficulté)",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&crop=faces&w=900&h=1100&q=85",
    audienceShare: 45,
    dominantEmotion: "Frustration (58%) teintée d’espoir (9%), un mélange de rage impuissante et de désir de justice immédiate.",
    fear: "Peur de l’échec de Mélenchon en 2027 (« Et si on se bat pour rien ? »), qui se transforme en cynisme (« De toute façon, ça changera rien »).",
    desire: "Désir d’un leader charismatique mais humble (« Quelqu’un qui parle comme Mélenchon, mais qui agit comme un ouvrier »).",
    fears: [
      "Peur de l’échec de Mélenchon en 2027 (« Et si on se bat pour rien ? »), qui se transforme en cynisme (« De toute façon, ça changera rien »).",
      "Peur de la violence sociale (« Si on pousse trop, ça va dégénérer, comme en 68 »).",
      "Peur de l’isolement (« Si je montre ma colère, on va me traiter de radical »).",
    ],
    desires: [
      "Désir d’un leader charismatique mais humble (« Quelqu’un qui parle comme Mélenchon, mais qui agit comme un ouvrier »).",
      "Désir de prouver sa valeur par l’action collective (« Monter une coopérative, un atelier auto-géré, pour montrer que ça marche »).",
      "Désir d’un récit qui donne du sens à leur sacrifice (« Pas juste survivre, mais construire quelque chose »).",
    ],
    frustrations: [
      "L’invisibilisation des classes populaires dans les médias et les débats politiques (« On ne parle jamais de nous, sauf pour nous dire ce qu’on doit faire »).",
      "L’hypocrisie des élites économiques et politiques (« Ils disent une chose en public et font le contraire »).",
      "Le sentiment d’être utilisé comme variable d’ajustement (« On nous demande toujours de faire des sacrifices, jamais à eux »).",
    ],
    buyingTriggers: [
      "Un plan en 3 étapes avec des résultats immédiats (« D’ici 6 mois, voici ce qui changera pour vous »).",
      "Une preuve de mobilisation (« Si 500 000 personnes signent cette pétition, on aura un rendez-vous avec Mélenchon »).",
      "Un symbole fort (« Un geste visible : le premier jour, on bloque les routes des riches »).",
    ],
    turnOffs: [
      "Un discours trop technique (« Des chiffres, des pourcentages, on s’en fiche, on veut des solutions »).",
      "Une alliance perçue avec les élites (« Si Mélenchon marche avec les patrons, c’est fini »).",
      "Un manque de transparence (« S’il cache quelque chose, c’est qu’il a un plan pour nous trahir »).",
    ],
    objection: "« C’est trop idéaliste, ça ne marchera jamais. Les riches ne lâcheront rien. »",
    message: "« Tu n’es pas seul dans cette colère. Et cette colère, c’est une force. Ensemble, on peut écrire les règles du jeu, pas pour les riches, mais pour nous. »",
  },
  {
    id: "gardiens-urgence-sociale",
    name: "Les Gardiens de l'Urgence Sociale",
    age: 42,
    job: "Ouvrier qualifié, employé du secteur public ou indépendant précaire (artisan, freelance)",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&crop=faces&w=900&h=1100&q=85",
    audienceShare: 34,
    dominantEmotion: "",
    fear: "Peur existentielle : « Et si on se bat pour rien ? » (Crainte d’un réveil brutal après 2027)",
    desire: "Devenir le soldat anonyme d’une révolution qui ne porte pas son nom. (Besoin de martyre collectif)",
    fears: [
      "Peur existentielle : « Et si on se bat pour rien ? » (Crainte d’un réveil brutal après 2027)",
      "Peur pratique : « Si Mélenchon gagne, est-ce que ça va empirer avant d’aller mieux ? » (Syndrome de l’arroseur arrosé)",
      "Peur sociale : « Si je montre trop mon soutien, je vais me faire blacklister. » (Paranoïa post-2016)",
    ],
    desires: [
      "Devenir le soldat anonyme d’une révolution qui ne porte pas son nom. (Besoin de martyre collectif)",
      "Un revenu garanti pour les familles, même si cela signifie moins de croissance pour les actionnaires.",
      "Que leur voix soit littéralement écrite dans la loi (ex. : « Droit à la dignité » dans la Constitution).",
    ],
    frustrations: [
      "Frustration économique : « On nous dit de serrer la ceinture pendant que les patrons se remplissent les poches. » (Contradiction vécue entre discours et réalité)",
      "Frustration politique : « Les promesses se transforment toujours en miettes. » (Trahison perçue des précédents engagements)",
      "Frustration identitaire : « On nous traite de chômeurs paresseux alors qu’on bosse deux jobs. » (Reconnaissance sociale niée)",
    ],
    buyingTriggers: [],
    turnOffs: [],
    objection: "« Comment faire confiance à un système qui nous a toujours menti ? » (Preuve demandée : des résultats tangibles en 6 mois, pas des promesses)",
    message: "",
  },
];

export const emotions = [
  { id: "confusion", label: "Confusion", value: 58.7, color: "var(--leaf)" },
  { id: "admiration", label: "Admiration", value: 12.7, color: "var(--primary)" },
  { id: "espoir", label: "Espoir", value: 9.3, color: "var(--muted-foreground)" },
  { id: "frustration", label: "Frustration", value: 8, color: "var(--chart-4)" },
  { id: "joie", label: "Joie", value: 6.7, color: "var(--chart-3)" },
  { id: "enthousiasme", label: "Enthousiasme", value: 2, color: "var(--chart-5)" },
  { id: "mefiance", label: "Méfiance", value: 1.3, color: "var(--chart-4)" },
  { id: "colere", label: "Colère", value: 0.7, color: "var(--primary)" },
];

export const tones = [
  { id: "positif", label: "Positif", value: 20.7, color: "var(--leaf)" },
  { id: "neutre", label: "Neutre", value: 74, color: "var(--border)" },
  { id: "negatif", label: "Négatif", value: 5.3, color: "var(--primary)" },
];

export const audience = { men: 70, women: 30, averageAge: 42 };

export const fears = [
  "Être trahis par un nouveau pouvoir",
  "Vivre dans un monde sans espoir",
  "Devenir complice d’un système oppressif",
  "Rater le dernier train du changement",
];

export const aspirations = [
  "Voir Mélenchon président en 2027",
  "Être les premiers bénéficiaires d’une France plus juste",
  "Créer des communautés locales de résistance bienveillante",
  "Influencer les lois pour qu’elles servent le peuple",
  "Rendre la politique à nouveau désirable pour les jeunes",
];

export const strategy = [
  {
    number: "01",
    title: "Lever la confusion avant de convaincre",
    description: "Ouvrez avec trois idées simples : ce qui change, pour qui, et dès quand. La clarté doit précéder l’argumentaire.",
  },
  {
    number: "02",
    title: "Rendre les promesses vérifiables",
    description: "Associez chaque engagement à une preuve, une échéance et un responsable pour répondre à la crainte de trahison.",
  },
  {
    number: "03",
    title: "Créer un espoir concret",
    description: "Terminez par une action positive et accessible, plutôt que par une vision abstraite de l’avenir.",
  },
];

export const analysisHistory = [
  { id: "debat-attal", title: "Le Grand Débat avec G. Attal", meta: "150 commentaires · 40 analysés", when: "Aujourd’hui, 21:34", status: "Synthèse prête" },
  { id: "interview-nov", title: "Interview — les enjeux de demain", meta: "286 commentaires · 120 analysés", when: "Hier, 18:12", status: "Synthèse prête" },
  { id: "direct-nov", title: "Le direct de la semaine", meta: "94 commentaires · 60 analysés", when: "20 nov. 2026", status: "Synthèse prête" },
];

/* Lecture détaillée de l'exemple : textes réels de l'analyse « Le Grand Débat » (même vidéo). */
export const reading = {
  stances: [
    { id: "favorable", label: "Pour", value: 20.7 },
    { id: "neutre", label: "Neutres", value: 66.7 },
    { id: "nuance", label: "Nuancés", value: 8 },
    { id: "oppose", label: "Contre", value: 4.7 },
  ],
  reliabilityPct: 56,
  questionPct: 32.7,
  ageBands: [
    { label: "18-24 ans", value: 25 },
    { label: "25-34 ans", value: 40 },
    { label: "35-44 ans", value: 25 },
    { label: "45-54 ans", value: 7 },
    { label: "55 ans et +", value: 3 },
  ],
  quotes: [
    "Mélenchon qu’est-ce qu’il est fort c’est Abusé je suis en Admiration totale moi qui n’aime pas la politique",
    "C'est quand même fou comme quoi Mélenchon est le seul à avoir des solutions concrètes",
  ],
  /* Exemple de démonstration (tests) : forme réelle, chiffres d'illustration. */
  currents: [
    { name: "La gauche de rupture", thesis: "Seul un changement radical réglera les inégalités.", philosophy: "Justice sociale avant la croissance.", orientation: "gauche radicale", pct: 38, count: 57, examples: ["bravo Mélenchon le seul crédible et sérieux..."] },
    { name: "Le scepticisme envers tous", thesis: "Aucun candidat n’a de vraie solution.", philosophy: "Méfiance envers les élites.", orientation: "", pct: 21, count: 31, examples: ["Glucksmann le naufrage"] },
    { name: "L’ordre et la rigueur budgétaire", thesis: "Il faut d’abord tenir les comptes publics.", philosophy: "Responsabilité individuelle.", orientation: "droite", pct: 9, count: 14, examples: ["Retailleau qui propose aux mères célibataires de travailler un peu plus"] },
  ],
  currentsNoOpinionPct: 32,
  profile: { women: 30, men: 70, countries: ["France", "Belgique"], regions: ["Île-de-France", "Hauts-de-France"], jobs: ["Employés du public", "Étudiants", "Ouvriers"], socialLevel: "Classe moyenne à populaire, sensibilité militante.", interests: ["Justice sociale", "Pouvoir d’achat"] },
  chapters: [
    {
      id: "ce_qu_ils_ressentent",
      title: "Ce qu’ils ressentent",
      observation: "58,7 % des émotions détectées sont de la confusion, et 69 % des positions sont neutres ou nuancées.",
      interpretation: "Ils oscillent entre un désir désespéré de solutions et une paralysie face à la complexité du système.",
      implication: "Proposer des étapes claires et immédiates (« Voici 3 actions que vous pouvez faire cette semaine ») pour rendre l’espoir actionnable.",
    },
    {
      id: "ce_qui_les_bloque",
      title: "Ce qui les bloque",
      observation: "Mots fréquents : « comment financer », « ça ne marchera jamais », « trop radical ».",
      interpretation: "Leur frein principal est la peur de l’échec collectif : « Et si on se trompe ? »",
      implication: "Démontrer des preuves de faisabilité et désamorcer les peurs avec des garanties concrètes.",
    },
    {
      id: "ce_qu_ils_veulent",
      title: "Ce qu’ils veulent",
      observation: "Le mot « solution » domine les désirs exprimés, avec « programme », « concret » et « financer ».",
      interpretation: "Ils ne veulent pas un nouveau discours, mais un mode d’emploi pour leur vie.",
      implication: "Créer des contenus « pas à pas » et montrer des victoires individuelles.",
    },
  ],
};
