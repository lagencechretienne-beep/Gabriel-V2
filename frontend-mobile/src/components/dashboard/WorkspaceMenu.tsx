import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  BookOpen,
  Check,
  Home,
  LayoutGrid,
  Plus,
  ScanSearch,
  Search,
  UsersRound,
} from "lucide-react";
import type { Tab } from "@/components/dashboard/BottomNav";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { HistoryEntry } from "@/data/analysis-data";
import { cn } from "@/lib/utils";

type WorkspaceEntry = HistoryEntry;

type WorkspaceMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: Tab;
  entries: WorkspaceEntry[];
  onNavigate: (tab: Tab) => void;
  onNewAnalysis: () => void;
  onOpenEntry?: (id: string) => void;
  /** Produit connecté : ouvre un écran de la version actuelle (Créateur, Cross Analyses…). */
  onOpenDesktop?: ((target: { agent?: "createur" | "conversation"; section?: "cross" | "strategies" | "library" }) => void) | undefined;
};

const shortcuts = [
  { id: "accueil", label: "Accueil", icon: Home },
  { id: "analyses", label: "Analyses", icon: Activity },
  { id: "scan", label: "Nouvelle analyse", icon: ScanSearch },
  { id: "activite", label: "Historique", icon: Archive },
  { id: "espaces", label: "Espaces", icon: LayoutGrid },
  { id: "lecture", label: "Lecture détaillée", icon: BookOpen, tab: "analyses" },
] as const;

