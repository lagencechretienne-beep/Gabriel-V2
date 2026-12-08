import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronRight, FolderClosed, Home, Moon, MoreHorizontal, Search, Sun } from "lucide-react";
import { fetchWorkspaces, type Workspace } from "@/lib/api";
import type { HistoryEntry } from "@/data/analysis-data";
import { cn } from "@/lib/utils";

/** Un espace = un projet : une audience comprise, une décision, des contenus. */
export type Space = {
  id: string;
  /** Dossier côté serveur, s'il existe (le Créateur en a besoin pour lire le contexte). */
  folderId: string | null;
  title: string;
  analysisId: string;
  meta: string;
  stages: { psychologue: boolean; stratege: boolean; createur: boolean };
  /** Dernier contenu écrit par le Créateur dans cet espace (identifiant du travail, relu sur le serveur). */
  creatorJob: string | null;
};

const DEFAULT_TITLES = new Set(["nouvelle analyse", "workspace sans titre", "nouvel espace de travail", "nouvel espace", ""]);

/**
 * Construit les espaces : un par analyse, dans l'ordre de l'historique (le plus récent d'abord).
 * Si l'analyse a un dossier côté serveur, l'espace en reprend le nom (s'il en a un vrai) et l'avancement ;
 * sinon l'espace porte le titre de la vidéo. Les dossiers archivés sont masqués.
 */
export function toSpaces(workspaces: Workspace[], entries: HistoryEntry[]): Space[] {
  const byAnalysis = new Map(workspaces.filter((w) => w.analysis_id).map((w) => [w.analysis_id!, w]));
  const spaces: Space[] = [];
  for (const entry of entries) {
    const w = byAnalysis.get(entry.id);
    if (w?.status === "archived") continue;
    const own = (w?.title ?? "").trim();
    spaces.push({
      id: w?.folder_id ?? `analyse-${entry.id}`,
      folderId: w?.folder_id ?? null,
      title: own && !DEFAULT_TITLES.has(own.toLocaleLowerCase("fr")) ? own : entry.title || "Analyse sans titre",
      analysisId: entry.id,
      meta: entry.when,
      stages: { psychologue: true, stratege: Boolean(w?.strategy_id) || entry.status === "Stratégie prête", createur: Boolean(w?.creator_output_id) },
      creatorJob: w?.creator_output_id || null,
    });
  }
  return spaces;
}

/** Démonstration : chaque analyse de l'historique forme un espace. */
function demoSpaces(entries: HistoryEntry[]): Space[] {
  return entries.map((e, i) => ({
    id: `demo-${e.id}`, folderId: null, title: e.title, analysisId: e.id, meta: e.when,
    stages: { psychologue: true, stratege: i % 2 === 0, createur: i === 0 },
    creatorJob: null,
  }));
}

function useSpaces(live: boolean, entries: HistoryEntry[]) {
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(live ? null : []);
  useEffect(() => {
    if (!live) return;
    let alive = true;
    void fetchWorkspaces().then((list) => { if (alive) setWorkspaces(list); });
    return () => { alive = false; };
  }, [live]);
  const spaces = useMemo(() => (live ? toSpaces(workspaces ?? [], entries) : demoSpaces(entries)), [live, workspaces, entries]);
  return { spaces, loading: live && workspaces === null };
}

const STAGES = [
  ["psychologue", "Audience"],
  ["stratege", "Stratégie"],
  ["createur", "Contenus"],
] as const;

function StageDots({ stages }: { stages: Space["stages"] }) {
  const done = STAGES.filter(([k]) => stages[k]).length;
  return (
    <span className="flex items-center gap-1" aria-label={`${done} étape${done > 1 ? "s" : ""} sur 3`}>
      {STAGES.map(([k]) => <span key={k} className={cn("h-1.5 w-1.5 rounded-full", stages[k] ? "bg-leaf" : "bg-border")} />)}
    </span>
  );
}

