import { BarChart3, History, LayoutDashboard, User } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tab = "accueil" | "analyses" | "activite" | "profil" | "stratege" | "espaces" | "plus" | "createur";
const items = [
  { id: "accueil" as const, label: "Synthèse", icon: LayoutDashboard },
  { id: "analyses" as const, label: "Analyses", icon: BarChart3 },
  { id: "activite" as const, label: "Historique", icon: History },
  { id: "profil" as const, label: "Profil", icon: User },
];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    // Même langage que le dock de l'accueil : pastilles rondes, l'active en noir. Fond plein (le flou saccadait au défilement).
    <nav aria-label="Navigation principale" className="pb-safe fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-background from-60% to-transparent px-4 pt-3 min-[641px]:hidden">
      <ul className="mx-auto grid max-w-[360px] grid-cols-4 gap-1">
        {items.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <li key={id}>
              <button onClick={() => onChange(id)} aria-current={active ? "page" : undefined}
                className={cn("flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:scale-95",
                  active ? "text-foreground" : "text-muted-foreground")}>
                <span className={cn("grid h-10 w-10 place-items-center rounded-full transition-colors duration-200", active ? "bg-foreground text-background" : "bg-muted")}><Icon size={18} strokeWidth={1.7} /></span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
