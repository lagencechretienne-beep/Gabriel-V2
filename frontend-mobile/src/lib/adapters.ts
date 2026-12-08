/**
 * Transforme la réponse réelle du back-end (`full_result` d'une analyse) vers la forme que lisent
 * les écrans (`AnalysisData`). Règle : on ne calcule ni n'invente rien. Une donnée absente reste
 * absente (liste vide, null, chaîne vide) et l'écran affiche son état vide.
 */
import type { HistoryItem } from "@/lib/api";
import type { AgeBand, AnalysisData, AudienceDatum, AudienceProfile, EmotionDatum, HistoryEntry, ReadingChapter, StanceDatum, ThoughtCurrent, ToneDatum } from "@/data/analysis-data";
import type { AnalysisIndicator, Persona, TopComment } from "@/data/demo";
import { pickPortrait } from "@/data/portraits";

type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Retire la mise en forme (astérisques) et normalise les espaces. */
export function cleanText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\*+/g, "").replace(/\s+/g, " ").trim();
}

function list(value: unknown): string[] {
  const items = Array.isArray(value) ? value : value ? [value] : [];
  return items.map(cleanText).filter(Boolean);
}

function num(value: unknown): number | null {
  const n = parseFloat(String(value ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function slug(value: string, index: number): string {
  const s = value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${s || "persona"}-${index}`;
}

/* ── Émotions et tonalité ── */

const EMOTION_LABELS: Record<string, string> = {
  colere: "Colère", mefiance: "Méfiance", enthousiasme: "Enthousiasme", espoir: "Espoir", confusion: "Confusion",
  frustration: "Frustration", joie: "Joie", admiration: "Admiration", curiosite: "Curiosité", scepticisme: "Scepticisme",
  peur: "Peur", tristesse: "Tristesse", fierte: "Fierté", surprise: "Surprise",
};
const EMOTION_COLORS = ["var(--leaf)", "var(--primary)", "var(--muted-foreground)", "var(--chart-4)", "var(--chart-3)", "var(--chart-5)", "var(--chart-4)", "var(--primary)"];

function emotionKey(raw: string): string {
  return raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}
function emotionLabel(raw: string): string {
  const key = emotionKey(raw);
  return EMOTION_LABELS[key] ?? (raw.charAt(0).toUpperCase() + raw.slice(1));
}

export function adaptEmotions(distribution: unknown): EmotionDatum[] {
  let entries: Array<[string, number]> = [];
  if (Array.isArray(distribution)) {
    entries = distribution
      .map((e: Raw): [string, number] => [String(e["emotion"] ?? e["label"] ?? ""), num(e["pourcentage"] ?? e["value"]) ?? 0]);
  } else if (distribution && typeof distribution === "object") {
    entries = Object.entries(distribution as Raw).map(([k, v]): [string, number] => [k, num(v) ?? 0]);
  }
  return entries
    .filter(([name, value]) => name && value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], index) => ({
      id: emotionKey(name),
      label: emotionLabel(name),
      value: round1(value),
      color: EMOTION_COLORS[index % EMOTION_COLORS.length] ?? "var(--border)",
    }));
}

export function adaptTones(sentiment: unknown): ToneDatum[] {
  const s = (sentiment ?? {}) as Raw;
  const tones: ToneDatum[] = [
    { id: "positif", label: "Positif", value: num(s["positive"]) ?? 0, color: "var(--leaf)" },
    { id: "neutre", label: "Neutre", value: num(s["neutral"]) ?? 0, color: "var(--border)" },
    { id: "negatif", label: "Négatif", value: num(s["negative"]) ?? 0, color: "var(--primary)" },
  ];
  return tones.some((t) => t.value > 0) ? tones.map((t) => ({ ...t, value: round1(t.value) })) : [];
}

/* ── Personas ── */

function parseGender(text: unknown): { men?: number; women?: number } {
  const out: { men?: number; women?: number } = {};
  for (const m of String(text ?? "").matchAll(/(\d+)\s*%\s*(hommes?|femmes?)/gi)) {
    const share = Number(m[1]);
    if (/^f/i.test(m[2] ?? "")) out.women = share;
    else out.men = share;
  }
  return out;
}

function parseWeight(value: unknown): number {
  const n = num(String(value ?? "").replace("%", ""));
  return n === null ? 0 : Math.round(n);
}

/** Émotion mesurée d'un persona : la sienne, sinon celle de son groupe de commentaires, sinon l'émotion dominante. */
function personaEmotion(p: Raw, groups: Raw[], fallback: string): string {
  const own = cleanText(p["emotion_dominante_mesurée"] ?? p["emotion_dominante_mesuree"]);
  if (own) return own;
  const id = String(p["cluster_source"] ?? "").match(/groupe\s*(\d+)/i)?.[1];
  const group = id !== undefined ? groups.find((g) => String(g["id"]) === id) : undefined;
  return cleanText(group?.["emotion_dominante"]) || fallback;
}

export function adaptPersonas(raw: unknown, groups: Raw[] = [], fallbackEmotion = ""): Persona[] {
  if (!Array.isArray(raw)) return [];
  const taken = new Set<string>();
  return raw.map((p: Raw, index): Persona => {
    const fears = list(p["peurs"]);
    const desires = list(p["desirs"]);
    const name = cleanText(p["nom"]) || `Persona ${index + 1}`;
    return {
      id: slug(name, index),
      name,
      age: num(p["age"]) ?? 0,
      job: cleanText(p["métier"] ?? p["metier"]),
      image: pickPortrait(personaEmotion(p, groups, fallbackEmotion), taken), // portrait de l'émotion mesurée, sinon initiales
      audienceShare: parseWeight(p["poids"]),
      weightEstimated: p["cluster_grounded"] === false,
      dominantEmotion: personaEmotion(p, groups, ""), // l'émotion affichée reste celle du persona ou de son groupe
      fear: fears[0] ?? "",
      desire: desires[0] ?? "",
      fears,
      desires,
      frustrations: list(p["frustrations"]),
      buyingTriggers: list(p["ce_qui_le_ferait_acheter"]),
      turnOffs: list(p["ce_qui_le_ferait_fuir"]),
      objection: cleanText(p["objection_principale"]),
      message: cleanText(p["message_a_lui_dire"]),
      situation: adaptSituation(p["situation_vie"]),
    };
  });
}

const SITUATION_LABELS: Record<string, string> = { famille: "Famille", finances: "Finances", lieu: "Lieu de vie", travail: "Travail", logement: "Logement" };

/** Situation de vie : un texte, ou plusieurs facettes (famille, finances, lieu…). */
export function adaptSituation(raw: unknown): Array<{ label: string; text: string }> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return Object.entries(raw as Raw).flatMap(([k, v]) => {
      const text = cleanText(v);
      return text ? [{ label: SITUATION_LABELS[k] ?? k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " "), text }] : [];
    });
  }
  const text = cleanText(raw);
  return text ? [{ label: "", text }] : [];
}

/** Hommes / femmes : estimation à partir du texte « genre » des personas, pondérée par leur poids. */
export function adaptAudience(rawPersonas: unknown, personas: Persona[]): AudienceDatum | null {
  if (!Array.isArray(rawPersonas)) return null;
  let men = 0, women = 0, weight = 0;
  rawPersonas.forEach((p: Raw, i) => {
    const g = parseGender(p["genre"]);
    if (g.men === undefined && g.women === undefined) return;
    const w = personas[i]?.audienceShare || 1;
    men += (g.men ?? 100 - (g.women ?? 0)) * w;
    women += (g.women ?? 100 - (g.men ?? 0)) * w;
    weight += w;
  });
  if (!weight) return null;
  const ages = personas.map((p) => p.age).filter((a) => a > 0);
  const averageAge = ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : null;
  return { men: Math.round(men / weight), women: Math.round(women / weight), averageAge };
}

/* ── Résultat complet ── */

const INDICATORS: Array<[string, string]> = [["alignement", "Alignement"], ["authenticite", "Authenticité"], ["engagement", "Engagement"]];

export function adaptAnalysis(analysisId: string, full: Raw): AnalysisData {
  const dashboard = (full["dashboard"] ?? {}) as Raw;
  const meta = (full["meta"] ?? {}) as Raw;
  const brief = (full["brief"] ?? {}) as Raw;
  const psy = (full["psychologie"] ?? {}) as Raw;
  const culture = (full["culturel"] ?? {}) as Raw;
  const emotionsBlock = (full["emotions"] ?? {}) as Raw;
  const comments = (Array.isArray(full["top_comments"]) ? full["top_comments"] : []) as Raw[];
  const videoId = String(comments.find((c) => c["video_id"])?.["video_id"] ?? "");
  const videoContext = full["video_context"];
  const title = cleanText(typeof videoContext === "string" ? videoContext : (videoContext as Raw | undefined)?.["title"]) ||
    cleanText(full["source_label"]);

  const personas = adaptPersonas(full["personas"], (Array.isArray(dashboard["groupes"]) ? dashboard["groupes"] : []) as Raw[], cleanText(dashboard["dominant_emotion"]));
  const kpis = (full["kpis"] ?? {}) as Raw;
  const indicators: AnalysisIndicator[] = INDICATORS.flatMap(([id, label]) => {
    const k = kpis[id] as Raw | undefined;
    const value = k ? num(k["score"]) : null;
    return value === null ? [] : [{ id, label, value: Math.round(value), detail: cleanText(k?.["label"]) }];
  });

  return {
    id: analysisId,
    analysis: {
      title,
      thumbnail: /^[A-Za-z0-9_-]{11}$/.test(videoId) ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null,
      tickWeight: round1(100 / 72),
      commentsRead: num(meta["total_commentaires"]),
      commentsAnalysed: num(meta["commentaires_analyses"]),
      reliability: cleanText((dashboard["fiabilite"] as Raw | undefined)?.["label_confiance"]),
    },
    brief: [brief["qui"], brief["insight"], brief["action"]].map(cleanText).filter(Boolean),
    frustrations: list(psy["frustrations"]),
    worldview: {
      vision: cleanText(culture["visions_du_monde"]),
      need: [emotionsBlock["besoins_sous_jacents"], psy["besoins_identitaires"]].map(cleanText).filter(Boolean).join(" "),
    },
    topComments: comments
      .filter((c) => c["text"])
      .slice(0, 10)
      .map((c, i): TopComment => ({ id: String(c["comment_id"] ?? `comment-${i + 1}`), text: cleanText(c["text"]), author: String(c["author"] ?? ""), likes: num(c["likes"]) ?? 0 })),
    indicators,
    personas,
    emotions: adaptEmotions(dashboard["emotion_distribution"]),
    tones: adaptTones(dashboard["sentiment_distribution"]),
    audience: adaptAudience(full["personas"], personas),
    fears: list(psy["peurs_implicites"]),
    aspirations: list((full["aspirations"] as Raw | undefined)?.["ambitions"]),
    stances: adaptStances(dashboard["stance_distribution"]),
    reliabilityPct: (() => { const v = num((dashboard["fiabilite"] as Raw | undefined)?.["niveau_confiance"]); return v === null ? null : Math.round(v <= 1 ? v * 100 : v); })(),
    questionPct: (() => { const v = num((dashboard["signal_distribution"] as Raw | undefined)?.["question"]); return v === null ? null : round1(v); })(),
    ageBands: adaptAgeBands((full["demographique"] as Raw | undefined)?.["tranches_age"]),
    quotes: list(emotionsBlock["commentaires_revelateurs"]).map(unquote).filter(Boolean),
    chapters: [...adaptChapters(full["grille_psychologique"] ?? (full["interpretation"] as Raw | undefined)?.["grille"]), ...adaptExtraChapters(full)],
    currents: adaptCurrents(full["courants_de_pensee"]),
    currentsNoOpinionPct: num((full["courants_de_pensee"] as Raw | undefined)?.["pct_sans_opinion"]),
    profile: adaptProfile(full["demographique"]),
    warnings: list(meta["avertissements"]),
  };
}

/* ── Courants de pensée et profil estimé ── */

export function adaptCurrents(raw: unknown): ThoughtCurrent[] {
  const list_ = Array.isArray((raw as Raw | undefined)?.["courants"]) ? ((raw as Raw)["courants"] as Raw[]) : [];
  return list_.flatMap((c) => {
    const name = cleanText(c["nom"]);
    const pct = num(c["pct"]);
    if (!name || pct === null) return [];
    return [{ name, thesis: cleanText(c["these"]), philosophy: cleanText(c["philosophie"]), orientation: cleanText(c["orientation"]), pct: round1(pct), count: num(c["nb_commentaires"]) ?? 0, examples: list(c["exemples"]) }];
  }).sort((a, b) => b.pct - a.pct);
}

export function adaptProfile(raw: unknown): AudienceProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Raw;
  const genre = (d["genre"] ?? {}) as Raw;
  const loc = (d["localisation"] ?? {}) as Raw;
  const profile: AudienceProfile = {
    women: num(genre["femmes"]),
    men: num(genre["hommes"]),
    countries: list(loc["pays"]),
    regions: list(loc["villes_regions"] ?? loc["regions"]),
    jobs: list(d["metiers_probables"]),
    socialLevel: cleanText(d["niveau_social_probable"]),
    interests: list(d["centres_interet"]),
  };
  const empty = profile.women === null && profile.men === null && !profile.countries.length && !profile.regions.length && !profile.jobs.length && !profile.socialLevel;
  return empty ? null : profile;
}

/* ── Positions, âges, citations et lecture détaillée ── */

const STANCES: Array<[string, string]> = [["favorable", "Pour"], ["neutre", "Neutres"], ["nuance", "Nuancés"], ["oppose", "Contre"]];

export function adaptStances(raw: unknown): StanceDatum[] {
  const s = (raw ?? {}) as Raw;
  const out = STANCES.flatMap(([id, label]) => {
    const v = num(s[id]);
    return v === null ? [] : [{ id, label, value: round1(v) }];
  });
  return out.some((x) => x.value > 0) ? out : [];
}

export function adaptAgeBands(raw: unknown): AgeBand[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((b: Raw) => {
    const value = num(b["pourcentage"]);
    const band = cleanText(b["tranche"]);
    if (!band || value === null || value <= 0) return [];
    const label = /\+$/.test(band) ? `${band.replace(/\+$/, "")} ans et +` : `${band} ans`;
    return [{ label, value: Math.round(value) }];
  });
}

/** Retire les guillemets qui entourent une citation. */
export function unquote(value: string): string {
  return value.replace(/^["“«\s]+|["”»\s]+$/g, "").trim();
}

const CHAPTERS: Array<[string, string]> = [
  ["ce_qu_ils_ressentent", "Ce qu’ils ressentent"],
  ["ce_qu_ils_veulent", "Ce qu’ils veulent"],
  ["ce_qui_les_bloque", "Ce qui les bloque"],
  ["ce_qu_ils_refusent", "Ce qu’ils refusent"],
  ["ce_qu_ils_valorisent", "Ce qu’ils valorisent"],
  ["ce_qui_les_rassure", "Ce qui les rassure"],
  ["ce_qu_ils_attendent_comme_preuve", "Les preuves qu’ils attendent"],
  ["ce_qui_les_unit", "Ce qui les unit"],
  ["ce_qui_les_divise", "Ce qui les divise"],
  ["quelle_opportunite_emerge", "L’opportunité"],
];

export function adaptChapters(raw: unknown): ReadingChapter[] {
  const g = (raw ?? {}) as Raw;
  if (typeof g !== "object") return [];
  return CHAPTERS.flatMap(([id, title]) => {
    const c = g[id] as Raw | undefined;
    if (!c || typeof c !== "object") return [];
    const chapter = { id, title, observation: cleanText(c["observation"]), interpretation: cleanText(c["interpretation"]), implication: cleanText(c["implication"]) };
    return chapter.interpretation || chapter.implication ? [chapter] : [];
  });
}

/** Problème 29 (6/12/2026) : lectures psy et socio, recommandations, marketing,
 *  identité, marchés cachés et trajectoire n'existaient pas sur mobile. Chacune
 *  devient un chapitre de la lecture guidée : phrase clé, ce qu'on observe, ce qu'on peut en faire. */
export function adaptExtraChapters(full: Raw): ReadingChapter[] {
  const o = (v: unknown) => ((v && typeof v === "object" ? v : {}) as Raw);
  const join = (...xs: unknown[]) => xs.flatMap((x) => list(x)).join(" · ");
  const interp = o(full["interpretation"]);
  const psy = o(interp["psychologique"]);
  const soc = o(interp["socio_culturelle"]);
  const reco = o(full["recommandations"]);
  const mkt = o(full["marketing"]);
  const ident = o(full["identitaire"]);
  const caches = o(full["marches_caches"]);
  const tr = o(full["transformation"]);
  const a = o(tr["etat_actuel"]), b = o(tr["etat_desire"]), pont = o(tr["le_pont"]);
  const segments = (Array.isArray(caches["segments_detectes"]) ? caches["segments_detectes"] : []) as Raw[];
  const candidats: ReadingChapter[] = [
    { id: "lecture_psy", title: "Lecture psychologique", interpretation: cleanText(psy["main_insight"]),
      observation: join(psy["fears"], psy["desires"]), implication: join(psy["decision_drivers"]) },
    { id: "lecture_socio", title: "Lecture socio-culturelle", interpretation: cleanText(soc["main_insight"]),
      observation: join(soc["cultural_codes"], soc["group_dynamics"]), implication: join(soc["social_tensions"]) },
    { id: "recommandations", title: "Ce qu’il faut retenir", interpretation: cleanText(reco["message_central"] ?? reco["insight_strategique_cle"]),
      observation: cleanText(reco["verite_de_l_audience"]), implication: cleanText(reco["promesse_authentique"]) },
    { id: "marketing", title: "Marketing", interpretation: join(mkt["angles_de_contenu"]),
      observation: join(mkt["objections_visibles"], mkt["objections_invisibles"]), implication: join(mkt["hooks_performants"]) },
    { id: "identite", title: "Cohérence et identité", interpretation: cleanText(ident["recit_dominant"] ?? ident["coherence_percue"]),
      observation: join(ident["incaherences_detectees"], ident["faiblesses_narratives"]), implication: join(ident["points_de_differenciation"]) },
    { id: "marches_caches", title: "Marchés cachés", interpretation: cleanText(caches["angle_differentiant"]),
      observation: segments.map((x) => [cleanText(x["segment"]), cleanText(x["description"])].filter(Boolean).join(" : ")).filter(Boolean).join(" · "),
      implication: join(caches["opportunites_niche"]) },
    { id: "trajectoire", title: "Trajectoire", interpretation: cleanText(pont["message_de_passage"] ?? b["transformation_visee"]),
      observation: [cleanText(a["situation"]), cleanText(a["croyance_bloquante"])].filter(Boolean).join(" · "),
      implication: [cleanText(pont["ce_dont_ils_ont_besoin"]), cleanText(pont["declencheur_de_transition"])].filter(Boolean).join(" · ") },
  ];
  return candidats.filter((c) => c.interpretation || c.implication);
}

/* ── Historique ── */

export function formatWhen(iso: string | undefined, now: Date = new Date()): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  const dayKey = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const yesterday = new Date(now.getTime() - 86_400_000);
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (dayKey(d) === dayKey(now)) return `Aujourd’hui, ${time}`;
  if (dayKey(d) === dayKey(yesterday)) return `Hier, ${time}`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function adaptHistory(items: HistoryItem[], now: Date = new Date()): HistoryEntry[] {
  return items.map((item) => ({
    id: item.analysis_id,
    title: cleanText(item.title) || "Analyse sans titre",
    meta: [item.source, item.nb_commentaires != null ? `${item.nb_commentaires} commentaires` : ""].filter(Boolean).join(" · "),
    when: formatWhen(item.created_at, now),
    status: item.has_strategy ? "Stratégie prête" : "Synthèse prête",
  }));
}
