import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, LoaderCircle, Settings2 } from "lucide-react";
import { STRATEGY_COST } from "@/data/strategy";
import { useAnalysisStore } from "@/data/analysis-context";
import { demoStrategy, type StrategyData } from "@/data/strategy-data";
import { generateStrategy, type MissingField } from "@/lib/strategist-live";
import { StrategyInterview } from "./StrategyInterview";
import { StrategyResult } from "./StrategyResult";
import { BenefitNote, ExampleBadge, StrategyContextCard, StrategyTitle } from "./StrategyPrimitives";
import { cn } from "@/lib/utils";

type Stage = "available" | "profile" | "interview" | "generating" | "result" | "error";
const generationSteps = [
  ["Synthèse", "Lecture de l’audience et de votre contexte"],
  ["Diagnostic", "Mise en relation des signaux et des contraintes"],
  ["Priorités", "Classement des décisions par impact"],
  ["Plan d’action", "Organisation des prochaines étapes"],
] as const;

export function StrategyExperience({ fromPsychologist, backLabel = "Retour à la synthèse", onBack, onOpenProfile, onStageChange, onGoToCreator }: {onGoToCreator?: (() => void) | undefined;  fromPsychologist: boolean; backLabel?: string; onBack: () => void; onOpenProfile: () => void; onStageChange: (light: boolean) => void }) {
  const store = useAnalysisStore();
  const live = store.mode === "live";
  const analysisId = live ? store.data.id : "";
  const [stage, setStage] = useState<Stage>(() => (live ? (store.strategyData ? "result" : analysisId ? "available" : "interview") : "available"));
  const [generationStep, setGenerationStep] = useState(0);
  const [interviewKey, setInterviewKey] = useState(0);
  const [strategy, setStrategy] = useState<StrategyData | null>(live ? store.strategyData : null);
  const [missing, setMissing] = useState<MissingField[]>([]);
  const [failure, setFailure] = useState<{ message: string; credits?: { cost: number; balance: number | null } } | null>(null);
  const [liveProgress, setLiveProgress] = useState(0);
  const [liveStep, setLiveStep] = useState("");
  const lastContext = useRef<Record<string, unknown> | null>(null);
  const cancelled = useRef(false);
  useEffect(() => { cancelled.current = false; return () => { cancelled.current = true; }; }, []);

  /** Génération réelle : /strategize puis suivi du job. Rien n'est simulé. */
  const runLive = async (context: Record<string, unknown> | null) => {
    lastContext.current = context;
    setStage("generating");
    setFailure(null);
    setLiveProgress(0);
    setLiveStep("");
    const folderId = await store.folderIdFor(analysisId);
    const outcome = await generateStrategy({
      analysisId, folderId, context, pollMs: store.pollMs,
      onProgress: ({ progress, step }) => { if (!cancelled.current) { setLiveProgress(progress); setLiveStep(step); } },
      isCancelled: () => cancelled.current,
    });
    if (cancelled.current) return;
    if (outcome.kind === "result") {
      setStrategy(outcome.strategy);
      store.rememberStrategy(outcome.raw, outcome.strategy);
      setStage("result");
    } else if (outcome.kind === "missing") {
      setMissing(outcome.fields);
      setStage("profile");
    } else if (outcome.kind === "credits") {
      setFailure({
        message: outcome.cost > 0 ? `Il vous faut ${outcome.cost} crédits pour une stratégie${outcome.balance !== null ? ` — il vous en reste ${outcome.balance}` : ""}.` : "Vos crédits sont insuffisants pour une stratégie.",
        credits: { cost: outcome.cost, balance: outcome.balance },
      });
      setStage("error");
    } else {
      setFailure({ message: outcome.message });
      setStage("error");
    }
  };

  useEffect(() => {
    onStageChange(stage === "available" || stage === "profile" || stage === "interview");
    return () => onStageChange(false);
  }, [stage, onStageChange]);

  useEffect(() => {
    if (live || stage !== "generating") return;
    setGenerationStep(0);
    const timers = [
      window.setTimeout(() => setGenerationStep(1), 700),
      window.setTimeout(() => setGenerationStep(2), 1400),
      window.setTimeout(() => setGenerationStep(3), 2100),
      window.setTimeout(() => setStage("result"), 2800),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [stage]);

  const liveStageIndex = liveProgress < 25 ? 0 : liveProgress < 50 ? 1 : liveProgress < 75 ? 2 : 3;
  const shownStep = live ? liveStageIndex : generationStep;

  const startInterview = () => {
    setInterviewKey((value) => value + 1);
    setStage("interview");
  };

  return (
    <div className="strategy-experience">
      {stage !== "result" && <button onClick={onBack} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-card px-4 text-xs font-medium shadow-[var(--shadow-soft)]"><ArrowLeft size={15} />{backLabel}</button>}

      {stage === "available" && <>
        <StrategyTitle eyebrow="Le Stratège" first="Une analyse est disponible" second="pour ce dossier" description="Gabriel peut générer une stratégie à partir de l’analyse d’audience déjà réalisée et de votre profil business." />
        <div className="rounded-[24px] bg-background p-3 min-[641px]:max-w-[680px] min-[641px]:bg-muted min-[641px]:p-5"><StrategyContextCard /></div>
        <div className="mt-6 max-w-[560px]">
          <button onClick={() => (live ? void runLive(null) : setStage("profile"))} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">Générer la stratégie<ArrowRight size={16} /></button>
          <p className="mt-2 text-center text-xs text-muted-foreground">{STRATEGY_COST} crédits · {live ? (store.credits !== null ? `il vous en reste ${store.credits}` : "débités au lancement") : "débités uniquement lors d’un lancement réel"}</p>
          <button onClick={startInterview} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 text-sm text-muted-foreground">Ou décrivez-moi votre activité maintenant<ArrowRight size={15} /></button>
        </div>
        <BenefitNote>Vous choisissez entre une décision rapide et un entretien plus précis, sans ressaisir l’analyse.</BenefitNote>
      </>}

      {stage === "profile" && <>
        <StrategyTitle eyebrow="Le Stratège" first="Votre profil business" second="est incomplet" description="Gabriel a besoin de ces informations pour générer une stratégie fiable :" />
        <div className="max-w-[620px] rounded-[22px] bg-card p-5 shadow-[var(--shadow-soft)]">
          <p className="mb-3 text-sm font-medium">Informations manquantes</p>
          <div className="flex flex-wrap gap-2">{(live ? missing.map((field) => field.label) : ["Ce que vous proposez", "À qui vous vous adressez", "Votre objectif à 90 jours", "Votre budget disponible"]).map((item) => <span key={item} className="rounded-full bg-muted px-3 py-2 text-xs">{item}</span>)}</div>
          <button onClick={onOpenProfile} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"><Settings2 size={16} />Compléter mon profil business</button>
          <button onClick={startInterview} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 text-sm text-muted-foreground">Ou décrivez-moi votre activité maintenant<ArrowRight size={15} /></button>
        </div>
        <BenefitNote>Vous savez exactement ce qui manque et pouvez choisir le formulaire ou la conversation.</BenefitNote>
      </>}

      {stage === "interview" && <StrategyInterview key={interviewKey} fromPsychologist={fromPsychologist} onGenerate={(context) => (live ? void runLive(context) : setStage("generating"))} />}

      {stage === "generating" && <div className="mx-auto max-w-[680px]">
        {!live && <div className="flex items-center gap-2 pt-5"><ExampleBadge /><span className="text-xs text-muted-foreground">Progression simulée</span></div>}
        <StrategyTitle first="Construction de" second="votre stratégie…" description={live ? "Gabriel relit l’analyse et votre contexte, puis établit les priorités et le plan d’action." : "Dans le produit, cette progression est une estimation basée sur le temps, et non une mesure exacte."} />
        <div className="rounded-[24px] bg-card p-5 shadow-[var(--shadow-soft)] min-[641px]:p-7">
          <div className="mb-7 h-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-leaf transition-[width] duration-700" style={{ width: `${((shownStep + 1) / 4) * 100}%` }} /></div>
          <ol className="space-y-6">{generationSteps.map(([title, description], index) => {
            const complete = index < shownStep;
            const current = index === shownStep;
            return <li key={title} className={cn("flex items-start gap-3", index > shownStep && "opacity-40")}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted">{complete ? <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground"><Check size={15} /></span> : current ? <LoaderCircle size={17} className="animate-spin" /> : <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />}</span><div><p className="font-medium">{title}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>{complete && <div className="mt-2 flex flex-wrap gap-2"><span className="rounded-full bg-pastel px-2.5 py-1 text-[11px]">Étape terminée</span></div>}</div></li>;
          })}</ol>
          <p className="mt-7 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">{live ? "La génération prend en général 1 à 2 minutes. L’avancement affiché vient du serveur quand il l’indique, sinon il est estimé." : "Dans le produit connecté, vous pourrez quitter cet écran : la stratégie restera disponible dans votre dossier."}</p>
        </div>
        {!live && <button onClick={() => setStage("error")} className="mt-4 min-h-11 text-xs text-muted-foreground underline underline-offset-4">Prévisualiser l’écran d’erreur</button>}
        <BenefitNote>L’attente devient compréhensible : vous voyez les étapes au lieu d’attendre devant un écran vide.</BenefitNote>
      </div>}

      {stage === "result" && <StrategyResult strategy={live ? (strategy ?? store.strategyData ?? demoStrategy) : demoStrategy} live={live} onNewInterview={startInterview} onGoToCreator={onGoToCreator} />}

      {stage === "error" && <div className="mx-auto max-w-[620px]">
        <StrategyTitle eyebrow="Le Stratège" first="Un problème" second="est survenu" description={live ? "Vous pouvez relancer la même demande sans recommencer l’entretien." : "La génération prend plus de temps que prévu. Vous pouvez relancer la même demande sans recommencer l’entretien."} />
        <div className="rounded-[24px] bg-card p-5 shadow-[var(--shadow-soft)]">
          <span className="grid h-11 w-11 place-items-center rounded-[14px] border border-dashed border-muted-foreground/40"><CircleAlert size={19} /></span>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{live ? (failure?.message ?? "Une erreur est survenue.") : "Vos réponses à l’entretien sont conservées dans cette démo."}</p>
          {live && failure?.credits ? <a href="/tarifs" className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">Voir les tarifs<ArrowRight size={16} /></a> : <button onClick={() => (live ? void runLive(lastContext.current) : setStage("generating"))} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">Réessayer<ArrowRight size={16} /></button>}
          <button onClick={() => setStage("interview")} className="mt-2 min-h-11 w-full text-sm text-muted-foreground">Revenir à l’entretien</button>
        </div>
        <BenefitNote>Vous pouvez repartir immédiatement, sans perdre les informations déjà données.</BenefitNote>
      </div>}
    </div>
  );
}
