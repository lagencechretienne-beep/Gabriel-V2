/**
 * Accès au back-end de Gabriel (même origine que la page, cookie de session).
 * Même contrat de transport que la version ordinateur (frontend-react/.../api-client.js) :
 * une redirection vers /login ou un 401 n'est jamais lu comme du JSON.
 */
export class ApiError extends Error {
  status: number;
  /** Corps de la réponse d'erreur du serveur (ex. { error: "credits_insufficient", cost, credits }). */
  payload: Record<string, unknown>;
  constructor(message: string, status: number, payload: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export function isLoginResponse(response: Response): boolean {
  if (response.status === 401) return true;
  try {
    return response.redirected && new URL(response.url, window.location.origin).pathname === "/login";
  } catch {
    return false;
  }
}

export async function readPayload<T = unknown>(response: Response, service: string): Promise<T> {
  const raw = await response.text();
  try {
    return (raw ? JSON.parse(raw) : {}) as T;
  } catch {
    const status = response.status ? ` (HTTP ${response.status})` : "";
    throw new ApiError(`${service} a renvoyé une réponse invalide${status}.`, response.status);
  }
}

export async function requestJson<T = unknown>(url: string, service: string, options: RequestInit = {}): Promise<T> {
  const { headers, ...rest } = options;
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: { Accept: "application/json", ...(headers as Record<string, string> | undefined) },
    ...rest,
  });
  if (isLoginResponse(response)) {
    window.location.assign("/login");
    throw new ApiError("Session expirée.", 401);
  }
  const payload = await readPayload<T>(response, service);
  if (!response.ok) {
    const body = (payload ?? {}) as Record<string, unknown>;
    const message = typeof body["error"] === "string" && body["error"] ? String(body["error"]) : `${service} a échoué (HTTP ${response.status}).`;
    throw new ApiError(message, response.status, body);
  }
  return payload;
}

/* ── Psychologue : historique et résultat d'une analyse ── */

export type HistoryItem = {
  analysis_id: string;
  created_at?: string;
  has_strategy?: boolean;
  nb_commentaires?: number;
  source?: string;
  title?: string;
};

export async function fetchHistory(): Promise<HistoryItem[]> {
  const payload = await requestJson<HistoryItem[] | { history?: HistoryItem[] }>("/history", "L’historique");
  const list = Array.isArray(payload) ? payload : Array.isArray(payload?.history) ? payload.history : [];
  return list.filter((item) => item && item.analysis_id);
}

export async function fetchAnalysis(id: string): Promise<{ analysis_id: string; full_result: Record<string, unknown>; strategy: Record<string, unknown> | null }> {
  const payload = await requestJson<{ analysis_id?: string; full_result?: Record<string, unknown>; strategie_result?: Record<string, unknown> | null }>(
    `/history/${encodeURIComponent(id)}/load`,
    "L’analyse",
  );
  if (!payload.full_result) throw new ApiError("Cette analyse est introuvable.", 404);
  const strategy = payload.strategie_result && Object.keys(payload.strategie_result).length > 0 ? payload.strategie_result : null;
  return { analysis_id: payload.analysis_id || id, full_result: payload.full_result, strategy };
}

/* ── Psychologue : lancer une analyse et suivre son avancement ── */

export type JobStatus = {
  status: "running" | "done" | "error" | "interrupted" | "not_found" | string;
  step?: string;
  /** Avancement réel annoncé par le serveur (0 à 100), par étape du pipeline. */
  progress?: number;
  error?: string;
  data?: Record<string, unknown>;
  partial?: Record<string, unknown>;
};

/** Lance l'analyse d'une vidéo YouTube. Les contrôles de crédits et de quota sont faits par le serveur. */
export async function launchAnalysis(url: string, folderId?: string): Promise<{ job_id: string; analysis_id?: string }> {
  const payload = await requestJson<{ job_id?: string; analysis_id?: string; error?: string }>("/analyze", "Le lancement de l’analyse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source: "youtube", content: url, ...(folderId ? { folder_id: folderId } : {}) }),
  });
  if (!payload.job_id) throw new ApiError(payload.error || "Le lancement a échoué.", 500, payload as Record<string, unknown>);
  return { job_id: payload.job_id, ...(payload.analysis_id ? { analysis_id: payload.analysis_id } : {}) };
}

