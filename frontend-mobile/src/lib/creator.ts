/**
 * Le Créateur sur mobile : formats, lecture du résultat du moteur, appels au serveur.
 * Le moteur (agents/creation) renvoie un JSON différent par format ; on le ramène ici à une seule forme
 * légère : une accroche (lead) puis des parties courtes, affichées une à une.
 */
import { ApiError, isLoginResponse, readPayload, requestJson } from "@/lib/api";

export type FormatKey = "hooks" | "script" | "tiktok" | "youtube" | "post" | "linkedin" | "email" | "speech" | "ad" | "sales_page" | "angles";

export const FORMATS: Array<{ key: FormatKey; label: string; channel: string }> = [
  { key: "tiktok", label: "Script vidéo", channel: "tiktok" },
  { key: "linkedin", label: "Post LinkedIn", channel: "linkedin" },
  { key: "hooks", label: "Accroches", channel: "" },
  { key: "email", label: "Email", channel: "email" },
  { key: "ad", label: "Publicité", channel: "" },
  { key: "sales_page", label: "Page de vente", channel: "" },
];

export const FORMAT_LABELS: Record<FormatKey, string> = {
  hooks: "Accroches", script: "Script vidéo", tiktok: "Script vidéo", youtube: "Vidéo YouTube", post: "Post", linkedin: "Post LinkedIn",
  email: "Emails", speech: "Discours", ad: "Publicité", sales_page: "Page de vente", angles: "Angles de contenu",
};

/** Formats qu'on tourne face caméra : ils ont droit au prompteur. */
export const SPOKEN_FORMATS: ReadonlySet<FormatKey> = new Set(["tiktok", "script", "youtube", "speech", "ad"]);

export const TONES = [
  { key: "emotional", label: "Humain" },
  { key: "expert", label: "Expert" },
  { key: "direct_response", label: "Direct" },
  { key: "educational", label: "Pédagogique" },
  { key: "premium", label: "Premium" },
] as const;

/** Devine le format et le réseau à partir d'une demande en langage courant (ou d'une étape du plan du Stratège). */
export function guessFormat(text: string): { format: FormatKey; channel: string } {
  const t = text.toLocaleLowerCase("fr");
  const channel = /linkedin/.test(t) ? "linkedin" : /tiktok/.test(t) ? "tiktok" : /instagram|reel/.test(t) ? "instagram" : /youtube/.test(t) ? "youtube" : /e-?mail|newsletter/.test(t) ? "email" : "";
  if (/page de vente|landing/.test(t)) return { format: "sales_page", channel };
  if (/\bpub(licit[ée])?\b|annonce/.test(t)) return { format: "ad", channel };
  if (/e-?mail|newsletter|relance/.test(t)) return { format: "email", channel: channel || "email" };
  if (/accroche|hook/.test(t)) return { format: "hooks", channel };
  if (/discours|conf[ée]rence|keynote/.test(t)) return { format: "speech", channel };
  // Une vidéo courte (secondes, Reel, Short, TikTok, LinkedIn) est un script court, même si YouTube est cité.
  if (/youtube/.test(t) && !/short|reel|tiktok|linkedin|seconde|\b\d{1,2}\s?s\b/.test(t)) return { format: "youtube", channel };
  if (/vid[ée]o|reel|tiktok|short|script|film/.test(t)) return { format: "tiktok", channel };
  if (/linkedin/.test(t)) return { format: "linkedin", channel };
  return { format: "post", channel };
}

/* ── Lecture du résultat ── */

export type Block = { label: string; text: string; note?: string };
export type Delivery = { title: string; lead: Block | null; blocks: Block[] };

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") as Obj[] : []);
const strings = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

/** Champs texte d'un objet, dans l'ordre donné, en parties. */
function fields(o: Obj, spec: Array<[string, string]>): Block[] {
  return spec.map(([key, label]) => ({ label, text: str(o[key]) })).filter((b) => b.text);
}

function fromFullText(fullText: string): Delivery {
  const paras = fullText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const [first, ...rest] = paras;
  return { title: "", lead: first ? { label: "", text: first } : null, blocks: rest.map((text) => ({ label: "", text })) };
}

