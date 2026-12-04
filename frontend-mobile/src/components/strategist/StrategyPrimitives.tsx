import type { ReactNode } from "react";
import { Check, Info, Youtube } from "lucide-react";
import { useAnalysisData } from "@/data/analysis-context";
import { cn } from "@/lib/utils";

export function StrategyTitle({ eyebrow, first, second, description }: { eyebrow?: string; first: string; second?: string; description?: string }) {
  return (
    <section className="animate-rise pb-5 pt-6">
      {eyebrow && <p className="mb-3 text-sm text-muted-foreground">{eyebrow}</p>}
      <h1 className="text-[27px] font-medium leading-[1.12] tracking-[-0.035em] text-foreground">
        <span className={cn("block font-normal", second && "text-muted-foreground/70")}>{first}</span>
        {second && <span className="mt-0.5 block">{second}</span>}
      </h1>
      {description && <p className="mt-3 max-w-[620px] text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
    </section>
  );
}

export function BenefitNote({ children }: { children: ReactNode }) {
  return <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info size={14} className="mt-0.5 shrink-0" /> <span><strong className="font-medium text-foreground">Ce que vous y gagnez · </strong>{children}</span></p>;
}

export function ExampleBadge() {
  return <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">Exemple</span>;
}

export function ConfidenceBar({ value, label }: { value: number; label: string }) {
  const active = Math.round((Math.max(0, Math.min(100, value)) / 100) * 24);
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-[32px] font-light leading-none tracking-[-0.04em]">{value}<span className="ml-1 text-base">%</span></span>
      </div>
      <div className="mt-3 grid grid-cols-24 gap-[3px]" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        {Array.from({ length: 24 }, (_, index) => <span key={index} className={cn("h-2 rounded-full", index < active ? "bg-leaf" : "bg-muted")} />)}
      </div>
    </div>
  );
}

export function StrategyContextCard({ compact = false }: { compact?: boolean }) {
  const { analysis } = useAnalysisData();
  return (
    <div className="flex items-center gap-3 rounded-[20px] bg-card p-3 shadow-[var(--shadow-soft)]">
      {analysis.thumbnail && <img src={analysis.thumbnail} alt="Miniature de la vidéo analysée" className={cn("shrink-0 rounded-[14px] object-cover", compact ? "h-11 w-11" : "h-14 w-14")} />}
      <div className="min-w-0">
        <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Youtube size={13} /> Analyse Psychologue</p>
        <p className="line-clamp-2 text-sm font-medium leading-snug">{analysis.title}</p>
        {analysis.commentsRead !== null && <p className="mt-1 text-xs text-muted-foreground">{analysis.commentsRead} commentaires lus</p>}
      </div>
    </div>
  );
}

export function UnderstandingLists({ understood, remaining, compact = false }: { understood: readonly string[]; remaining: readonly string[]; compact?: boolean }) {
  return (
    <div className={cn("grid gap-5", !compact && "min-[641px]:grid-cols-1")}>
      <div>
        <p className="mb-2.5 text-xs font-medium">Déjà compris</p>
        {understood.length === 0 ? <p className="text-sm text-muted-foreground">Rien pour le moment.</p> : (
          <ul className="space-y-2">{understood.map((item) => <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pastel text-foreground"><Check size={12} /></span>{item}</li>)}</ul>
        )}
      </div>
      <div>
        <p className="mb-2.5 text-xs font-medium">À éclaircir</p>
        {remaining.length === 0 ? <p className="text-sm text-muted-foreground">Toutes les dimensions sont documentées.</p> : (
          <ul className="space-y-2">{remaining.map((item) => <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground"><span className="h-4 w-4 shrink-0 rounded-full border border-muted-foreground/30" />{item}</li>)}</ul>
        )}
      </div>
    </div>
  );
}

export function DetailRows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return <dl className="space-y-4">{rows.map(([label, value]) => <div key={label}><dt className="text-sm font-medium">{label}</dt><dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{value}</dd></div>)}</dl>;
}

export function VoiceWave({ active = true }: { active?: boolean }) {
  return <span className="flex h-6 items-center gap-1" aria-hidden="true">{[12, 22, 16, 26, 14, 20, 10].map((height, index) => <span key={index} style={{ height, animationDelay: `${index * 90}ms` }} className={cn("w-[3px] rounded-full bg-leaf", active && "animate-pulse")} />)}</span>;
}