/**
 * Avancement d'un job. Le serveur répond « done » UNE seule fois (le résultat est ensuite consommé) :
 * l'appelant doit garder le résultat dès qu'il le reçoit. Un job inconnu (404) est un état, pas une exception.
 */
export async function fetchJobStatus(jobId: string): Promise<JobStatus> {
  const response = await fetch(`/status/${encodeURIComponent(jobId)}`, { credentials: "same-origin", headers: { Accept: "application/json" } });
  if (isLoginResponse(response)) {
    window.location.assign("/login");
    throw new ApiError("Session expirée.", 401);
  }
  return readPayload<JobStatus>(response, "Le suivi de l’analyse");
}

/* ── Stratège : entretien, génération, stratégie enregistrée, voix ── */

export type InterviewMessageRaw = { role?: string; content?: string; observation?: string; strategic_observation?: string };
export type ReplyRaw = { display_text?: string; speech_text?: string; strategic_observation?: string; speech_profile?: { pace?: string } };
export type InterviewPayload = {
  messages?: InterviewMessageRaw[];
  reply?: ReplyRaw | string;
  context_progress?: { understood?: string[]; remaining?: string[] } | null;
  current_dimension?: string;
  is_ready?: boolean;
  updated_context?: Record<string, unknown>;
  error?: string;
};

/** Reprend (ou démarre) l'entretien stratégique de l'utilisateur. */
export function fetchBusinessContext(analysisId?: string): Promise<InterviewPayload> {
  const query = analysisId ? `?analysis_id=${encodeURIComponent(analysisId)}` : "";
  return requestJson<InterviewPayload>(`/business-context${query}`, "L’entretien stratégique");
}

/** Envoie une réponse au Stratège. Le serveur extrait les faits ; l'interface n'en déduit aucun. */
export function sendContextMessage(message: string, analysisId?: string): Promise<InterviewPayload> {
  return requestJson<InterviewPayload>("/context-chat", "L’entretien stratégique", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // L'analyse liée est relue par le serveur (avec contrôle de propriété) : le Stratège confronte vos réponses à votre audience.
    body: JSON.stringify({ message, ...(analysisId ? { analysis_id: analysisId } : {}) }),
  });
}

/** Transcrit un enregistrement vocal (ElevenLabs, côté serveur). Lève une erreur lisible en cas d'échec. */
export async function transcribeAudio(audio: Blob): Promise<string> {
  const form = new FormData();
  const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
  form.append("audio", audio, `reponse.${ext}`);
  const response = await fetch("/voice/transcribe", { method: "POST", credentials: "same-origin", body: form });
  const payload = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok) throw new ApiError(payload.error || "La transcription a échoué.", response.status);
  return String(payload.text ?? "").trim();
}

export type StrategizeBody = { folder_id?: string; analysis_id?: string; brain_profile?: Record<string, unknown>; context?: Record<string, unknown>; psycho_summary?: string };
export type StrategizeOutcome = { status: number; body: Record<string, unknown> };