function PageTitle({ children, sub, small }: { children: string; sub?: string; small?: boolean }) {
  return (
    <div className="pb-4 pt-3">
      <h1 className={small ? "line-clamp-3 text-balance text-[20px] font-medium leading-tight tracking-[-0.02em]" : "text-[26px] font-medium tracking-[-0.03em]"}>{children}</h1>
      {sub && <p className="mt-1 text-[13px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function SpacesScreen({ live, entries, onOpenSpace }: { live: boolean; entries: HistoryEntry[]; onOpenSpace: (space: Space) => void }) {
  const { spaces, loading } = useSpaces(live, entries);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fr");
    return q ? spaces.filter((s) => s.title.toLocaleLowerCase("fr").includes(q)) : spaces;
  }, [spaces, query]);

  return (
    <section className="animate-fade pb-24">
      <PageTitle sub="Un espace par projet : l’audience, la stratégie, les contenus.">Espaces</PageTitle>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} strokeWidth={1.6} />
        <label htmlFor="spaces-search" className="sr-only">Rechercher un espace</label>
        <input id="spaces-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher" autoComplete="off"
          className="h-10 w-full rounded-full bg-muted pl-10 pr-4 text-[14px] outline-none placeholder:text-muted-foreground" />
      </div>

      {loading ? (
        <ul aria-label="Chargement des espaces" className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => <li key={i} className="h-[60px] animate-pulse rounded-2xl bg-muted" />)}
        </ul>
      ) : shown.length > 0 ? (
        <ul className="mt-3 divide-y divide-border">
          {shown.map((space) => (
            <li key={space.id}>
              <button type="button" onClick={() => onOpenSpace(space)} className="flex min-h-[60px] w-full items-center gap-3 py-2.5 text-left transition-opacity active:opacity-60">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-muted"><FolderClosed size={17} strokeWidth={1.6} /></span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-[15px]">{space.title}</span>
                  <span className="mt-1 flex items-center gap-2 text-[12px] text-muted-foreground"><StageDots stages={space.stages} />{space.meta}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-center text-sm text-muted-foreground">{query ? "Aucun espace ne correspond." : "Votre premier espace apparaîtra après votre première analyse."}</p>
      )}
    </section>
  );
}

