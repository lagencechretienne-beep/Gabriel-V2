import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, AudioLines, Check, ChevronDown, Coins, Link2, Plus, Sparkles, Youtube } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BentoCard, CardLabel } from "@/components/dashboard/BentoCard";
import { BottomNav, type Tab } from "@/components/dashboard/BottomNav";
import { WorkspaceMenu } from "@/components/dashboard/WorkspaceMenu";
import { WelcomeScreen } from "@/components/dashboard/WelcomeScreen";
import { HomeDock, MoreScreen, SpaceDetail, SpacesScreen, type Space } from "@/components/dashboard/Spaces";
import { AccountScreen } from "@/components/account/AccountScreen";
import { AnalysisProgress } from "@/components/dashboard/AnalysisProgress";
import { VideoLinkComposer } from "@/components/dashboard/VideoLinkComposer";
import { AnalysisPdfExport } from "@/components/dashboard/AnalysisPdfExport";
import {
  AnalysisSummaryCard,
  DetailPanel,
  EssentialPanel,
  NumbersPanel,
  PersonaResults,
  ResultTabs,
  SynthesisContent,
  type PsychologistView,
} from "@/components/dashboard/PsychologistResults";
import { StrategyExperience } from "@/components/strategist/StrategyExperience";
import { CreatorExperience } from "@/components/creator/CreatorExperience";
import { splitSteps } from "@/components/strategist/StrategyResult";
import { agents } from "@/data/demo";
import { useAnalysisStore } from "@/data/analysis-context";
import type { HistoryEntry } from "@/data/analysis-data";
import { cn } from "@/lib/utils";

/** Thème clair / noir, mémorisé sur l'appareil. La classe va sur <html> : menus et fenêtres suivent. */
function useDarkMode(): [boolean, () => void] {
  const [dark, setDark] = useState(() => { try { return window.localStorage.getItem("gabriel:theme") === "dark"; } catch { return false; } });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { window.localStorage.setItem("gabriel:theme", dark ? "dark" : "light"); } catch { /* stockage indisponible : le choix vaut pour la session */ }
  }, [dark]);
  return [dark, () => setDark((d) => !d)];
}

/** Bouton rond gris, le même langage que les pastilles de la version ordinateur. */
const PASTILLE = "grid h-11 w-11 place-items-center rounded-full bg-muted text-foreground transition-transform active:scale-95";

