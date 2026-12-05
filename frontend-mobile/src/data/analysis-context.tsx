import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { demoAnalysis, demoHistoryEntries, EMPTY_ANALYSIS, type AnalysisData, type HistoryEntry } from "@/data/analysis-data";
import { adaptAnalysis, adaptHistory } from "@/lib/adapters";
import { adaptStrategy, type StrategyData } from "@/data/strategy-data";
import { ApiError, createWorkspace, fetchAnalysis, fetchCredits, fetchWorkspaces, fetchHistory, fetchJobStatus, launchAnalysis, readBootstrap, type Bootstrap } from "@/lib/api";
import { videoIdFromUrl } from "@/lib/youtube-id";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

/* ── Lancement d'une analyse ── */
export const POLL_MS = 3000;
const ANALYSIS_MAX_WAIT_MS = 20 * 60 * 1000;
const ANALYSIS_EXPECTED_MS = 4 * 60 * 1000;
const MAX_NETWORK_FAILURES = 8;
const PENDING_KEY = "gabriel_mobile_pending_analysis";

export type LaunchState = {
  /** idle : rien en cours · starting : lecture des commentaires · running : analyse en cours · done · error */
  status: "idle" | "starting" | "running" | "done" | "error";
  url: string;
  videoId: string;
  /** Étape annoncée par le serveur (texte réel). */
  step: string;
  /** Avancement réel annoncé par le serveur (0 à 100) ; estimé d'après le temps seulement s'il n'en envoie pas. */
  progress: number;
  /** Vrai dès que des résultats partiels sont affichables pendant que l'analyse continue. */
  partial: boolean;
  error: string;
  /** Cause de l'erreur : permet d'orienter vers les tarifs. */
  errorCode: "" | "credits" | "limit" | "other";
  credits: { cost: number; balance: number | null } | null;
};

export const IDLE_LAUNCH: LaunchState = { status: "idle", url: "", videoId: "", step: "", progress: 0, partial: false, error: "", errorCode: "", credits: null };

export type AnalysisStore = {
  /** `demo` : exemples (tests, démonstration). `live` : vraies données du back-end. */
  mode: "demo" | "live";
  data: AnalysisData;
  status: LoadStatus;
  error: string;
  entries: HistoryEntry[];
  entriesStatus: LoadStatus;
  user: Bootstrap["user"];
  openAnalysis: (id: string) => Promise<boolean>;
  refreshHistory: () => Promise<void>;
  launch: LaunchState;
  startAnalysis: (url: string) => Promise<void>;
  dismissLaunch: () => void;
  /** Stratégie déjà enregistrée pour l'analyse ouverte (null si elle n'existe pas encore). */
  /** Intervalle de suivi des jobs (millisecondes). */
  pollMs: number;
  /** Solde de crédits (null tant qu'il n'est pas connu). */
  /** Espace de travail de l'analyse ouverte (null si inconnu). */
  folderIdFor: (analysisId: string) => Promise<string | null>;
  credits: number | null;
  refreshCredits: () => Promise<void>;
  strategyData: StrategyData | null;
  /** La stratégie telle que le serveur l'a rendue : le Créateur la reçoit quand l'analyse n'a pas d'espace de travail. */
  strategyRaw: Record<string, unknown> | null;
  rememberStrategy: (raw: Record<string, unknown>, strategy: StrategyData) => void;
};

const demoStore: AnalysisStore = {
  mode: "demo",
  data: demoAnalysis,
  status: "ready",
  error: "",
  entries: demoHistoryEntries,
  entriesStatus: "ready",
  user: null,
  openAnalysis: async () => true,
  refreshHistory: async () => {},
  launch: IDLE_LAUNCH,
  startAnalysis: async () => {},
  dismissLaunch: () => {},
  pollMs: POLL_MS,
  folderIdFor: async () => null,
  credits: null,
  refreshCredits: async () => {},
  strategyData: null,
  strategyRaw: null,
  rememberStrategy: () => {},
};

const AnalysisContext = createContext<AnalysisStore>(demoStore);

/** Lit les données de l'analyse affichée (exemples hors du fournisseur réel, comme en test). */
export function useAnalysisStore(): AnalysisStore {
  return useContext(AnalysisContext);
}
export function useAnalysisData(): AnalysisData {
  return useContext(AnalysisContext).data;
}

