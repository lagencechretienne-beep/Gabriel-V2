import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { NightGlows } from "@/components/immersive/Immersive";
import { ArrowRight, ArrowUp, Check, ChevronDown, Copy, Download, LayoutTemplate, Mail, Megaphone, Minus, Newspaper, Pause, PenLine, Play, Plus, Quote, ScrollText, Video, X } from "lucide-react";
import { requestSpeech } from "@/lib/api";
import {
  CreditsError, DEMO_STEPS, FORMATS, FORMAT_LABELS, SPOKEN_FORMATS, TONES, deliveryText, demoCreation, followCreation, guessFormat,
  refineCreation, spokenText, startCreation, toDelivery, type CreationRequest, type CreationResult, type FormatKey,
} from "@/lib/creator";
import { cn } from "@/lib/utils";

type Stage = "start" | "thinking" | "result" | "error";
type Failure = { message: string; credits: boolean };

export type CreatorProps = {
  live: boolean;
  /** Ce que la stratégie recommande d'écrire en premier (ou l'étape du plan choisie avec « Écrire ça »). */
  suggestion?: string | undefined;
  personas?: string[] | undefined;
  /** Portrait de chaque persona (par nom), pour montrer à qui Gabriel écrit. */
  faces?: Record<string, string> | undefined;
  analysisId?: string | undefined;
  folderId?: (() => Promise<string | null>) | undefined;
  /** Stratège sans espace de travail : la stratégie est transmise telle quelle au moteur. */
  strategy?: Record<string, unknown> | null | undefined;
  /** Analyse pour laquelle on écrit (affichée : l'accueil peut garder une analyse précédente en mémoire). */
  analysisTitle?: string | undefined;
  /** Dernier contenu écrit pour cette analyse : on peut le rouvrir sans repayer. */
  lastJob?: string | null | undefined;
  /** Ouvrir directement ce dernier contenu (« Ouvrir » depuis un Espace). */
  openLast?: boolean | undefined;
  onJob?: ((jobId: string) => void) | undefined;
  onSpent?: (() => void) | undefined;
};

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function CreatorExperience({ live, suggestion = "", personas = [], faces = {}, analysisId, folderId, strategy, analysisTitle, lastJob, openLast = false, onJob, onSpent }: CreatorProps) {
  const [stage, setStage] = useState<Stage>("start");
  const [steps, setSteps] = useState<string[]>([]);
  const [result, setResult] = useState<CreationResult | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [request, setRequest] = useState<CreationRequest | null>(null);
  const [draft, setDraft] = useState("");
  const [tone, setTone] = useState<string>(TONES[0].key);
  const [persona, setPersona] = useState(personas[0] ?? "");
  const [refining, setRefining] = useState(false);
  const [toast, setToast] = useState("");
  const [prompter, setPrompter] = useState(false);
  const run = useRef(0);

  useEffect(() => () => { run.current += 1; window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(""), 1800); return () => window.clearTimeout(t); }, [toast]);

  const write = async (text: string, format?: FormatKey, overrides: { tone?: string; persona?: string } = {}) => {
    const guessed = guessFormat(text);
    const fmt = format ?? guessed.format;
    const req: CreationRequest = {
      // Le réseau nommé dans la demande (« vidéo LinkedIn ») passe avant celui du format par défaut.
      format: fmt, channel: guessed.channel || FORMATS.find((f) => f.key === fmt)?.channel || "", tone: overrides.tone ?? tone,
      request: text, analysisId, persona: (overrides.persona ?? persona) || undefined,
    };
    const id = ++run.current;
    const cancelled = () => run.current !== id;
    setRequest(req); setSteps([]); setResult(null); setFailure(null); setStage("thinking");

    if (!live) {
      DEMO_STEPS.forEach((_, i) => window.setTimeout(() => { if (!cancelled()) setSteps(DEMO_STEPS.slice(0, i + 1)); }, i * 1100));
      window.setTimeout(() => { if (!cancelled()) { setResult({ ...demoCreation, persona: req.persona || demoCreation.persona }); setStage("result"); } }, DEMO_STEPS.length * 1100 + 300);
      return;
    }
    try {
      req.folderId = folderId ? await folderId() : null;
      if (!req.folderId && strategy) req.strategy = strategy;
      const job = await startCreation(req);
      onJob?.(job);
      onSpent?.();
      const final = await followCreation(job, fmt, (tick) => {
        if (cancelled()) return;
        setSteps(tick.steps);
        if (tick.draft) { setResult(tick.draft); setStage("result"); }
      }, cancelled);
      if (cancelled()) return;
      setResult(final); setStage("result");
    } catch (error) {
      if (cancelled()) return;
      setFailure(error instanceof CreditsError
        ? { message: `Il faut ${error.cost ?? 20} crédits pour écrire ce contenu${error.credits !== null ? ` ; il vous en reste ${error.credits}` : ""}.`, credits: true }
        : { message: error instanceof Error ? error.message : "L’écriture a échoué.", credits: false });
      setStage("error");
    }
  };

  const refine = async (instruction: string) => {
    if (!result || !instruction.trim()) return;
    setRefining(true);
    try {
      if (live) setResult(await refineCreation(result, instruction, { analysisId, folderId: request?.folderId, strategy: request?.strategy }, request?.tone ?? tone));
      else { await new Promise((r) => setTimeout(r, 1200)); setToast("Exemple : la retouche n’est pas appliquée en démonstration"); }
    } catch (error) {
      setToast(error instanceof Error ? error.message : "La retouche a échoué");
    } finally { setRefining(false); }
  };

  /** Relit un contenu déjà écrit (ou encore en cours) sur le serveur, sans le repayer. */
  const reopen = async (jobId: string) => {
    const id = ++run.current;
    const cancelled = () => run.current !== id;
    const req: CreationRequest = { format: "post", channel: "", tone, request: "", analysisId, persona: persona || undefined };
    setRequest(req); setSteps([]); setResult(null); setFailure(null); setStage("thinking");
    try {
      const final = await followCreation(jobId, req.format, (tick) => {
        if (cancelled()) return;
        setSteps(tick.steps);
        if (tick.draft) { setRequest({ ...req, format: tick.draft.format }); setResult(tick.draft); setStage("result"); }
      }, cancelled);
      if (cancelled()) return;
      setRequest({ ...req, format: final.format }); setResult(final); setStage("result");
    } catch (error) {
      if (cancelled()) return;
      setFailure({ message: error instanceof Error && error.message !== "annulé" ? error.message : "Ce contenu n’est plus disponible.", credits: false });
      setStage("error");
    }
  };

  useEffect(() => {
    if (live && openLast && lastJob) void reopen(lastJob);
    // Ouverture unique, à l'arrivée sur la page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restart = () => { run.current += 1; setStage("start"); setResult(null); setSteps([]); };

  return (
    <div className="creator mx-auto max-w-[620px]">
      {stage === "start" && <StartScreen live={live} suggestion={suggestion} draft={draft} onDraft={setDraft} onWrite={(t, f) => void write(t, f)}
        context={!live ? "Exemple : j’écris pour votre audience, avec votre stratégie." : analysisId ? (strategy || suggestion ? "J’écris pour votre audience, avec votre stratégie." : "J’écris pour votre audience, à partir de votre demande.") : "Choisissez un format. Pour un texte taillé pour votre audience, analysez-la d’abord avec le Psychologue."}
        forWhom={live && analysisId ? analysisTitle : undefined}
        faceList={Object.values(faces).slice(0, 3)}
        onReopen={live && lastJob ? () => void reopen(lastJob) : undefined} />}
      {stage === "thinking" && <Thinking steps={steps} persona={request?.persona} face={request?.persona ? faces[request.persona] : undefined} />}
      {stage === "result" && result && request && (
        <Result
          result={result} request={request} steps={steps} live={live} refining={refining}
          tone={tone} persona={persona} personas={personas}
          onRewrite={(next) => { if (next.tone) setTone(next.tone); if (next.persona !== undefined) setPersona(next.persona); void write(request.request, request.format, next); }}
          onRefine={(i) => void refine(i)} onToast={setToast} onPrompter={() => setPrompter(true)} onRestart={restart}
        />
      )}
      {stage === "error" && failure && (
        <div className="settle flex min-h-[60dvh] flex-col justify-center gap-4">
          <p className="text-[20px] font-medium leading-snug tracking-[-0.02em]">{failure.message}</p>
          {failure.credits
            ? <a href="/tarifs" className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">Voir les tarifs<ArrowRight size={16} /></a>
            : request && <button type="button" onClick={() => void write(request.request, request.format)} className="h-11 w-fit rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">Réessayer</button>}
          <button type="button" onClick={restart} className="min-h-11 w-fit text-sm text-muted-foreground">Écrire autre chose</button>
        </div>
      )}
      {prompter && result && <Prompter lines={spokenText(toDelivery(result.content, result.format, result.fullText))} onClose={() => setPrompter(false)} />}
      {toast && <p role="status" className="animate-fade fixed inset-x-0 bottom-28 z-50 mx-auto w-fit max-w-[90vw] rounded-full bg-primary px-4 py-2 text-center text-[13px] text-primary-foreground">{toast}</p>}
    </div>
  );
}

/* ── 1. Le départ : une question, une proposition, des mots ── */

/* Ce que chaque format apporte, en quelques mots. */
const FORMAT_META: Partial<Record<FormatKey, { icon: typeof PenLine; hint: string }>> = {
  tiktok: { icon: Video, hint: "Face caméra, prêt à tourner" },
  linkedin: { icon: Newspaper, hint: "Un post qui fait réagir" },
  hooks: { icon: Quote, hint: "Les premières phrases qui arrêtent" },
  email: { icon: Mail, hint: "Court, direct, qui se lit" },
  ad: { icon: Megaphone, hint: "Une annonce qui convertit" },
  sales_page: { icon: LayoutTemplate, hint: "La page complète, bloc par bloc" },
};

function StartScreen({ live, suggestion, draft, onDraft, onWrite, context, forWhom, faceList = [], onReopen }: {
  live: boolean; suggestion: string; draft: string; onDraft: (v: string) => void; onWrite: (text: string, format?: FormatKey) => void;
  context: string; forWhom?: string | undefined; faceList?: string[]; onReopen?: (() => void) | undefined;
}) {
  const submit = (event: FormEvent) => { event.preventDefault(); if (draft.trim()) onWrite(draft.trim()); };
  return (
    <>
      <section className="flex min-h-[calc(100dvh-11rem)] flex-col justify-center gap-6 pb-24">
        <div className="settle">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Le Créateur</p>
          <h1 className="mt-2 text-[30px] font-medium leading-[1.1] tracking-[-0.03em]">Qu’est-ce qu’on écrit ?</h1>
          <div className="mt-4 flex items-center gap-3">
            {faceList.length > 0
              ? <span aria-hidden className="flex shrink-0">{faceList.map((src, i) => <img key={src} src={src} alt="" className={cn("h-8 w-8 rounded-full object-cover ring-2 ring-background", i > 0 && "-ml-2.5")} />)}</span>
              : <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pastel"><span className="mesh-orb h-5 w-5 rounded-full [filter:blur(1px)]" /></span>}
            <p className="min-w-0 text-[13px] leading-snug text-muted-foreground">{context}{forWhom && <span className="mt-0.5 line-clamp-1 block text-foreground/80">« {forWhom} »</span>}</p>
          </div>
        </div>
        {suggestion && (
          <button type="button" onClick={() => onWrite(suggestion)} className="settle night-card relative isolate flex w-full items-start gap-3 overflow-hidden rounded-[24px] p-5 text-left text-white [animation-delay:120ms] active:scale-[0.99]">
            <NightGlows />
            <span className="relative min-w-0 flex-1">
              <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">Recommandé par votre stratégie</span>
              <span className="mt-2 line-clamp-3 block text-pretty font-['Inter_Tight',sans-serif] text-[16px] leading-[1.45] text-white/95">{suggestion}</span>
            </span>
            <span className="relative mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[oklch(0.16_0.01_275)]"><ArrowRight size={15} /></span>
          </button>
        )}
        <div className="settle grid grid-cols-2 gap-2 [animation-delay:220ms]" role="group" aria-label="Formats">
          {FORMATS.map((f) => {
            const meta = FORMAT_META[f.key];
            const Icon = meta?.icon ?? PenLine;
            return (
              <button key={f.key} type="button" title={meta?.hint} onClick={() => onWrite(`${f.label}${suggestion ? ` : ${suggestion}` : ""}`, f.key)}
                className="flex h-11 items-center gap-2 rounded-full border border-border bg-card pl-1.5 pr-3 text-left transition-transform active:scale-[0.98]">
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pastel text-leaf"><Icon size={14} strokeWidth={1.6} /></span>
                <span className="truncate text-[13.5px]">{f.label}</span>
              </button>
            );
          })}
        </div>
        {live && <p className="text-center text-[12px] text-muted-foreground">20 crédits par contenu · retouches incluses</p>}
        {onReopen && <button type="button" onClick={onReopen} className="-mt-3 min-h-9 w-fit text-[13px] font-medium underline underline-offset-4">Revoir mon dernier contenu</button>}
      </section>
      <form onSubmit={submit} className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-background px-4 pb-3 pt-2">
        <div className="mx-auto flex h-12 max-w-[620px] items-center gap-1.5 rounded-full bg-muted pl-4 pr-1.5">
          <label htmlFor="creator-request" className="sr-only">Ce que vous voulez écrire</label>
          <input id="creator-request" value={draft} onChange={(e) => onDraft(e.target.value)} placeholder="Ou dites-le avec vos mots…" autoComplete="off" className="h-9 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground" />
          <button type="submit" aria-label="Écrire" className={cn("grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity", !draft.trim() && "opacity-30")}><ArrowUp size={16} /></button>
        </div>
      </form>
    </>
  );
}

/* ── 2. La réflexion : une étape à la fois ── */

function Thinking({ steps, persona, face }: { steps: string[]; persona?: string | undefined; face?: string | undefined }) {
  const done = steps.slice(0, -1);
  const current = steps[steps.length - 1] ?? "Je me mets au travail";
  return (
    <section aria-label="Gabriel réfléchit" className="flex min-h-[calc(100dvh-9rem)] flex-col justify-end gap-2.5 pb-28">
      {/* Une sphère en dégradé qui respire, cerclée de traits fins : Gabriel est au travail. */}
      <div aria-hidden className="relative mx-auto mb-2 grid h-[240px] w-[240px] place-items-center">
        <span className="mesh-orb absolute inset-[18px] rounded-full" />
        <svg viewBox="0 0 240 240" className="absolute inset-0 h-full w-full">
          <circle cx="120" cy="120" r="116" fill="none" stroke="currentColor" strokeOpacity="0.08" />
          <circle cx="120" cy="120" r="94" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="0.8" strokeDasharray="2 5" />
          <g className="ring-turn"><path d="M120 4 A116 116 0 0 1 228 80" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><circle cx="228" cy="80" r="3" fill="currentColor" /></g>
        </svg>
        <span className="relative text-center">
          <span className="numeral block text-[60px]">{steps.length}</span>
          <span className="mt-1 block text-[12px] text-muted-foreground">{steps.length > 1 ? "étapes de réflexion" : "étape de réflexion"}</span>
        </span>
      </div>
      {persona && (
        <p className="mx-auto mb-3 flex w-fit max-w-full items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3.5 text-[13px]">
          {face ? <img src={face} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover object-[50%_25%]" /> : <span className="h-7 w-1" />}
          <span className="truncate">J’écris pour <span className="font-medium">{persona}</span></span>
        </p>
      )}
      {done.map((s) => (
        <p key={s} className="settle flex items-center gap-2.5 text-[13.5px] text-muted-foreground/70"><Check size={13} strokeWidth={2.4} className="text-leaf" />{s}</p>
      ))}
      <div className="mt-2 flex items-center gap-3">
        <span aria-hidden className="orb-breathe h-3.5 w-3.5 shrink-0 rounded-full bg-leaf" />
        <p key={current} aria-live="polite" className="think-shimmer settle text-[18px] font-medium tracking-[-0.01em]">{current}</p>
      </div>
    </section>
  );
}

/* ── 3. La livraison : l'accroche seule, puis une partie après l'autre ── */

function Result({ result, request, steps, live, refining, tone, persona, personas, onRewrite, onRefine, onToast, onPrompter, onRestart }: {
  result: CreationResult; request: CreationRequest; steps: string[]; live: boolean; refining: boolean;
  tone: string; persona: string; personas: string[];
  onRewrite: (next: { tone?: string; persona?: string }) => void; onRefine: (instruction: string) => void;
  onToast: (t: string) => void; onPrompter: () => void; onRestart: () => void;
}) {
  const d = toDelivery(result.content, result.format, result.fullText);
  const [logOpen, setLogOpen] = useState(false);
  const [picker, setPicker] = useState<"persona" | "tone" | null>(null);
  const [instruction, setInstruction] = useState("");
  const [speaking, setSpeaking] = useState<"idle" | "loading" | "playing">("idle");
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => { audio.current?.pause(); }, []);

  const all = deliveryText(d);
  const toneLabel = TONES.find((t) => t.key === (request.tone || tone))?.label ?? "Humain";
  const who = result.persona || request.persona || persona;

  const copy = async (text: string, what: string) => onToast((await copyText(text)) ? `${what} copié` : "Copie impossible sur cet appareil");
  const download = () => {
    const url = URL.createObjectURL(new Blob([all], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `gabriel-${result.format}.txt` });
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };
  const listen = async () => {
    if (speaking === "playing") { audio.current?.pause(); window.speechSynthesis?.cancel(); setSpeaking("idle"); return; }
    const text = spokenText(d).join("\n").slice(0, 1800);
    if (live) {
      const el = audio.current ?? new Audio(); audio.current = el; // créé dans le geste : iOS l'exige
      setSpeaking("loading");
      const blob = await requestSpeech(text);
      if (!blob) { setSpeaking("idle"); onToast("La lecture vocale est indisponible pour le moment"); return; }
      el.src = URL.createObjectURL(blob); el.onended = () => setSpeaking("idle");
      try { await el.play(); setSpeaking("playing"); } catch { setSpeaking("idle"); }
      return;
    }
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; u.onend = () => setSpeaking("idle");
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); setSpeaking("playing");
  };
  const submit = (event: FormEvent) => { event.preventDefault(); if (instruction.trim() && !refining) { onRefine(instruction.trim()); setInstruction(""); } };

  const working = result.draft || refining;
  const blocks = d.lead ? [d.lead, ...d.blocks] : d.blocks;

  return (
    <article aria-label={FORMAT_LABELS[result.format]} className="pb-40 pt-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {personas.length > 0 && who && <Chip onClick={() => setPicker(picker === "persona" ? null : "persona")} open={picker === "persona"}>Pour {who}</Chip>}
        <Chip onClick={() => setPicker(picker === "tone" ? null : "tone")} open={picker === "tone"}>Ton {toneLabel.toLocaleLowerCase("fr")}</Chip>
        {steps.length > 0 && <button type="button" onClick={() => setLogOpen((o) => !o)} aria-expanded={logOpen} className="ml-auto inline-flex min-h-9 items-center gap-1.5 text-[12.5px] text-muted-foreground"><Check size={12} strokeWidth={2.4} className="text-leaf" />Réflexion · {steps.length}<ChevronDown size={12} className={cn("transition-transform", logOpen && "rotate-180")} /></button>}
      </div>

      {picker && (
        <div className="settle mt-2 flex flex-wrap gap-1.5" role="group" aria-label={picker === "persona" ? "Changer de persona" : "Changer de ton"}>
          {(picker === "persona" ? personas.map((p) => ({ key: p, label: p })) : TONES.map((t) => ({ key: t.key, label: t.label }))).map((o) => {
            const active = picker === "persona" ? o.key === who : o.key === (request.tone || tone);
            return <button key={o.key} type="button" disabled={active} onClick={() => { setPicker(null); onRewrite(picker === "persona" ? { persona: o.key } : { tone: o.key }); }} className={cn("h-8 rounded-full px-3 text-[13px]", active ? "bg-primary text-primary-foreground" : "bg-muted")}>{o.label}</button>;
          })}
          {live && <p className="w-full pt-1 text-[11.5px] text-muted-foreground">Gabriel réécrit le contenu · 20 crédits</p>}
        </div>
      )}

      {logOpen && <ol className="settle mt-2 list-decimal space-y-1 pl-5 text-[12.5px] text-muted-foreground">{steps.map((s) => <li key={s}>{s}</li>)}</ol>}

      {working && (
        <div className="mt-4 flex items-center gap-2.5">
          <span aria-hidden className="orb-breathe h-2.5 w-2.5 rounded-full bg-leaf" />
          <p aria-live="polite" className="think-shimmer text-[13.5px] font-medium">{refining ? "Je retouche le texte" : "Premier jet · je relis encore"}</p>
        </div>
      )}

      {d.title && <p className="settle mt-5 text-[12px] text-muted-foreground">{d.title}</p>}

      <ol key={`${result.draft}-${all.length}`} className={cn("mt-4 space-y-6 transition-opacity", working && "opacity-60")}>
        {blocks.map((b, i) => (
          <li key={`${i}-${b.label}`} className="settle group" style={{ animationDelay: `${Math.min(i, 8) * 140}ms` }}>
            <div className="flex items-center justify-between gap-3">
              {b.label && <p className="text-[12px] text-muted-foreground">{b.label}</p>}
              <button type="button" onClick={() => void copy(b.text, b.label || "Passage")} aria-label={`Copier ${b.label || "ce passage"}`} className="-mr-2 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground/60 active:bg-muted"><Copy size={13} /></button>
            </div>
            <p className={cn("whitespace-pre-line", i === 0 ? "text-[22px] font-medium leading-[1.25] tracking-[-0.02em]" : "text-[15px] leading-relaxed")}>{b.text}</p>
            {b.note && <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">{SPOKEN_FORMATS.has(result.format) ? "À l’écran · " : ""}{b.note}</p>}
          </li>
        ))}
      </ol>

      {!working && <button type="button" onClick={onRestart} className="mt-8 min-h-11 text-sm text-muted-foreground underline-offset-4 active:underline">Écrire autre chose</button>}

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-background px-4 pb-3 pt-2">
        <div className="mx-auto flex max-w-[620px] items-center gap-2">
          <div role="toolbar" aria-label="Actions sur le contenu" className="flex h-12 shrink-0 items-center rounded-full bg-muted px-1">
            <IconButton label={speaking === "playing" ? "Arrêter la lecture" : "Écouter"} onClick={() => void listen()} disabled={speaking === "loading" || working}>{speaking === "playing" ? <Pause size={16} /> : <Play size={16} />}</IconButton>
            <IconButton label="Copier tout" onClick={() => void copy(all, "Contenu")} disabled={working}><Copy size={16} /></IconButton>
            <IconButton label="Télécharger" onClick={download} disabled={working}><Download size={16} /></IconButton>
            {SPOKEN_FORMATS.has(result.format) && <IconButton label="Ouvrir le prompteur" onClick={onPrompter} disabled={working}><ScrollText size={16} /></IconButton>}
          </div>
          <form onSubmit={submit} className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-muted pl-4 pr-1.5">
            <label htmlFor="creator-refine" className="sr-only">Demander une retouche</label>
            <input id="creator-refine" value={instruction} onChange={(e) => setInstruction(e.target.value)} disabled={working} placeholder="Retoucher…" autoComplete="off" className="h-9 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground" />
            {instruction.trim() && <button type="submit" aria-label="Envoyer la retouche" className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground"><ArrowUp size={16} /></button>}
          </form>
        </div>
      </div>
    </article>
  );
}

function Chip({ children, onClick, open }: { children: ReactNode; onClick: () => void; open: boolean }) {
  return <button type="button" onClick={onClick} aria-expanded={open} className="inline-flex h-8 max-w-[62%] items-center gap-1 rounded-full bg-muted px-3 text-[12.5px]"><span className="truncate">{children}</span><ChevronDown size={12} className={cn("transition-transform", open && "rotate-180")} /></button>;
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="grid h-10 w-10 place-items-center rounded-full transition-colors active:bg-background disabled:opacity-35">{children}</button>;
}

/* ── Le prompteur : le texte en grand, qui défile pendant qu'on se filme ── */

export function Prompter({ lines, onClose }: { lines: string[]; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);

  useEffect(() => {
    if (!playing) return;
    let frame = 0; let last = performance.now();
    const tick = (now: number) => {
      const el = box.current;
      if (el) {
        el.scrollTop += ((now - last) / 1000) * speed * 18;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) { setPlaying(false); return; }
      }
      last = now; frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Prompteur" className="fixed inset-0 z-[60] flex flex-col bg-[oklch(0.14_0.004_150)] text-white">
      <div ref={box} className="flex-1 overflow-y-auto px-7 [scrollbar-width:none]">
        <div className="h-[38dvh]" />
        {lines.map((l, i) => <p key={i} className="mb-10 text-[30px] font-medium leading-[1.3] tracking-[-0.01em]">{l}</p>)}
        <div className="h-[60dvh]" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[38dvh] h-px bg-white/15" />
      <div className="pb-safe flex items-center justify-between gap-3 px-5 pb-5 pt-3">
        <button type="button" onClick={onClose} aria-label="Fermer le prompteur" className="grid h-12 w-12 place-items-center rounded-full bg-white/10"><X size={20} /></button>
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Mettre en pause" : "Lancer le défilement"} className="grid h-14 w-14 place-items-center rounded-full bg-white text-black">{playing ? <Pause size={22} /> : <Play size={22} />}</button>
        <div className="flex items-center gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Vitesse">
          <button type="button" onClick={() => setSpeed((s) => Math.max(1, s - 1))} aria-label="Plus lent" className="grid h-10 w-10 place-items-center rounded-full"><Minus size={16} /></button>
          <span className="w-4 text-center text-sm tabular-nums">{speed}</span>
          <button type="button" onClick={() => setSpeed((s) => Math.min(6, s + 1))} aria-label="Plus rapide" className="grid h-10 w-10 place-items-center rounded-full"><Plus size={16} /></button>
        </div>
      </div>
    </div>
  );
}