export function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [tab, setTab] = useState<Tab>("accueil");
  const [resultView, setResultView] = useState<PsychologistView>("synthese");
  const [menuOpen, setMenuOpen] = useState(false);
  const [space, setSpace] = useState<Space | null>(null);
  const [newAnalysisOpen, setNewAnalysisOpen] = useState(false);
  const [agentsOpen, setAgentsOpen] = useState(false);
  const [strategyTransfer, setStrategyTransfer] = useState(false);
  const [strategyLight, setStrategyLight] = useState(false);
  const [strategyVoice, setStrategyVoice] = useState(false);
  const [creatorAsk, setCreatorAsk] = useState<{ text: string | null; key: number; job?: string | null; open?: boolean } | null>(null);
  const store = useAnalysisStore();
  const [dark, toggleDark] = useDarkMode();
  const [localEntries, setLocalEntries] = useState<HistoryEntry[]>([]);
  const [notice, setNotice] = useState("");
  const entries = store.mode === "demo" ? [...localEntries, ...store.entries] : store.entries;
  const launching = store.mode === "live" && store.launch.status !== "idle" && store.launch.status !== "done";
  const waiting = launching && !(store.launch.status === "running" && store.launch.partial);
  const resultsReady = store.mode === "demo" || (store.status === "ready" && !waiting);

  // Changer d'écran ou d'onglet repart du haut, sans défilement animé (qui saccade pendant le changement de contenu).
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [tab, resultView]);

  // Une analyse en cours (ou reprise après rechargement) quitte la page de garde.
  const launchStatus = store.launch.status;
  useEffect(() => { if (launchStatus !== "idle") setShowWelcome(false); }, [launchStatus]);

  const navigate = (next: Tab) => {
    if (next === "stratege") setStrategyTransfer(false);
    if (next !== "stratege") setStrategyVoice(false);
    if (next !== "stratege") setStrategyLight(false);
    if (next !== "espaces") setSpace(null);
    setTab(next);
    setMenuOpen(false);
    setAgentsOpen(false);
  };

  const openStrategy = () => {
    setStrategyTransfer(true);
    setTab("stratege");
    setMenuOpen(false);
    setAgentsOpen(false);
  };

  const openNewAnalysis = () => {
    setMenuOpen(false);
    setNewAnalysisOpen(true);
  };

  const addVideos = (urls: string[]) => {
    setNewAnalysisOpen(false);
    if (store.mode === "demo") {
      // Démonstration et tests uniquement : une ligne d'exemple, aucune analyse réelle.
      const timestamp = Date.now();
      setLocalEntries((current) => [
        ...urls.map((url, index) => ({
          id: `video-${timestamp}-${index}`,
          title: "Nouvelle vidéo YouTube",
          meta: `${new URL(url).hostname.replace("www.", "")} · lien ajouté`,
          when: "À l’instant",
          status: "Prête à analyser",
        })),
        ...current,
      ]);
      if (showWelcome) { setShowWelcome(false); navigate("accueil"); } else navigate("activite");
      return;
    }
    // Produit connecté : une analyse réelle à la fois. Comparer plusieurs audiences relève de Cross Analyse.
    if (urls.length > 1) {
      setNotice("Une analyse à la fois : gardez un seul lien. La comparaison d’audiences n’est pas encore disponible sur mobile.");
      return;
    }
    const [url] = urls;
    if (!url) return;
    setShowWelcome(false);
    setResultView("synthese");
    setTab("accueil");
    void store.startAnalysis(url);
  };

  // Le Créateur a sa propre page. « Écrire ça » (une étape du plan) arrive avec la demande déjà formulée.
  const strategySuggestion = (() => {
    const s = store.strategyData;
    if (!s) return "";
    return splitSteps(s.thisWeek || "")[0] || s.priorities[0]?.action || s.decision || "";
  })();
  // La suggestion est lue au rendu (pas ici) : après l'ouverture d'une autre analyse, elle doit être la sienne.
  const openCreator = (text?: string, last?: { job: string | null; open: boolean }) => {
    setCreatorAsk({ text: text ?? null, key: Date.now(), ...(last ?? {}) });
    navigate("createur");
  };
  const creatorKey = (id: string) => `gabriel:createur:dernier:${id}`;
  const rememberedJob = (id: string) => { try { return id ? window.localStorage.getItem(creatorKey(id)) : null; } catch { return null; } };
  const rememberJob = (id: string, job: string) => { try { if (id) window.localStorage.setItem(creatorKey(id), job); } catch { /* stockage indisponible : on garde seulement l'Espace */ } };

  const openEntry = async (id: string) => {
    if (store.launch.status !== "idle") store.dismissLaunch();
    setMenuOpen(false);
    setShowWelcome(false);
    setResultView("synthese");
    setTab("accueil");
    await store.openAnalysis(id);
  };

  const onWelcome = showWelcome && tab === "accueil" && !waiting;
  const dock = onWelcome ? "accueil" : tab === "espaces" ? "espaces" : tab === "plus" ? "plus" : null;
  const goHome = () => { setShowWelcome(true); navigate("accueil"); };
  const openSpaceStrategy = async (s: Space) => {
    await openEntry(s.analysisId);
    openStrategy();
  };
  const activeAgent = tab === "stratege" ? "stratege" : tab === "createur" ? "createur" : tab === "accueil" ? "psychologue" : "";

  return (
    <div className={cn("gabriel-app min-h-dvh overflow-x-clip bg-background", strategyLight && "strategist-light")}>
      <div className="mx-auto max-w-[430px] px-4 pb-32 min-[641px]:max-w-[1180px] min-[641px]:px-8 min-[641px]:pb-10">
        <header className="sticky top-0 z-30 -mx-4 bg-background px-4 pb-1 pt-[max(env(safe-area-inset-top),0.5rem)] min-[641px]:-mx-8 min-[641px]:px-8 min-[641px]:pb-4 min-[641px]:pt-5">
          <div className="grid h-12 grid-cols-[44px_1fr_44px] items-center min-[641px]:hidden">
            <button onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu" className={PASTILLE}>
              <span className="flex w-4 flex-col gap-[4px]" aria-hidden><span className="h-[1.5px] w-4 rounded-full bg-foreground" /><span className="h-[1.5px] w-4 rounded-full bg-foreground" /><span className="h-[1.5px] w-2.5 rounded-full bg-foreground" /></span>
            </button>
            <div className="relative justify-self-center">
              <button
                onClick={() => setAgentsOpen((open) => !open)}
                aria-expanded={agentsOpen}
                aria-controls="agents-list-mobile"
                aria-label="Choisir un agent"
                className="agent-capsule flex h-11 items-center gap-1.5 rounded-full bg-muted pl-1.5 pr-2.5 transition-transform active:scale-95"
              >
                <span className="flex items-center gap-1.5">
                  {agents.map((agent) => (
                    <Avatar key={agent.id} className={cn("h-8 w-8 transition-shadow", activeAgent === agent.id && "agent-on ring-[1.5px] ring-foreground ring-offset-[1.5px] ring-offset-muted")}>
                      <AvatarImage src={agent.image} alt="" className="object-cover" />
                      <AvatarFallback className="bg-muted text-[10px]">{agent.initials}</AvatarFallback>
                    </Avatar>
                  ))}
                </span>
                <ChevronDown size={14} className={cn("agent-chevron transition-transform", agentsOpen && "rotate-180")} />
              </button>
              {agentsOpen && (
                <div id="agents-list-mobile" role="group" aria-label="Agents disponibles sur mobile" className="agent-list animate-fade absolute left-1/2 top-[52px] z-40 grid w-[264px] -translate-x-1/2 gap-0.5 rounded-[26px] border border-border bg-card p-1.5 shadow-[0_16px_40px_-16px_oklch(0_0_0/28%)]">
                  {agents.map((agent) => (
                    <button
                      key={agent.id}
                      onClick={() => (agent.id === "createur" ? openCreator() : navigate(agent.id === "stratege" ? "stratege" : "accueil"))}
                      aria-label={agent.name}
                      aria-pressed={activeAgent === agent.id}
                      className={cn("flex min-h-14 w-full items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4 text-left transition-colors enabled:active:bg-muted disabled:opacity-45", activeAgent === agent.id && "agent-row-on bg-muted")}
                    >
                      <Avatar className="h-10 w-10 shrink-0"><AvatarImage src={agent.image} alt="" className="object-cover" /><AvatarFallback className="bg-muted text-[10px]">{agent.initials}</AvatarFallback></Avatar>
                      <span className="flex-1"><span className="agent-name block text-[15px] font-medium">{agent.name}</span><span className="block text-[11.5px] text-muted-foreground">{agent.role}</span></span>
                      {activeAgent === agent.id && <Check size={17} strokeWidth={1.7} aria-hidden="true" className="agent-check" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {tab === "stratege" || tab === "createur" ? (
              // Comme sur ordinateur : le nombre seul ; le libellé complet reste lu par les lecteurs d'écran.
              <button onClick={() => navigate("profil")} aria-label={store.credits !== null ? `Crédits : ${store.credits}` : "Crédits"} className={cn(PASTILLE, "justify-self-end text-[13px] font-medium tabular-nums")}>{store.mode === "live" && store.credits !== null ? store.credits : <Coins size={18} strokeWidth={1.5} />}</button>
            ) : dock ? (
              <button onClick={() => { navigate("stratege"); setStrategyVoice(true); }} aria-label="Parler au Stratège" className={cn(PASTILLE, "justify-self-end")}><AudioLines size={18} strokeWidth={1.7} /></button>
            ) : (
              <button onClick={openNewAnalysis} aria-label="Nouvelle analyse" className={cn(PASTILLE, "justify-self-end")}><Plus size={19} strokeWidth={1.7} /></button>
            )}
          </div>

          <div className="hidden h-[72px] grid-cols-[1fr_auto_1fr] items-center min-[641px]:grid">
            <div className="flex items-center gap-5">
              <button onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu principal" className="grid h-11 w-11 place-items-center transition-transform active:scale-95"><span className="flex w-5 flex-col gap-[5px]" aria-hidden><span className="h-px w-5 bg-foreground" /><span className="h-px w-5 bg-foreground" /><span className="h-px w-3 bg-foreground" /></span></button>
              <button onClick={() => navigate("accueil")} className="text-lg font-medium tracking-[-0.03em]">Gabriel</button>
            </div>
            <div className="relative justify-self-center">
              <button onClick={() => setAgentsOpen((open) => !open)} aria-expanded={agentsOpen} aria-controls="agents-list" aria-label="Choisir un agent" className="flex h-14 items-center gap-2 rounded-full bg-card px-3 shadow-[var(--shadow-soft)]">
                <span className="flex -space-x-2">
                  {agents.map((agent) => (
                    <Avatar key={agent.id} className={cn("h-9 w-9 ring-2 ring-card", activeAgent === agent.id && "ring-primary")}>
                      <AvatarImage src={agent.image} alt="" className="object-cover" /><AvatarFallback>{agent.initials}</AvatarFallback>
                    </Avatar>
                  ))}
                </span>
                <ChevronDown size={15} className={agentsOpen ? "rotate-180 transition-transform" : "transition-transform"} />
              </button>
              {agentsOpen && (
                <div id="agents-list" className="absolute left-1/2 top-16 w-72 -translate-x-1/2 rounded-[22px] bg-card p-2 shadow-[var(--shadow-soft)]">
                  {agents.map((agent) => (
                    <button key={agent.id} onClick={() => (agent.id === "createur" ? openCreator() : navigate(agent.id === "stratege" ? "stratege" : "accueil"))} className="flex min-h-14 w-full items-center gap-3 rounded-2xl p-2 text-left active:bg-muted">
                      <Avatar className="h-10 w-10"><AvatarImage src={agent.image} alt="" className="object-cover" /><AvatarFallback>{agent.initials}</AvatarFallback></Avatar>
                      <span className="flex-1"><span className="block text-sm font-medium">{agent.name}</span><span className="text-xs text-muted-foreground">{agent.role}</span></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button onClick={openNewAnalysis} aria-label="Nouvelle analyse" className="grid h-11 w-11 place-items-center rounded-full transition-transform active:scale-95"><Plus size={23} strokeWidth={1.4} /></button>
            </div>
          </div>
        </header>

        <main key={waiting && tab === "accueil" ? "waiting" : showWelcome && tab === "accueil" ? "welcome" : tab}>
          {waiting && tab === "accueil" ? <AnalysisProgress onDismiss={() => { store.dismissLaunch(); setShowWelcome(true); }} /> : showWelcome && tab === "accueil" ? <WelcomeScreen onAnalyze={addVideos} recent={entries} onOpenEntry={store.mode === "live" ? (id) => void openEntry(id) : undefined} /> : (
            <>
              {tab === "accueil" && <ResultGate>{launching && <p role="status" className="mt-4 rounded-2xl bg-card p-3 text-center text-xs text-muted-foreground shadow-[var(--shadow-soft)]">L’analyse se complète… les personas et le détail arrivent.</p>}<Home view={resultView} onViewChange={setResultView} onOpenAll={() => navigate("analyses")} /></ResultGate>}
              {tab === "analyses" && <ResultGate><Analyses /></ResultGate>}
              {tab === "activite" && <ActivityView entries={entries} loading={store.mode === "live" && store.entriesStatus === "loading"} failed={store.mode === "live" && store.entriesStatus === "error"} onOpen={openEntry} onNewAnalysis={openNewAnalysis} />}
              {tab === "espaces" && (space
                ? <SpaceDetail space={space} onBack={() => setSpace(null)} onOpenAnalysis={() => void openEntry(space.analysisId)} onOpenStrategy={() => void openSpaceStrategy(space)} onOpenCreator={() => void openEntry(space.analysisId).then(() => openCreator(undefined, { job: space.creatorJob ?? rememberedJob(space.analysisId), open: space.stages.createur }))} />
                : <SpacesScreen live={store.mode === "live"} entries={entries} onOpenSpace={setSpace} />)}
              {tab === "plus" && <MoreScreen live={store.mode === "live"} credits={store.credits} onRefreshCredits={store.refreshCredits} onProfile={() => navigate("profil")} onHistory={() => navigate("activite")} onCreator={() => openCreator()} dark={dark} onToggleDark={toggleDark} />}
              {tab === "profil" && (store.mode === "live" ? <AccountScreen /> : <Profile />)}
              {tab === "stratege" && <>
                <StrategyExperience key={`${store.mode === "live" ? store.data.id : "demo"}-${strategyVoice ? "voix" : "texte"}`} startVoice={strategyVoice} onGoToCreator={() => openCreator()} onWrite={(text) => openCreator(text)} fromPsychologist={strategyTransfer} onOpenProfile={() => navigate("profil")} onStageChange={setStrategyLight} />
              </>}
              {tab === "createur" && (
                <CreatorExperience
                  key={`${store.mode === "live" ? store.data.id : "demo"}-${creatorAsk?.key ?? 0}`}
                  live={store.mode === "live"}
                  suggestion={creatorAsk?.text ?? strategySuggestion}
                  analysisTitle={store.data.analysis.title || undefined}
                  lastJob={creatorAsk?.job ?? (store.mode === "live" ? rememberedJob(store.data.id) : null)}
                  openLast={Boolean(creatorAsk?.open)}
                  onJob={(job) => rememberJob(store.data.id, job)}
                  personas={store.data.personas.map((p) => p.name)}
                  faces={Object.fromEntries(store.data.personas.filter((p) => p.image).map((p) => [p.name, p.image as string]))}
                  analysisId={store.mode === "live" ? store.data.id || undefined : undefined}
                  folderId={store.mode === "live" && store.data.id ? () => store.folderIdFor(store.data.id) : undefined}
                  strategy={store.mode === "live" ? store.strategyRaw : null}
                  onSpent={store.refreshCredits}
                />
              )}
            </>
          )}
        </main>
      </div>

      {notice && <p role="status" className="fixed inset-x-4 bottom-24 z-50 rounded-2xl bg-card p-3 text-center text-xs shadow-[var(--shadow-soft)]" onClick={() => setNotice("")}>{notice}</p>}
      {!showWelcome && tab === "accueil" && resultsReady && <PsychologistActions view={resultView} onViewChange={setResultView} onStrategy={openStrategy} />}
      {dock ? <HomeDock current={dock} onHome={goHome} onSpaces={() => navigate("espaces")} onMore={() => navigate("plus")} dark={dark} onToggleDark={toggleDark} /> : tab !== "accueil" && tab !== "stratege" && tab !== "createur" && <BottomNav tab={tab} onChange={navigate} />}

      <WorkspaceMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        tab={tab}
        entries={entries}
        onNavigate={navigate}
        onNewAnalysis={openNewAnalysis}
        onOpenEntry={openEntry}
        activeId={!showWelcome ? store.data.id : undefined}
        backdrop={!showWelcome ? store.data.analysis.thumbnail : undefined}
      />

      <NewAnalysisDialog open={newAnalysisOpen} onOpenChange={setNewAnalysisOpen} onAdd={addVideos} />
    </div>
  );
}

function Home({ view, onViewChange, onOpenAll }: { view: PsychologistView; onViewChange: (view: PsychologistView) => void; onOpenAll: () => void }) {
  return (
    <>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1"><AnalysisSummaryCard /></div>
        <div className="pt-4"><AnalysisPdfExport /></div>
      </div>
      {/* Les onglets restent visibles sous l'en-tête pendant la lecture. */}
      <div className="sticky top-[calc(max(env(safe-area-inset-top),0.5rem)+3.25rem)] z-20 -mx-4 bg-background px-4 pb-3 pt-4 min-[641px]:static min-[641px]:mx-0 min-[641px]:px-0">
        <ResultTabs value={view} onChange={onViewChange} />
      </div>
      <div key={view} role="tabpanel" id={`panel-${view}`} aria-labelledby={`tab-${view}`} className="animate-fade pt-3">
        {view === "synthese" && <EssentialPanel onSeePersonas={() => onViewChange("personas")} />}
        {view === "chiffres" && <NumbersPanel />}
        {view === "personas" && <PersonaResults />}
        {view === "detail" && <DetailPanel onOpenAll={onOpenAll} />}
      </div>
    </>
  );
}

const NEXT_STEP: Record<PsychologistView, { label: string; next: PsychologistView | "stratege" }> = {
  synthese: { label: "Voir les chiffres", next: "chiffres" },
  chiffres: { label: "Voir les personas", next: "personas" },
  personas: { label: "Passer au Stratège", next: "stratege" },
  detail: { label: "Passer au Stratège", next: "stratege" },
};

/** Une seule action en bas : l'étape suivante du parcours. Fond plein, sans flou (le flou saccadait au défilement). */
function PsychologistActions({ view, onViewChange, onStrategy }: { view: PsychologistView; onViewChange: (view: PsychologistView) => void; onStrategy: () => void }) {
  const step = NEXT_STEP[view];
  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background px-4 pt-3 min-[641px]:static min-[641px]:mx-auto min-[641px]:mt-8 min-[641px]:max-w-[1180px] min-[641px]:border-0 min-[641px]:bg-transparent min-[641px]:px-8 min-[641px]:pb-0">
      <button
        onClick={step.next === "stratege" ? onStrategy : () => onViewChange(step.next as PsychologistView)}
        className="mx-auto flex h-12 w-full max-w-[398px] items-center justify-center gap-2 rounded-full bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-transform duration-150 active:scale-[0.98] min-[641px]:mr-0 min-[641px]:w-auto"
      >
        {step.label}<ArrowRight size={16} />
      </button>
    </div>
  );
}

function Title({ title, sub }: { title: string; sub: string }) {
  return (
    <section className="animate-rise pb-4 pt-6">
      <h1 className="text-[26px] font-medium leading-tight tracking-[-0.03em]">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{sub}</p>
    </section>
  );
}

function Analyses() {
  return (
    <>
      <Title title="Lecture détaillée" sub="Tous les enseignements du Psychologue, regroupés au même endroit." />
      <AnalysisSummaryCard compact />
      <SynthesisContent />
    </>
  );
}

function ResultGate({ children }: { children: ReactNode }) {
  const { mode, status, error, openAnalysis } = useAnalysisStore();
  if (mode === "demo" || status === "ready") return <>{children}</>;
  if (status === "loading") {
    return (
      <div role="status" aria-live="polite" className="space-y-3 pt-8">
        <div className="h-20 animate-pulse rounded-[24px] bg-card" />
        <div className="h-64 animate-pulse rounded-[24px] bg-card" />
        <div className="h-40 animate-pulse rounded-[24px] bg-card" />
        <p className="text-center text-xs text-muted-foreground">Ouverture de l’analyse…</p>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="mx-auto max-w-[420px] pt-10 text-center">
        <h2 className="text-xl font-medium tracking-[-0.02em]">L’analyse n’a pas pu s’ouvrir</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{error}</p>
        <p className="mt-1 text-xs text-muted-foreground">Retrouvez-la dans le menu, section Activité.</p>
      </div>
    );
  }
  void openAnalysis;
  return (
    <div className="mx-auto max-w-[420px] pt-10 text-center">
      <h2 className="text-xl font-medium tracking-[-0.02em]">Aucune analyse ouverte</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Ouvrez une analyse depuis le menu, ou lancez-en une nouvelle avec un lien YouTube.</p>
    </div>
  );
}

function ActivityView({ entries, loading, failed, onOpen, onNewAnalysis }: { entries: HistoryEntry[]; loading: boolean; failed: boolean; onOpen: (id: string) => void; onNewAnalysis: () => void }) {
  return (
    <>
      <Title title="Historique" sub="Retrouvez vos vidéos et leurs synthèses d’audience." />
      <BentoCard className="p-2">
        {loading ? (
          <p role="status" className="p-4 text-sm text-muted-foreground">Chargement de votre historique…</p>
        ) : failed ? (
          <p role="alert" className="p-4 text-sm text-muted-foreground">Votre historique n’a pas pu être chargé. Réessayez dans un instant.</p>
        ) : entries.length === 0 ? (
          <p className="p-4 text-sm leading-relaxed text-muted-foreground">Aucune analyse pour l’instant. Collez un lien YouTube pour commencer.</p>
        ) : (
          <ul className="divide-y divide-border">
            {entries.map((entry) => (
              <li key={entry.id}>
                <button type="button" onClick={() => onOpen(entry.id)} className="flex w-full items-start gap-3 p-3 text-left active:bg-muted">
                  <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-pastel"><Youtube size={17} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-snug">{entry.title}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{entry.meta}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground"><span>{entry.when}</span><span className="rounded-full bg-muted px-2 py-1">{entry.status}</span></span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </BentoCard>
      <button onClick={onNewAnalysis} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"><Plus size={16} /> Nouvelle analyse</button>
    </>
  );
}

function Profile() {
  const { user, entries, mode } = useAnalysisStore();
  const name = user?.name || user?.email?.split("@")[0] || "";
  const initials = (name || "G").split(/\s+/).map((part) => part[0]?.toUpperCase() ?? "").slice(0, 2).join("") || "G";
  return (
    <>
      <Title title={name ? `Bonjour, ${name}.` : "Bonjour."} sub={user?.email ?? "Votre espace Gabriel"} />
      <div className="grid grid-cols-2 gap-3">
        <BentoCard variant="neon" className="col-span-2 p-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 ring-2 ring-card"><AvatarFallback>{initials}</AvatarFallback></Avatar>
            <div><p className="text-xl font-medium tracking-tight">{name || "Votre compte"}</p>{user?.email && <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>}</div>
          </div>
        </BentoCard>
        <BentoCard><p className="text-xs text-muted-foreground">Analyses</p><p className="mt-3 text-3xl font-light">{mode === "live" ? entries.length : "—"}</p><p className="mt-1 text-xs text-muted-foreground">dans votre historique</p></BentoCard>
        <BentoCard className="col-span-2"><CardLabel icon={<Sparkles size={13} />}>Votre espace Gabriel</CardLabel><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Vos crédits et votre profil business sont dans la version connectée.</p></BentoCard>
      </div>
    </>
  );
}

function NewAnalysisDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (open: boolean) => void; onAdd: (urls: string[]) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-[26px] p-5 sm:max-w-[400px]">
        <DialogHeader className="pr-8 text-left">
          <span className="mb-2 grid h-10 w-10 place-items-center rounded-2xl bg-pastel"><Link2 size={18} /></span>
          <DialogTitle className="text-xl font-medium">Nouvelle analyse</DialogTitle>
          <DialogDescription className="leading-relaxed">Ajoutez une ou plusieurs vidéos pour préparer leur synthèse. L’analyse automatique n’est pas connectée dans cette démo.</DialogDescription>
        </DialogHeader>
        <VideoLinkComposer mode="dialog" onSubmit={onAdd} />
      </DialogContent>
    </Dialog>
  );
}
