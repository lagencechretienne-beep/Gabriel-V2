/**
 * Stratège connecté au serveur : génération de la stratégie et suivi du job.
 * Aucun contenu stratégique n'est fabriqué ici : tout vient de /strategize et /status.
 */
import { ApiError, fetchJobStatus, startStrategize } from "@/lib/api";
import { adaptStrategy, type StrategyData } from "@/data/strategy-data";

export type MissingField = { field: string; label: string };

export type GenerationOutcome =
  | { kind: "result"; strategy: StrategyData; strategyId: string; raw: Record<string, unknown> }
  | { kind: "missing"; fields: MissingField[] }
  | { kind: "credits"; cost: number; balance: number | null }
  | { kind: "error"; message: string };

type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Les champs manquants arrivent tantôt en {field, label}, tantôt en simples libellés. */
export function normalizeMissing(raw: unknown): MissingField[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): MissingField => {
      if (typeof item === "string") return { field: item, label: item };
      const o = (item ?? {}) as Raw;
      const label = String(o["label"] ?? o["field"] ?? "").trim();
      return { field: String(o["field"] ?? label), label };
    })
    .filter((f) => f.label);
}

export type GenerationOptions = {
  analysisId: string;
  /** Espace de travail de l'analyse : c'est lui qui relie la stratégie au Créateur. */
  folderId?: string | null;
  /** Contexte recueilli par l'entretien (updated_context). Absent = profil business déjà enregistré. */
  context: Record<string, unknown> | null;
  onProgress: (state: { progress: number; step: string }) => void;
  isCancelled: () => boolean;
  pollMs?: number;
  maxAttempts?: number;
};

export async function generateStrategy(options: GenerationOptions): Promise<GenerationOutcome> {
  const { analysisId, folderId, context, onProgress, isCancelled, pollMs = 3000, maxAttempts = 160 } = options;
  const base = analysisId
    ? { analysis_id: analysisId, ...(context && Object.keys(context).length ? { brain_profile: context } : {}) }
    : { context: context ?? {}, psycho_summary: "" };
  const body = { ...base, ...(folderId ? { folder_id: folderId } : {}) };

  let started;
  try {
    started = await startStrategize(body);
  } catch (cause) {
    return { kind: "error", message: cause instanceof Error ? cause.message : "Erreur réseau. Réessayez." };
  }
  const { status, body: reply } = started;

  if (status === 402 || reply["error"] === "credits_insufficient") {
    const cost = Number(reply["cost"]);
    const balance = reply["credits"];
    return { kind: "credits", cost: Number.isFinite(cost) ? cost : 0, balance: typeof balance === "number" ? balance : null };
  }
  const missing = normalizeMissing(reply["missing_fields"]);
  if (missing.length) return { kind: "missing", fields: missing };
  if (typeof reply["error"] === "string" && reply["error"]) return { kind: "error", message: String(reply["error"]) };

  // Flux sans analyse : la stratégie revient directement.
  if (reply["success"] && !reply["job_id"]) {
    const strategyId = String(reply["strategy_id"] ?? "");
    return { kind: "result", strategy: adaptStrategy(strategyId, reply), strategyId, raw: reply };
  }

  const jobId = String(reply["job_id"] ?? "");
  if (!jobId) return { kind: "error", message: "Réponse inattendue du serveur." };

  const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
  let failures = 0;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    await sleep(pollMs);
    if (isCancelled()) return { kind: "error", message: "Génération annulée." };
    let job;
    try {
      job = await fetchJobStatus(jobId);
      failures = 0;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) return { kind: "error", message: "Session expirée." };
      failures += 1;
      if (failures >= 8) return { kind: "error", message: "La connexion au serveur est perdue. Relancez la génération." };
      continue;
    }
    if (job.status === "done") {
      // Le résultat n'est renvoyé qu'une fois : on le garde immédiatement.
      const data = (job.data ?? {}) as Raw;
      const raw = ((data["data"] as Raw | undefined)?.["strategie"] ?? data) as Record<string, unknown>;
      const strategyId = String(data["strategy_id"] ?? (data["data"] as Raw | undefined)?.["strategy_id"] ?? "");
      return { kind: "result", strategy: adaptStrategy(strategyId, raw), strategyId, raw };
    }
    if (["error", "interrupted", "not_found"].includes(job.status)) {
      return { kind: "error", message: job.error || "La génération a été interrompue." };
    }
    const server = typeof job.progress === "number" && job.progress > 0 ? job.progress : null;
    onProgress({ progress: Math.min(95, server ?? Math.round(((attempt + 1) / maxAttempts) * 100)), step: job.step ?? "" });
  }
  return { kind: "error", message: "La génération prend plus de temps que prévu." };
}