/** Fournisseur réel : historique et analyses viennent du back-end, jamais d'exemples. */
export function LiveAnalysisProvider({ children, pollMs = POLL_MS }: { children: ReactNode; pollMs?: number }) {
  const [data, setData] = useState<AnalysisData>(EMPTY_ANALYSIS);
  const [status, setStatus] = useState<LoadStatus>("idle");
  const [error, setError] = useState("");
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [entriesStatus, setEntriesStatus] = useState<LoadStatus>("loading");
  const user = useMemo(() => readBootstrap().user, []);
  const [launch, setLaunch] = useState<LaunchState>(IDLE_LAUNCH);
  const [strategyData, setStrategyData] = useState<StrategyData | null>(null);
  const [strategyRaw, setStrategyRaw] = useState<Record<string, unknown> | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const alive = useRef(true);
  const folders = useRef<Record<string, string>>({});
  const requestId = useRef(0);
  const launchId = useRef(0);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  /** Retrouve l'espace de travail d'une analyse (créé au lancement, ou déjà présent côté serveur). */
  const folderIdFor = useCallback(async (analysisId: string): Promise<string | null> => {
    if (!analysisId) return null;
    const known = folders.current[analysisId];
    if (known) return known;
    const found = (await fetchWorkspaces()).find((w) => w.analysis_id === analysisId);
    if (found?.folder_id) folders.current[analysisId] = found.folder_id;
    return found?.folder_id ?? null;
  }, []);

  const refreshCredits = useCallback(async () => {
    const value = await fetchCredits();
    if (alive.current && value !== null) setCredits(value);
  }, []);

  useEffect(() => { void refreshCredits(); }, [refreshCredits]);

  const refreshHistory = useCallback(async () => {
    setEntriesStatus("loading");
    try {
      const items = await fetchHistory();
      if (!alive.current) return;
      setEntries(adaptHistory(items));
      setEntriesStatus("ready");
    } catch {
      if (alive.current) setEntriesStatus("error");
    }
  }, []);

  useEffect(() => { void refreshHistory(); }, [refreshHistory]);

  const openAnalysis = useCallback(async (id: string) => {
    const mine = ++requestId.current;
    setStatus("loading");
    setError("");
    try {
      const { analysis_id, full_result, strategy } = await fetchAnalysis(id);
      if (!alive.current || mine !== requestId.current) return false;
      setData(adaptAnalysis(analysis_id, full_result));
      setStrategyData(strategy ? adaptStrategy(analysis_id, strategy) : null);
      setStrategyRaw(strategy ?? null);
      setStatus("ready");
      return true;
    } catch (cause) {
      if (!alive.current || mine !== requestId.current) return false;
      setError(cause instanceof Error ? cause.message : "Impossible d’ouvrir cette analyse.");
      setStatus("error");
      return false;
    }
  }, []);


  const clearPending = () => { try { window.localStorage.removeItem(PENDING_KEY); } catch { /* navigation privée */ } };

  /** Suit un job jusqu'au résultat. Les résultats partiels s'affichent dès qu'ils arrivent. */
  const followJob = useCallback(async (jobId: string, startedAt: number, mine: number, url: string) => {
    let failures = 0;
    const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
    while (Date.now() - startedAt < ANALYSIS_MAX_WAIT_MS) {
      await sleep(pollMs);
      if (!alive.current || mine !== launchId.current) return;
      let status;
      try {
        status = await fetchJobStatus(jobId);
        failures = 0;
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 401) return;
        failures += 1;
        if (failures >= MAX_NETWORK_FAILURES) throw new Error("La connexion au serveur est perdue. Relancez l’analyse.");
        continue;
      }
      if (status.status === "done" && status.data) {
        const full = status.data as Record<string, unknown>;
        setData(adaptAnalysis(String(full["analysis_id"] ?? jobId), full));
        setStrategyData(null);
        setStrategyRaw(null);
        setStatus("ready");
        clearPending();
        setLaunch((current) => ({ ...current, status: "done", progress: 100, partial: false }));
        void refreshHistory();
        void refreshCredits();
        return;
      }
      if (["error", "interrupted", "not_found"].includes(status.status)) {
        throw new Error(status.error || "L’analyse a été interrompue.");
      }
      const part = (status.partial ?? {}) as Record<string, unknown>;
      let hasPartial = false;
      if (part["dashboard"]) {
        const merged: Record<string, unknown> = {
          ...(part["dashboard"] as Record<string, unknown>),
          ...((part["interpretation"] as Record<string, unknown> | undefined) ?? {}),
          ...(Array.isArray(part["personas"]) ? { personas: part["personas"] } : {}),
        };
        setData(adaptAnalysis(String(merged["analysis_id"] ?? jobId), merged));
        setStatus("ready");
        hasPartial = true;
      }
      // Avancement réel du serveur (étapes nlp, scoring, rag, llm…) ; l'estimation de temps ne sert que s'il manque.
      const serverProgress = typeof status.progress === "number" && status.progress > 0 ? status.progress : null;
      const estimated = Math.min(95, Math.round(((Date.now() - startedAt) / ANALYSIS_EXPECTED_MS) * 100));
      setLaunch((current) => ({
        ...current, status: "running", url, videoId: videoIdFromUrl(url),
        step: status.step ?? current.step,
        progress: Math.max(current.progress, Math.min(99, serverProgress ?? estimated)),
        partial: hasPartial || current.partial,
      }));
    }
    throw new Error("L’analyse prend plus de temps que prévu. Retrouvez-la dans votre historique dans quelques minutes.");
  }, [pollMs, refreshHistory, refreshCredits]);

  const failLaunch = useCallback((cause: unknown, mine: number) => {
    if (!alive.current || mine !== launchId.current) return;
    clearPending();
    if (cause instanceof ApiError && cause.status === 402) {
      const cost = Number(cause.payload["cost"]);
      const balance = cause.payload["credits"];
      setLaunch((current) => ({
        ...current, status: "error", errorCode: "credits",
        credits: { cost: Number.isFinite(cost) ? cost : 0, balance: typeof balance === "number" ? balance : null },
        error: Number.isFinite(cost) && cost > 0
          ? `Il vous faut ${cost} crédits pour une analyse${typeof balance === "number" ? ` — il vous en reste ${balance}` : ""}.`
          : "Vos crédits sont insuffisants pour lancer une analyse.",
      }));
      return;
    }
    if (cause instanceof ApiError && cause.status === 403 && cause.payload["error"] === "limit_reached") {
      setLaunch((current) => ({ ...current, status: "error", errorCode: "limit", error: "Vous avez atteint la limite d’analyses de votre offre." }));
      return;
    }
    setLaunch((current) => ({ ...current, status: "error", errorCode: "other", error: cause instanceof Error ? cause.message : "Une erreur est survenue." }));
  }, []);

  const startAnalysis = useCallback(async (url: string) => {
    const mine = ++launchId.current;
    setLaunch({ ...IDLE_LAUNCH, status: "starting", url, videoId: videoIdFromUrl(url), step: "collecte" });
    try {
      let folderId: string | undefined;
      try { folderId = await createWorkspace("Nouvelle analyse"); } catch { folderId = undefined; } // sans espace, l'analyse reste valable ; seul le lien avec le Créateur manque
      const { job_id, analysis_id } = await launchAnalysis(url, folderId);
      if (folderId && analysis_id) folders.current[analysis_id] = folderId;
      if (!alive.current || mine !== launchId.current) return;
      const startedAt = Date.now();
      try { window.localStorage.setItem(PENDING_KEY, JSON.stringify({ id: job_id, url, t0: startedAt })); } catch { /* navigation privée */ }
      setLaunch((current) => ({ ...current, status: "running" }));
      await followJob(job_id, startedAt, mine, url);
    } catch (cause) {
      failLaunch(cause, mine);
    }
  }, [followJob, failLaunch]);

  const dismissLaunch = useCallback(() => {
    launchId.current += 1;
    clearPending();
    setLaunch(IDLE_LAUNCH);
  }, []);

  // Reprise après rechargement de la page : le serveur garde le job en base.
  useEffect(() => {
    let stored: { id?: string; url?: string; t0?: number } | null = null;
    try { stored = JSON.parse(window.localStorage.getItem(PENDING_KEY) || "null"); } catch { stored = null; }
    if (!stored?.id || !stored.t0 || Date.now() - stored.t0 > ANALYSIS_MAX_WAIT_MS) { clearPending(); return; }
    const mine = ++launchId.current;
    const url = stored.url ?? "";
    setLaunch({ ...IDLE_LAUNCH, status: "running", url, videoId: videoIdFromUrl(url), step: "reprise" });
    followJob(stored.id, stored.t0, mine, url).catch((cause) => failLaunch(cause, mine));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rememberStrategy = useCallback((raw: Record<string, unknown>, strategy: StrategyData) => { setStrategyData(strategy); setStrategyRaw(raw); void refreshCredits(); }, [refreshCredits]);

  const store = useMemo<AnalysisStore>(
    () => ({ mode: "live", data, status, error, entries, entriesStatus, user, openAnalysis, refreshHistory, launch, startAnalysis, dismissLaunch, pollMs, folderIdFor, credits, refreshCredits, strategyData, strategyRaw, rememberStrategy }),
    [data, status, error, entries, entriesStatus, user, openAnalysis, refreshHistory, launch, startAnalysis, dismissLaunch, pollMs, folderIdFor, credits, refreshCredits, strategyData, strategyRaw, rememberStrategy],
  );
  return <AnalysisContext.Provider value={store}>{children}</AnalysisContext.Provider>;
}