function initials(title: string) {
  return title
    .split(/\s+/)
    .filter((word) => word.length > 1)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export function WorkspaceMenu({
  open,
  onOpenChange,
  tab,
  entries,
  onNavigate,
  onNewAnalysis,
  onOpenEntry,
  onOpenDesktop,
}: WorkspaceMenuProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onNewAnalysis();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [onNewAnalysis, open]);

  const filteredEntries = useMemo(() => {
    const search = query.trim().toLocaleLowerCase("fr");
    if (!search) return entries;
    return entries.filter((entry) => entry.title.toLocaleLowerCase("fr").includes(search));
  }, [entries, query]);

  const showCurrentSpace = "nouvelle analyse".includes(query.trim().toLocaleLowerCase("fr"));
  const hasResults = showCurrentSpace || filteredEntries.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-[calc(100vw-12px)] max-w-[430px] gap-0 overflow-y-auto rounded-r-[28px] border-r-0 bg-card p-4 pb-[max(env(safe-area-inset-bottom),1rem)] min-[641px]:w-[380px] min-[641px]:p-6 [&>button:first-child]:right-2 [&>button:first-child]:top-2 [&>button:first-child]:grid [&>button:first-child]:h-11 [&>button:first-child]:w-11 [&>button:first-child]:place-items-center [&>button:first-child]:rounded-full"
      >
        <SheetHeader className="space-y-0.5 pr-10 text-left">
          <p className="text-xs text-muted-foreground">Organisation</p>
          <SheetTitle className="text-[27px] font-medium leading-tight tracking-[-0.04em]">Espaces</SheetTitle>
          <SheetDescription className="sr-only">Recherchez un espace ou ouvrez une analyse Gabriel.</SheetDescription>
        </SheetHeader>

        <nav aria-label="Raccourcis de navigation" className="mt-5">
          <div className="grid grid-cols-7 gap-1">
            {shortcuts.map((shortcut) => {
              const Icon = shortcut.icon;
              const isSpaces = shortcut.id === "espaces";
              const destination: Tab = shortcut.id === "lecture" ? "analyses" : isSpaces || shortcut.id === "scan" ? "accueil" : shortcut.id;
              return (
                <button
                  key={shortcut.id}
                  type="button"
                  aria-label={shortcut.label}
                  aria-current={isSpaces ? "page" : shortcut.id !== "scan" && tab === destination ? "page" : undefined}
                  title={shortcut.label}
                  onClick={() => {
                    if (isSpaces) onOpenChange(false);
                    else if (shortcut.id === "scan") onNewAnalysis();
                    else onNavigate(destination);
                  }}
                  className={cn(
                    "grid h-11 w-full max-w-11 place-items-center justify-self-center rounded-xl transition-colors active:bg-pastel",
                    isSpaces ? "bg-muted" : "text-muted-foreground",
                  )}
                >
                  <Icon size={19} strokeWidth={1.5} />
                </button>
              );
            })}
            <button
              type="button"
              aria-label="Profil et crédits"
              title="Profil et crédits"
              aria-current={tab === "profil" ? "page" : undefined}
              onClick={() => onNavigate("profil")}
              className="grid h-11 w-full max-w-11 place-items-center justify-self-center rounded-xl text-muted-foreground transition-colors active:bg-pastel"
            >
              <UsersRound size={19} strokeWidth={1.5} />
            </button>
          </div>
        </nav>

        <div className="relative mt-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} strokeWidth={1.5} />
          <label htmlFor="workspace-search" className="sr-only">Rechercher un espace</label>
          <input
            id="workspace-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un espace"
            autoComplete="off"
            className="h-12 w-full rounded-xl border border-input bg-card pl-11 pr-4 text-[15px] outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
          />
        </div>

        <button
          type="button"
          onClick={onNewAnalysis}
          className="mt-4 flex h-[52px] w-full items-center gap-3 rounded-xl border border-input bg-card px-4 text-left transition-colors active:bg-muted"
        >
          <Plus size={20} strokeWidth={1.4} />
          <span className="flex-1 text-[15px] font-medium">Nouvel espace</span>
          <kbd aria-hidden="true" className="bg-muted px-2 py-1 font-sans text-xs text-muted-foreground">⌘ K</kbd>
        </button>

        <section aria-labelledby="workspace-list-title" className="mt-6">
          <h2 id="workspace-list-title" className="px-2 text-xs text-muted-foreground">Vos espaces</h2>
          {hasResults ? (
            <ul className="mt-2 space-y-0.5">
              {showCurrentSpace && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate("accueil")}
                    className="flex min-h-[54px] w-full items-center gap-3 rounded-xl bg-muted/65 px-3 py-2.5 text-left shadow-[var(--shadow-soft)] transition-colors active:bg-pastel"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-medium">NA</span>
                    <span className="min-w-0 flex-1 truncate text-[15px]">Nouvelle analyse</span>
                    <Check size={19} strokeWidth={1.5} aria-label="Espace actif" />
                  </button>
                </li>
              )}
              {filteredEntries.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => (onOpenEntry ? onOpenEntry(entry.id) : onNavigate("activite"))}
                    className="flex min-h-[54px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors active:bg-muted"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-medium">{initials(entry.title)}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px] text-muted-foreground">{entry.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">Aucun espace ne correspond à cette recherche.</p>
              <button type="button" onClick={() => setQuery("")} className="mt-2 min-h-11 px-3 text-sm font-medium underline underline-offset-4">Effacer la recherche</button>
            </div>
          )}
        </section>

        {onOpenDesktop && (
          <section aria-labelledby="other-screens-title" className="mt-6 border-t border-border pt-5">
            <h2 id="other-screens-title" className="px-2 text-xs text-muted-foreground">Autres espaces de Gabriel</h2>
            <ul className="mt-2">
              {([
                ["Le Créateur", { agent: "createur" }],
                ["Conversation", { agent: "conversation" }],
                ["Cross Analyses", { section: "cross" }],
                ["Stratégies enregistrées", { section: "strategies" }],
                ["Bibliothèque", { section: "library" }],
              ] as const).map(([label, target]) => (
                <li key={label}>
                  <button type="button" onClick={() => onOpenDesktop(target)} className="flex min-h-11 w-full items-center px-3 text-left text-[15px] text-muted-foreground active:bg-muted">{label}</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </SheetContent>
    </Sheet>
  );
}
