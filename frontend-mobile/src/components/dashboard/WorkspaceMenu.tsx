import { useEffect, useMemo, useRef, useState } from "react";
import { History, Home, Mail, Plus, Search, Settings, UserRound, X } from "lucide-react";
import type { Tab } from "@/components/dashboard/BottomNav";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { HistoryEntry } from "@/data/analysis-data";
import { cn } from "@/lib/utils";

type WorkspaceMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: Tab;
  entries: HistoryEntry[];
  onNavigate: (tab: Tab) => void;
  onNewAnalysis: () => void;
  onOpenEntry?: (id: string) => void;
  /** Analyse ouverte : mise en avant dans la liste. */
  activeId?: string | undefined;
  /** Miniature de l'analyse ouverte : le fond du menu en prend la teinte. */
  backdrop?: string | null | undefined;
};

// shortcut: adresse de contact encore à fournir — tant qu'elle est vide, le mail s'ouvre sans destinataire.
const CONTACT_EMAIL = "";

const NAV: Array<{ id: Tab; label: string; icon: typeof Home }> = [
  { id: "accueil", label: "Accueil", icon: Home },
  { id: "activite", label: "Historique", icon: History },
  { id: "profil", label: "Mon profil", icon: UserRound },
];

/** Menu plein écran : trois destinations, les analyses en texte simple, une action flottante. */
export function WorkspaceMenu({ open, onOpenChange, tab, entries, onNavigate, onNewAnalysis, onOpenEntry, activeId, backdrop }: WorkspaceMenuProps) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) { setQuery(""); setSearching(false); }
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

  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase("fr");
    return search ? entries.filter((e) => e.title.toLocaleLowerCase("fr").includes(search)) : entries;
  }, [entries, query]);

  const openSearch = () => {
    setSearching(true);
    window.setTimeout(() => searchRef.current?.focus(), 30);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-full max-w-none gap-0 overflow-hidden border-r-0 bg-background p-0 sm:max-w-none min-[641px]:w-[400px] [&>button:first-child]:hidden"
      >
        {/* Fond adaptatif : la miniature de l'analyse ouverte, très floue, colore légèrement le menu. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {backdrop ? (
            <img src={backdrop} alt="" className="absolute -left-1/4 top-1/4 h-[70%] w-[150%] scale-125 object-cover opacity-[0.18] blur-3xl" />
          ) : (
            <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-pastel opacity-70 blur-3xl" />
          )}
          <div className="absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-muted/80 to-transparent" />
        </div>

        <div className="relative flex h-full flex-col">
          <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-32 pt-[max(env(safe-area-inset-top),1.25rem)]">
            <SheetHeader className="sr-only">
              <SheetTitle>Menu</SheetTitle>
              <SheetDescription>Naviguez dans Gabriel et retrouvez vos analyses.</SheetDescription>
            </SheetHeader>
            <button type="button" onClick={() => onOpenChange(false)} aria-label="Fermer le menu" className="mb-6 grid h-11 w-11 place-items-center rounded-full bg-foreground/[0.07] text-foreground transition-transform active:scale-95">
              <X size={18} strokeWidth={1.7} />
            </button>

            <nav aria-label="Navigation principale du menu" className="space-y-2">
              {NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={tab === id ? "page" : undefined}
                  className="group flex h-12 w-full items-center gap-4 text-left text-[22px] font-medium tracking-[-0.02em] transition-opacity active:opacity-60"
                >
                  <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors", tab === id ? "bg-foreground text-background" : "bg-foreground/[0.07] text-foreground/70")}><Icon size={18} strokeWidth={1.7} /></span>{label}
                </button>
              ))}
            </nav>

            {searching && (
              <div className="animate-fade relative mt-6">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} strokeWidth={1.6} />
                <label htmlFor="workspace-search" className="sr-only">Rechercher une analyse</label>
                <input
                  ref={searchRef}
                  id="workspace-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Rechercher une analyse"
                  autoComplete="off"
                  className="h-11 w-full rounded-full border border-border bg-card/80 pl-10 pr-4 text-[15px] outline-none placeholder:text-muted-foreground focus:border-foreground/30"
                />
              </div>
            )}

            <section aria-labelledby="menu-analyses-title" className="mt-8">
              <h2 id="menu-analyses-title" className="text-[15px] font-medium">Analyses récentes</h2>
              {filtered.length > 0 ? (
                <ul className="mt-2">
                  {filtered.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => (onOpenEntry ? onOpenEntry(entry.id) : onNavigate("activite"))}
                        aria-current={entry.id === activeId ? "true" : undefined}
                        className={cn(
                          "-mx-3 flex min-h-11 w-[calc(100%+1.5rem)] items-center rounded-xl px-3 py-2 text-left text-[16px] leading-snug transition-colors active:bg-muted",
                          entry.id === activeId && "bg-card/80 font-medium",
                        )}
                      >
                        <span className="line-clamp-1">{entry.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : query ? (
                <div className="mt-3">
                  <p className="text-sm text-muted-foreground">Aucune analyse ne correspond à cette recherche.</p>
                  <button type="button" onClick={() => setQuery("")} className="mt-1 min-h-11 text-sm font-medium underline underline-offset-4">Effacer la recherche</button>
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Vos analyses apparaîtront ici.</p>
              )}
            </section>

          </div>

          {/* Actions flottantes, comme une barre d'outils posée sur le contenu. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-background via-background/90 to-transparent px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-10">
            <button type="button" onClick={onNewAnalysis} className="pointer-events-auto flex h-12 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-[15px] font-medium text-primary-foreground shadow-[0_8px_24px_-10px_oklch(0_0_0/35%)] transition-transform active:scale-95">
              <Plus size={18} strokeWidth={1.8} /> Nouvelle analyse
            </button>
            <div className="pointer-events-auto flex h-12 items-center gap-1 rounded-full border border-border bg-card px-1.5 shadow-[0_8px_24px_-12px_oklch(0_0_0/25%)]">
              <button type="button" onClick={openSearch} aria-label="Rechercher" className="grid h-10 w-10 place-items-center rounded-full transition-colors active:bg-muted"><Search size={19} strokeWidth={1.6} /></button>
              <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Contact Gabriel")}`} aria-label="Nous contacter" className="grid h-10 w-10 place-items-center rounded-full transition-colors active:bg-muted"><Mail size={19} strokeWidth={1.6} /></a>
              <button type="button" onClick={() => onNavigate("profil")} aria-label="Paramètres" className="grid h-10 w-10 place-items-center rounded-full transition-colors active:bg-muted"><Settings size={19} strokeWidth={1.6} /></button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