export function toDelivery(content: unknown, format: FormatKey, fullText = ""): Delivery {
  const c = obj(content);
  let title = "";
  let blocks: Block[] = [];

  if (list(c["hooks"]).length) {
    blocks = list(c["hooks"]).map((h, i) => ({ label: `Accroche ${i + 1}`, text: str(h["texte"]), note: [str(h["emotion_visee"]), str(h["type"]).replace(/_/g, " ")].filter(Boolean).join(" · ") }));
  } else if (list(c["sections"]).length) {
    title = str(c["titre_video"]);
    blocks = list(c["sections"]).map((s) => ({ label: [str(s["section"]), str(s["secondes"]) && `${str(s["secondes"])} s`].filter(Boolean).join(" · "), text: str(s["texte"]), note: str(s["note_realisateur"]) }));
  } else if (list(c["posts"]).length) {
    blocks = list(c["posts"]).flatMap((p, i) => {
      const n = list(c["posts"]).length > 1 ? ` · version ${i + 1}` : "";
      const tags = strings(p["hashtags"]).join(" ");
      return [
        ...fields(p, [["premiere_ligne", `Première ligne${n}`], ["accroche", `Première ligne${n}`], ["corps", "Le texte"], ["chute", "La chute"], ["insight_chute", "La chute"], ["cta", "L’appel à l’action"], ["question_cta", "La question finale"]]),
        ...(tags ? [{ label: "Hashtags", text: tags }] : []),
      ];
    });
  } else if (list(c["sequence"]).length) {
    blocks = list(c["sequence"]).map((e, i) => ({ label: `Email ${str(e["numero"]) || i + 1} · ${str(e["objet"])}`, text: [str(e["corps"]), str(e["cta"])].filter(Boolean).join("\n\n"), note: str(e["preview_text"]) }));
  } else if (list(c["publicites"]).length) {
    blocks = list(c["publicites"]).flatMap((p) => [
      { label: `Publicité ${str(p["format"])} · accroche`, text: str(p["hook_visuel"]) },
      { label: `Publicité ${str(p["format"])} · texte`, text: [str(p["texte_principal"]), str(p["cta"])].filter(Boolean).join("\n\n"), note: str(p["notes_production"]) },
    ]).filter((b) => b.text);
  } else if (list(c["angles"]).length) {
    blocks = list(c["angles"]).map((a) => ({ label: str(a["titre"]), text: str(a["hook_exemple"]), note: str(a["pourquoi_ca_marche"]) }));
  } else if (c["headline"]) {
    blocks = [
      ...fields(c, [["headline", "Le titre"], ["sous_titre", "Le sous-titre"], ["probleme", "Le problème"], ["agitation", "Ce qu’il coûte"], ["solution", "La solution"], ["preuve", "La preuve"], ["offre_detail", "L’offre"], ["garantie", "La garantie"], ["prix_et_cta", "Le prix et l’action"]]),
      ...list(c["faq"]).map((q) => ({ label: str(q["question"]), text: str(q["reponse"]) })),
      ...fields(c, [["cta_final", "Le dernier appel"]]),
    ];
  } else if (c["hook_ouverture"] || list(c["parties"]).length) {
    title = str(c["titre_video"]) || str(c["titre"]);
    blocks = [
      ...fields(c, [["hook_ouverture", "L’ouverture"], ["ouverture", "L’ouverture"], ["introduction", "L’introduction"], ["contexte", "Le contexte"]]),
      ...list(c["parties"]).map((p) => ({ label: str(p["titre"]), text: str(p["contenu"]) || str(p["texte"]), note: str(p["exemple"]) })),
      ...fields(c, [["insight_central", "L’idée centrale"], ["climax", "Le moment fort"], ["conclusion", "La conclusion"], ["derniere_phrase", "La dernière phrase"], ["cta", "L’appel à l’action"]]),
    ];
  } else if (c["hook"] || c["corps"]) {
    const corps = obj(c["corps"]);
    const screen = strings(c["texte_a_lecran"]);
    blocks = [
      ...fields(c, [["hook", "L’accroche · 0–3 s"]]),
      ...(typeof c["corps"] === "string" ? [{ label: "Le développement", text: str(c["corps"]) }] : fields(corps, [["probleme", "Le problème"], ["retournement", "Le retournement"], ["direction", "La direction"]])),
      ...fields(c, [["cta", "L’appel à l’action"]]),
      ...(screen.length ? [{ label: "Texte à l’écran", text: screen.join("\n") }] : []),
    ];
  }

  blocks = blocks.filter((b) => b.text);
  if (!blocks.length) return fromFullText(fullText);
  const [lead, ...rest] = blocks;
  return { title, lead: lead ?? null, blocks: rest };
}

