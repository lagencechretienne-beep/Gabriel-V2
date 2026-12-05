import { CornerDownRight } from "lucide-react";
import { DigitalMorph } from "@/components/dashboard/DigitalMorph";
import { VideoLinkComposer } from "@/components/dashboard/VideoLinkComposer";
import type { HistoryEntry } from "@/data/analysis-data";

type WelcomeScreenProps = {
  onAnalyze: (urls: string[]) => void;
  /** Analyses récentes : proposées en reprise rapide au-dessus de la barre de saisie. */
  recent?: HistoryEntry[] | undefined;
  onOpenEntry?: ((id: string) => void) | undefined;
};

/** Accueil : une question, une barre de saisie, et ce qu'on peut reprendre. Rien d'autre. */
export function WelcomeScreen({ onAnalyze, recent = [], onOpenEntry }: WelcomeScreenProps) {
  const resume = onOpenEntry ? recent.slice(0, 3) : [];
  return (
    <section className="animate-fade flex min-h-[calc(100dvh-4.5rem)] flex-col pb-[calc(max(env(safe-area-inset-bottom),0.5rem)+3.5rem)] min-[641px]:min-h-[calc(100dvh-7rem)] min-[641px]:pb-6">
      <div className="my-auto flex flex-col items-center pt-6 text-center">
        <div className="h-[104px] w-[168px] opacity-90 min-[641px]:h-[180px] min-[641px]:w-[280px]">
          <DigitalMorph />
        </div>
        <p className="mt-3 text-[13px] text-muted-foreground">Psychologie avancée.</p>
        <h1 className="mt-1.5 max-w-[300px] text-balance text-[24px] font-medium leading-[1.15] tracking-[-0.03em] min-[641px]:max-w-[420px] min-[641px]:text-[32px]">
          Quelle audience on comprend aujourd’hui&nbsp;?
        </h1>
      </div>

      {resume.length > 0 && (
        <div aria-label="Reprendre une analyse" role="group" className="-mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {resume.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onOpenEntry?.(entry.id)}
              className="flex h-9 max-w-[240px] shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[13px] transition-colors active:bg-muted"
            >
              <CornerDownRight size={13} strokeWidth={1.7} className="shrink-0 text-muted-foreground" aria-hidden />
              <span className="truncate">Reprendre « {entry.title} »</span>
            </button>
          ))}
        </div>
      )}

      <VideoLinkComposer mode="welcome" onSubmit={onAnalyze} />

    </section>
  );
}
