/**
 * Portraits des personas : 15 images réalistes générées pour Gabriel, une par émotion (static/images/portraits).
 * Un persona reçoit le portrait de son émotion dominante MESURÉE ; si deux personas partagent la même émotion,
 * le second reçoit un portrait voisin (même famille d'émotions) pour que deux personas n'aient jamais le même visage.
 * Aucune émotion reconnue : pas de portrait (initiales), jamais un visage au hasard.
 */
export const PORTRAIT_BASE = "/static/images/portraits";

type Portrait = { key: string; file: string; family: "positive" | "negative" };

export const PORTRAITS: Portrait[] = [
  { key: "joie", file: "portrait-01-joie", family: "positive" },
  { key: "enthousiasme", file: "portrait-02-enthousiasme", family: "positive" },
  { key: "admiration", file: "portrait-03-admiration", family: "positive" },
  { key: "espoir", file: "portrait-04-espoir", family: "positive" },
  { key: "curiosite", file: "portrait-05-curiosite", family: "positive" },
  { key: "serenite", file: "portrait-06-serenite", family: "positive" },
  { key: "fierte", file: "portrait-07-fierte", family: "positive" },
  { key: "confusion", file: "portrait-08-confusion", family: "negative" },
  { key: "scepticisme", file: "portrait-09-scepticisme", family: "negative" },
  { key: "mefiance", file: "portrait-10-mefiance", family: "negative" },
  { key: "frustration", file: "portrait-11-frustration", family: "negative" },
  { key: "colere", file: "portrait-12-colere", family: "negative" },
  { key: "inquietude", file: "portrait-13-inquietude", family: "negative" },
  { key: "tristesse", file: "portrait-14-tristesse", family: "negative" },
  { key: "soulagement", file: "portrait-15-soulagement", family: "positive" },
];

/** Mots que l'analyse peut employer, ramenés à l'émotion du portrait. */
const SYNONYMS: Record<string, string> = {
  joie: "joie", bonheur: "joie", plaisir: "joie", amusement: "joie",
  enthousiasme: "enthousiasme", excitation: "enthousiasme", energie: "enthousiasme",
  admiration: "admiration", emerveillement: "admiration",
  espoir: "espoir", optimisme: "espoir", confiance: "espoir",
  curiosite: "curiosite", interet: "curiosite",
  serenite: "serenite", calme: "serenite", apaisement: "serenite",
  fierte: "fierte",
  confusion: "confusion", perplexite: "confusion", incomprehension: "confusion", doute: "confusion",
  scepticisme: "scepticisme", ironie: "scepticisme",
  mefiance: "mefiance", suspicion: "mefiance",
  frustration: "frustration", agacement: "frustration", lassitude: "frustration", impuissance: "frustration",
  colere: "colere", rage: "colere", indignation: "colere", irritation: "colere",
  inquietude: "inquietude", peur: "inquietude", anxiete: "inquietude", crainte: "inquietude", angoisse: "inquietude",
  tristesse: "tristesse", melancolie: "tristesse", deception: "tristesse", nostalgie: "tristesse",
  soulagement: "soulagement",
};

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Première émotion reconnue dans un texte tel que « Frustration (58%) teintée d'espoir (9%) ». */
export function emotionKeyFromText(text: string): string | null {
  for (const word of fold(text).match(/[a-z]+/g) ?? []) {
    const key = SYNONYMS[word];
    if (key) return key;
  }
  return null;
}

export const portraitUrl = (file: string) => `${PORTRAIT_BASE}/${file}.webp`;

/** Visage de l'émotion dominante (synthèse) : jamais le même qu'un persona affiché, jamais au hasard. */
export function emotionPortrait(emotionLabel: string, usedUrls: Array<string | null | undefined>): string | null {
  const taken = new Set(usedUrls.filter((u): u is string => !!u).map((u) => u.split("/").pop()?.replace(/\.webp$/, "") ?? ""));
  return pickPortrait(emotionLabel, taken);
}

/** Choisit le portrait d'un persona, en évitant ceux déjà donnés aux autres personas de la même analyse. */
export function pickPortrait(emotionText: string, taken: Set<string>): string | null {
  const key = emotionKeyFromText(emotionText);
  if (!key) return null;
  const exact = PORTRAITS.find((p) => p.key === key);
  if (!exact) return null;
  const candidates = [exact, ...PORTRAITS.filter((p) => p.family === exact.family && p.key !== key)];
  const chosen = candidates.find((p) => !taken.has(p.file));
  if (!chosen) return null;
  taken.add(chosen.file);
  return portraitUrl(chosen.file);
}
