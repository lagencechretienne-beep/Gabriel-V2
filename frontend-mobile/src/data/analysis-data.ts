/**
 * Forme unique des données d'une analyse, lue par tous les écrans.
 * Les écrans ne lisent jamais les exemples directement : ils passent par `useAnalysisData()`
 * (voir analysis-context.tsx), alimenté par l'API réelle via lib/adapters.ts.
 */
import {
  analysis as demoMeta,
  aspirations as demoAspirations,
  audience as demoAudience,
  brief as demoBrief,
  emotions as demoEmotions,
  fears as demoFears,
  frustrations as demoFrustrations,
  indicators as demoIndicators,
  personas as demoPersonas,
  tones as demoTones,
  topComments as demoTopComments,
  worldview as demoWorldview,
  analysisHistory as demoHistory,
  reading as demoReading,
  type AnalysisIndicator,
  type Persona,
  type TopComment,
} from "@/data/demo";

export type EmotionDatum = { id: string; label: string; value: number; color: string };
export type ToneDatum = { id: string; label: string; value: number; color: string };
export type AudienceDatum = { men: number; women: number; averageAge: number | null };
export type HistoryEntry = { id: string; title: string; meta: string; when: string; status: string };
export type StanceDatum = { id: string; label: string; value: number };
export type AgeBand = { label: string; value: number };
/** Un chapitre de lecture : ce qu'on observe, ce que ça veut dire, ce qu'on peut en faire. */
/** Un courant de pensée : % = commentaires rattachés / commentaires lus (compté par le serveur). */
export type ThoughtCurrent = { name: string; thesis: string; philosophy: string; orientation: string; pct: number; count: number; examples: string[] };
/** Profil estimé par l'IA à partir des indices des commentaires (jamais une mesure). */
export type AudienceProfile = { women: number | null; men: number | null; countries: string[]; regions: string[]; jobs: string[]; socialLevel: string; interests: string[] };
export type ReadingChapter = { id: string; title: string; observation: string; interpretation: string; implication: string };

export type AnalysisData = {
  id: string;
  analysis: {
    title: string;
    thumbnail: string | null;
    tickWeight: number;
    commentsRead: number | null;
    commentsAnalysed: number | null;
    reliability: string;
  };
  brief: string[];
  frustrations: string[];
  worldview: { vision: string; need: string };
  topComments: TopComment[];
  indicators: AnalysisIndicator[];
  personas: Persona[];
  emotions: EmotionDatum[];
  tones: ToneDatum[];
  audience: AudienceDatum | null;
  fears: string[];
  aspirations: string[];
  /** Positions de l'audience (pour, neutres, nuancés, contre), en % des commentaires. */
  stances: StanceDatum[];
  /** Fiabilité mesurée de l'analyse, en %. */
  reliabilityPct: number | null;
  /** Part des commentaires qui posent une question, en %. */
  questionPct: number | null;
  /** Tranches d'âge estimées par l'IA (estimation, pas une mesure). */
  ageBands: AgeBand[];
  /** Commentaires révélateurs cités tels quels. */
  quotes: string[];
  /** Lecture détaillée, chapitre par chapitre. */
  chapters: ReadingChapter[];
  /** Courants de pensée mesurés, du plus répandu au moins répandu. */
  currents: ThoughtCurrent[];
  /** Part des commentaires sans opinion rattachable (remerciements, blagues…), en %. */
  currentsNoOpinionPct: number | null;
  profile: AudienceProfile | null;
  /** Ce qui a manqué pendant l'analyse (mode dégradé), en clair. Vide si tout a fonctionné. */
  warnings: string[];
};

export const EMPTY_ANALYSIS: AnalysisData = {
  id: "",
  analysis: { title: "", thumbnail: null, tickWeight: 1.4, commentsRead: null, commentsAnalysed: null, reliability: "" },
  brief: [],
  frustrations: [],
  worldview: { vision: "", need: "" },
  topComments: [],
  indicators: [],
  personas: [],
  emotions: [],
  tones: [],
  audience: null,
  fears: [],
  aspirations: [],
  stances: [],
  reliabilityPct: null,
  questionPct: null,
  ageBands: [],
  quotes: [],
  chapters: [],
  currents: [],
  currentsNoOpinionPct: null,
  profile: null,
  warnings: [],
};

/** Exemple affiché seulement en test et en démonstration (jamais dans le produit connecté). */
export const demoAnalysis: AnalysisData = {
  id: "demo",
  analysis: { ...demoMeta, commentsRead: 150, commentsAnalysed: 40, reliability: "Modérément fiable" },
  brief: demoBrief,
  frustrations: demoFrustrations,
  worldview: demoWorldview,
  topComments: demoTopComments,
  indicators: demoIndicators,
  personas: demoPersonas,
  emotions: demoEmotions,
  tones: demoTones,
  audience: { ...demoAudience },
  fears: demoFears,
  aspirations: demoAspirations,
  stances: demoReading.stances,
  reliabilityPct: demoReading.reliabilityPct,
  questionPct: demoReading.questionPct,
  ageBands: demoReading.ageBands,
  quotes: demoReading.quotes,
  chapters: demoReading.chapters,
  currents: demoReading.currents,
  currentsNoOpinionPct: demoReading.currentsNoOpinionPct,
  profile: demoReading.profile,
  warnings: [],
};

export const demoHistoryEntries: HistoryEntry[] = demoHistory;