/** Tout le texte, prêt à coller ailleurs. */
export function deliveryText(d: Delivery): string {
  return [d.title, ...[d.lead, ...d.blocks].filter((b): b is Block => Boolean(b)).map((b) => (b.label ? `${b.label}\n${b.text}` : b.text))].filter(Boolean).join("\n\n");
}

/** Ce que le prompteur fait défiler : uniquement les phrases à dire, sans étiquettes ni notes. */
export function spokenText(d: Delivery): string[] {
  return [d.lead, ...d.blocks].filter((b): b is Block => Boolean(b) && !/hashtag|texte à l’écran/i.test(b!.label)).map((b) => b.text);
}

/* ── Les étapes de réflexion annoncées par le moteur, dites à la première personne ── */

const STEP_PHRASES: Array<[RegExp, string]> = [
  [/intention/i, "Je comprends ce que vous voulez dire"],
  [/contexte/i, "Je relis votre audience et votre stratégie"],
  [/émotion/i, "Je choisis ce que votre audience doit ressentir"],
  [/expertise|éditorial/i, "Je puise dans mes règles d’écriture"],
  [/plan/i, "Je construis le fil du texte"],
  [/rédige/i, "J’écris"],
  [/critique/i, "Je relis mon texte d’un œil critique"],
  [/renforce|faible/i, "Je renforce les passages faibles"],
  [/invent|aucun fait/i, "Je vérifie qu’aucun fait n’est inventé"],
  [/qualit/i, "Dernière relecture"],
];

export function stepPhrase(label: string): string {
  const hit = STEP_PHRASES.find(([re]) => re.test(label));
  return hit ? hit[1] : label.replace(/^Gabriel\s+/i, "").replace(/…$/, "");
}

/* ── Serveur ── */

export type CreationRequest = {
  format: FormatKey; channel: string; tone: string; request: string;
  analysisId?: string | undefined; folderId?: string | null | undefined; persona?: string | undefined;
  strategy?: Record<string, unknown> | undefined;
};
export type CreationResult = { content: unknown; fullText: string; format: FormatKey; persona: string; draft: boolean };
export type CreationTick = { steps: string[]; draft: CreationResult | null };

export class CreditsError extends Error {
  cost: number | null;
  credits: number | null;
  constructor(cost: number | null, credits: number | null) {
    super("Crédits insuffisants.");
    this.name = "CreditsError";
    this.cost = cost;
    this.credits = credits;
  }
}

function asResult(raw: unknown, format: FormatKey, draft: boolean): CreationResult {
  const r = obj(raw);
  const said = str(r["content_type"]).toLowerCase().replace(/[-\s]/g, "_");
  const fmt = said in FORMAT_LABELS ? (said as FormatKey) : format;
  return { content: r["content"] ?? r, fullText: str(r["full_text"]), format: fmt, persona: str(obj(r["writing_brief"])["target_persona"]), draft };
}

/** Lance l'écriture (20 crédits). Renvoie l'identifiant du travail à suivre. */
export async function startCreation(req: CreationRequest): Promise<string> {
  const response = await fetch("/api/v2/agents/createur/generate", {
    method: "POST", credentials: "same-origin",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      content_type: req.format, channel: req.channel, tone: req.tone, user_request: req.request,
      ...(req.analysisId ? { analysis_id: req.analysisId } : {}),
      ...(req.folderId ? { folder_id: req.folderId } : {}),
      ...(req.persona ? { persona: { nom: req.persona } } : {}),
      ...(!req.folderId && req.strategy ? { strategy: req.strategy } : {}),
    }),
  });
  if (isLoginResponse(response)) { window.location.assign("/login"); throw new ApiError("Session expirée.", 401); }
  const body = await readPayload<Obj>(response, "Le Créateur");
  if (response.status === 402) throw new CreditsError(typeof body["cost"] === "number" ? body["cost"] : null, typeof body["credits"] === "number" ? body["credits"] : null);
  if (!response.ok || !str(body["job_id"])) throw new ApiError(str(body["message"]) || str(body["error"]) || "Le Créateur n’a pas pu démarrer.", response.status, body);
  return str(body["job_id"]);
}

