import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function BentoCard({ className, children, delay = 0, variant = "white" }: { className?: string; children: ReactNode; delay?: number; variant?: "white" | "muted" | "neon" | "dark" }) {
  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "animate-rise relative overflow-hidden rounded-[22px] p-4",
        variant === "white" && "border border-border bg-card",
        variant === "muted" && "bg-muted",
        variant === "neon" && "glass-neon",
        variant === "dark" && "bg-primary text-primary-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardLabel({ icon, children, invert }: { icon: ReactNode; children: ReactNode; invert?: boolean }) {
  return (
    <div className={cn("card-label flex items-center gap-2 text-xs font-medium", invert ? "text-primary-foreground/70" : "text-muted-foreground")}>
      <span className={cn("card-label-icon grid h-7 w-7 shrink-0 place-items-center rounded-full", invert ? "bg-primary-foreground/10 text-primary-foreground" : "bg-primary text-primary-foreground")}>{icon}</span>
      <span className="truncate">{children}</span>
    </div>
  );
}

export function DemoBadge() {
  return <span className="shrink-0 rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-medium text-muted-foreground">Démo</span>;
}