export function SpaceDetail({ space, onBack, onOpenAnalysis, onOpenStrategy, onOpenCreator }: {
  space: Space;
  onBack: () => void;
  onOpenAnalysis: () => void;
  onOpenStrategy: () => void;
  onOpenCreator: () => void;
}) {
  const steps = [
    { key: "psychologue" as const, title: "Audience comprise", todo: "Analyser l’audience", text: "Émotions, personas, courants de pensée.", action: onOpenAnalysis, cta: "Ouvrir" },
    { key: "stratege" as const, title: "Stratégie décidée", todo: "Décider avec le Stratège", text: "Quoi vendre, à qui, cette semaine.", action: onOpenStrategy, cta: space.stages.stratege ? "Ouvrir" : "Commencer" },
    { key: "createur" as const, title: "Contenus écrits", todo: "Écrire avec le Créateur", text: "Scripts, posts, emails : prêts à publier.", action: onOpenCreator, cta: space.stages.createur ? "Ouvrir" : "Commencer" },
  ];
  const next = steps.find((s) => !space.stages[s.key]);

  return (
    <section className="animate-fade pb-24">
      <button type="button" onClick={onBack} className="-ml-2 flex h-10 items-center gap-1.5 rounded-full px-2 text-[13px] text-muted-foreground active:bg-muted"><ArrowLeft size={16} /> Espaces</button>
      <PageTitle small sub={next ? `Prochaine étape : ${next.todo.toLocaleLowerCase("fr")}` : "Projet complet."}>{space.title}</PageTitle>

      <ol className="relative mt-2 space-y-1 before:absolute before:bottom-6 before:left-[15px] before:top-6 before:w-px before:bg-border">
        {steps.map((step) => {
          const done = space.stages[step.key];
          const isNext = step === next;
          return (
            <li key={step.key} className="relative flex items-start gap-3 py-3">
              <span className={cn("relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border", done ? "border-leaf bg-leaf text-white" : isNext ? "border-foreground bg-background" : "border-border bg-background")}>
                {done ? <Check size={15} strokeWidth={2} /> : <span className={cn("h-1.5 w-1.5 rounded-full", isNext ? "bg-foreground" : "bg-border")} />}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className={cn("text-[15px] font-medium", !done && !isNext && "text-muted-foreground")}>{done ? step.title : step.todo}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{step.text}</p>
              </div>
              <button type="button" onClick={step.action}
                aria-label={`${step.cta} : ${done ? step.title : step.todo}`}
                className={cn("mt-0.5 h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition-transform active:scale-95 disabled:opacity-40",
                  isNext ? "bg-primary text-primary-foreground" : "bg-muted")}>
                {step.cta}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

type MoreItem = { label: string; hint?: string | undefined; onClick: () => void; disabled?: boolean };

export function MoreScreen({ live, credits, onRefreshCredits, onProfile, onHistory, onCreator, dark = false, onToggleDark }: {
  live: boolean;
  credits: number | null;
  onRefreshCredits?: (() => void) | undefined;
  onProfile: () => void;
  onHistory: () => void;
  onCreator: () => void;
  dark?: boolean;
  onToggleDark?: (() => void) | undefined;
}) {
  useEffect(() => { if (live) onRefreshCredits?.(); }, [live, onRefreshCredits]);
  const groups: Array<{ title: string; items: MoreItem[]; note?: string }> = [
    { title: "Compte", items: [
      { label: "Mon profil", onClick: onProfile },
      { label: "Crédits", hint: credits !== null ? String(credits) : undefined, onClick: onProfile },
      { label: "Toutes mes analyses", onClick: onHistory },
    ] },
    { title: "Agents", items: [
      { label: "Le Créateur", hint: "Scripts, posts, emails", onClick: onCreator },
    ] },
    { title: "Application", items: [
      ...(onToggleDark ? [{ label: "Apparence", hint: dark ? "Noir" : "Clair", onClick: onToggleDark }] : []),
      { label: "Nous contacter", onClick: () => { window.location.href = `mailto:?subject=${encodeURIComponent("Contact Gabriel")}`; } },
    ] },
  ];

  return (
    <section className="animate-fade pb-24">
      <PageTitle>Plus</PageTitle>
      <div className="space-y-6">
        {groups.map((g) => (
          <div key={g.title}>
            <h2 className="text-[13px] text-muted-foreground">{g.title}</h2>
            <ul className="mt-1.5 overflow-hidden rounded-2xl bg-muted/70">
              {g.items.map((item) => (
                <li key={item.label} className="border-b border-background last:border-b-0">
                  <button type="button" onClick={item.onClick} disabled={item.disabled}
                    className="flex min-h-12 w-full items-center justify-between px-4 text-left text-[15px] transition-colors enabled:active:bg-muted disabled:opacity-40">
                    {item.label}
                    <span className="flex items-center gap-2 text-[13px] tabular-nums text-muted-foreground">{item.hint}<ChevronRight size={15} /></span>
                  </button>
                </li>
              ))}
            </ul>
            {g.note && <p className="mt-1.5 px-1 text-[12px] text-muted-foreground">{g.note}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Barre du bas, discrète : trois icônes. */
export function HomeDock({ current, onHome, onSpaces, onMore, dark = false, onToggleDark }: { current: "accueil" | "espaces" | "plus"; onHome: () => void; onSpaces: () => void; onMore: () => void; dark?: boolean; onToggleDark?: () => void }) {
  const items = [
    { id: "accueil" as const, label: "Accueil", icon: Home, onClick: onHome },
    { id: "espaces" as const, label: "Espaces", icon: FolderClosed, onClick: onSpaces },
    { id: "plus" as const, label: "Plus", icon: MoreHorizontal, onClick: onMore },
  ];
  return (
    // Boutons ronds flottants, comme le rail de la version ordinateur : un seul actif, en noir.
    <nav aria-label="Navigation de l’accueil" className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background from-60% to-transparent pt-3 min-[641px]:hidden">
      <ul className="mx-auto flex h-14 items-center justify-center gap-4">
        {items.map(({ id, label, icon: Icon, onClick }) => (
          <li key={id}>
            <button type="button" onClick={onClick} aria-label={label} aria-current={current === id ? "page" : undefined}
              className={cn("grid h-12 w-12 place-items-center rounded-full transition-[background-color,color,transform] duration-200 active:scale-95", current === id ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>
              <Icon size={19} strokeWidth={1.7} />
            </button>
          </li>
        ))}
        {/* Le choix de la couleur suit les boutons, comme sur ordinateur. */}
        {onToggleDark && (
          <li>
            <button type="button" onClick={onToggleDark} aria-label="Changer le thème" aria-pressed={dark}
              className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground transition-transform active:scale-95">
              {dark ? <Sun size={19} strokeWidth={1.7} /> : <Moon size={19} strokeWidth={1.7} />}
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