/** Suit le travail jusqu'au texte final ; signale chaque nouvelle étape et le premier jet dès qu'il existe. */
export async function followCreation(jobId: string, format: FormatKey, onTick: (tick: CreationTick) => void, isCancelled: () => boolean, intervalMs = 1500): Promise<CreationResult> {
  const steps: string[] = [];
  for (let attempt = 0; attempt < 400; attempt += 1) {
    if (isCancelled()) throw new ApiError("annulé", 0);
    const s = await requestJson<Obj>(`/status/${encodeURIComponent(jobId)}`, "Le Créateur");
    const status = str(s["status"]);
    if (status === "done") return asResult(s["data"], format, false);
    if (status === "error" || status === "interrupted" || status === "not_found") throw new ApiError(str(s["error"]) || "L’écriture a échoué.", 500);
    const step = str(s["step"]);
    if (step && step !== steps[steps.length - 1]) steps.push(step);
    const draft = obj(s["partial"])["draft"];
    onTick({ steps: steps.map(stepPhrase), draft: draft ? asResult(draft, format, true) : null });
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new ApiError("L’écriture prend plus de temps que prévu. Rouvrez le Créateur dans un instant : votre dernier contenu vous y attendra.", 504);
}

/** Retouche libre (« plus court », « plus direct »…) du contenu affiché. */
export async function refineCreation(current: CreationResult, instruction: string, ids: { analysisId?: string | undefined; folderId?: string | null | undefined; strategy?: Record<string, unknown> | undefined }, tone: string): Promise<CreationResult> {
  const p = await requestJson<Obj>("/api/v2/agents/createur/refine", "La retouche", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      original_content: current.content, instruction, content_type: current.format, tone,
      ...(ids.analysisId ? { analysis_id: ids.analysisId } : {}), ...(ids.folderId ? { folder_id: ids.folderId } : {}),
      ...(!ids.folderId && ids.strategy ? { strategy: ids.strategy } : {}),
    }),
  });
  const data = obj(p["data"]);
  if (data["success"] === false) throw new ApiError("La retouche n’a pas abouti. Reformulez votre demande.", 500);
  return { ...current, content: data["content"] ?? data, fullText: str(data["full_text"]) || current.fullText, draft: false };
}

/* ── Exemple (démonstration et tests) ── */

export const demoCreation: CreationResult = {
  format: "tiktok", persona: "Léa", draft: false, fullText: "",
  content: {
    titre_video: "L’accompagnement express en 60 secondes",
    sections: [
      { section: "L’accroche", secondes: "0-3", texte: "Vous avez lu le guide. Et votre projet IA n’a pas bougé d’un pas.", note_realisateur: "Face caméra, plan serré." },
      { section: "La tension", secondes: "3-15", texte: "Le problème, ce n’est pas vous. Un guide ne répond pas à votre blocage à vous." },
      { section: "La preuve", secondes: "15-40", texte: "Alors je vous montre une vraie séance : 30 minutes, votre blocage numéro un, un plan pour ce soir.", note_realisateur: "Extrait réel d’une séance, sous-titré." },
      { section: "Le témoignage", secondes: "40-50", texte: "[Votre témoignage client, en une phrase.]" },
      { section: "L’appel à l’action", secondes: "50-60", texte: "Vous voulez débloquer votre projet en 30 minutes ? Le lien est en commentaire." },
    ],
  },
};

export const DEMO_STEPS = [
  "Je comprends ce que vous voulez dire",
  "Je relis votre audience et votre stratégie",
  "Je choisis ce que votre audience doit ressentir",
  "Je construis le fil du texte",
  "J’écris",
  "Je relis mon texte d’un œil critique",
  "Je vérifie qu’aucun fait n’est inventé",
];
