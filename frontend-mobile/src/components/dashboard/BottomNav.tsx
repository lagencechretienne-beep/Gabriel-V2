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
    <nav aria-label="Navigation principale" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/85 px-4 pt-2 backdrop-blur-xl min-[641px]:hidden">
      <ul className="mx-auto grid max-w-[430px] grid-cols-4 gap-1">
        {items.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <li key={id}>
              <button onClick={() => onChange(id)} aria-current={active ? "page" : undefined}
                className={cn("flex h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium transition-all active:scale-95",
                  active ? "bg-pastel text-foreground" : "text-muted-foreground")}>
                <Icon size={20} strokeWidth={1.6} />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