/** Lance la stratégie (50 crédits). Les refus métier (crédits, profil incomplet) sont rendus tels quels, pas levés. */
export async function startStrategize(body: StrategizeBody): Promise<StrategizeOutcome> {
  const response = await fetch("/strategize", {
    method: "POST", credentials: "same-origin",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (isLoginResponse(response)) {
    window.location.assign("/login");
    throw new ApiError("Session expirée.", 401);
  }
  const parsed = await readPayload<Record<string, unknown>>(response, "La génération de la stratégie");
  return { status: response.status, body: parsed };
}

export async function fetchStrategy(id: string): Promise<{ strategy_id: string; strategy_result: Record<string, unknown> }> {
  const payload = await requestJson<{ strategy_result?: Record<string, unknown> }>(`/strategies/${encodeURIComponent(id)}`, "La stratégie");
  if (!payload.strategy_result) throw new ApiError("Cette stratégie est introuvable.", 404);
  return { strategy_id: id, strategy_result: payload.strategy_result };
}

export type Voice = { id: string; label: string };

export async function fetchVoices(): Promise<Voice[]> {
  try {
    const payload = await requestJson<{ voices?: Voice[]; available?: boolean }>("/voice/voices", "Les voix");
    return payload.available && Array.isArray(payload.voices) ? payload.voices : [];
  } catch {
    return [];
  }
}

/** Synthèse vocale de Gabriel (ElevenLabs). Renvoie null si indisponible : le mode vocal reste silencieux. */
export async function requestSpeech(text: string, voiceId?: string, pace?: string): Promise<Blob | null> {
  try {
    const response = await fetch("/voice/speak", {
      method: "POST", credentials: "same-origin",
      headers: { Accept: "audio/*", "Content-Type": "application/json" },
      body: JSON.stringify({ text, ...(voiceId ? { voice_id: voiceId } : {}), ...(pace ? { pace } : {}) }),
    });
    if (!response.ok) return null;
    return await response.blob();
  } catch {
    return null;
  }
}

/* ── Espaces de travail : le Créateur lit le contexte (analyse, stratégie) à travers eux ── */

export type Workspace = {
  folder_id: string; title?: string; analysis_id?: string; strategy_id?: string;
  creator_output_id?: string; objective?: string; status?: string; source_summary?: string; created_at?: string; updated_at?: string;
};

export async function createWorkspace(title: string): Promise<string> {
  const p = await requestJson<{ workspace?: Workspace }>("/api/v2/workspaces", "L’espace de travail", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, folder_type: "workspace" }),
  });
  if (!p.workspace?.folder_id) throw new ApiError("Impossible de créer l’espace de travail.", 500);
  return p.workspace.folder_id;
}

export async function fetchWorkspaces(): Promise<Workspace[]> {
  try {
    const p = await requestJson<{ workspaces?: Workspace[] }>("/api/v2/bootstrap", "Vos espaces");
    return Array.isArray(p.workspaces) ? p.workspaces : [];
  } catch {
    return [];
  }
}

/* ── Compte : crédits, offre, profil business, paiement, suppression ── */

export async function fetchCredits(): Promise<number | null> {
  try {
    const payload = await requestJson<{ credits?: number }>("/credits", "Vos crédits");
    return typeof payload.credits === "number" ? payload.credits : null;
  } catch {
    return null;
  }
}

export type Usage = { plan: string; used: number; limit: number | null };

export async function fetchUsage(): Promise<Usage | null> {
  try {
    const p = await requestJson<{ plan?: string; used?: number; limit?: number | null }>("/usage", "Votre consommation");
    return { plan: p.plan || "free", used: Number(p.used ?? 0), limit: p.limit ? Number(p.limit) : null };
  } catch {
    return null;
  }
}

export type BusinessProfile = Record<string, string>;

export async function fetchProfile(): Promise<BusinessProfile> {
  const p = await requestJson<Record<string, unknown>>("/profil/data", "Votre profil");
  return Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => typeof v === "string")) as BusinessProfile;
}

export async function saveProfile(values: BusinessProfile): Promise<boolean> {
  try {
    const p = await requestJson<{ success?: boolean }>("/profil", "Votre profil", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
    });
    return Boolean(p.success);
  } catch {
    return false;
  }
}

/** Ouvre une session de paiement Stripe : renvoie l'adresse vers laquelle rediriger. */
export async function createCheckout(plan: string): Promise<string> {
  const p = await requestJson<{ url?: string; error?: string }>("/stripe/checkout", "Le paiement", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }),
  });
  if (!p.url) throw new ApiError(p.error || "Erreur lors du paiement. Réessayez.", 500);
  return p.url;
}

export async function deleteAccount(confirmEmail: string): Promise<void> {
  await requestJson("/account/delete", "La suppression du compte", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm_email: confirmEmail }),
  });
}

/* ── Données de départ injectées par la page Flask ── */

export type Bootstrap = { user: { name: string; email: string } | null };

export function readBootstrap(): Bootstrap {
  const raw = (window as unknown as { __GABRIEL_V2__?: { user?: { name?: string; email?: string } } }).__GABRIEL_V2__;
  const user = raw?.user && (raw.user.name || raw.user.email) ? { name: raw.user.name ?? "", email: raw.user.email ?? "" } : null;
  return { user };
}
