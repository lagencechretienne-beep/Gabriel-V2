import { AlertCircle, Check, LoaderCircle, Youtube } from "lucide-react";
import { useAnalysisStore } from "@/data/analysis-context";
import { cn } from "@/lib/utils";

/* Étapes réelles de l'analyse (mêmes noms que la version ordinateur : Collecte, Analyse, Interprétation). */
const STEPS = [
  { title: "Collecte des commentaires", text: "Lecture des commentaires de la vidéo" },
  { title: "Analyse des émotions", text: "Mesure des émotions, de la tonalité et des signaux" },
  { title: "Construction des personas", text: "Personas, peurs et désirs de votre audience" },
] as const;

/** Libellés français des étapes du pipeline (codes envoyés par le serveur). Un code inconnu n'est jamais affiché. */
const STEP_LABELS: Record<string, string> = {
  collecte: "Lecture des commentaires de la vidéo…",
  reprise: "Reprise de votre analyse…",
  demarrage: "Démarrage de l’analyse…",
  nlp: "Lecture du langage des commentaires…",
  scoring: "Mesure des émotions et de la tonalité…",
  rag: "Rapprochement avec la base de connaissances de Gabriel…",
  llm_principal: "Interprétation de la psychologie de l’audience…",
  llm_paralleles: "Construction des personas et des recommandations…",
  assemblage: "Assemblage du résultat…",
};

/** La collecte précède le job : tant que le serveur n'a pas démarré le traitement, on est à l'étape 1. */
const stageFor = (status: string, progress: number) => (status === "starting" ? 0 : progress < 35 ? 1 : 2);

/** Écran d'attente : étapes visibles, jamais un simple spinner. Aucun chiffre inventé. */
export function AnalysisProgress({ onDismiss }: { onDismiss: () => void }) {
  const { launch, startAnalysis } = useAnalysisStore();

  if (launch.status === "error") {
    return (
      <section className="mx-auto max-w-[420px] pt-10" aria-live="polite">
        <span className="grid h-11 w-11 place-items-center rounded-[14px] border border-dashed border-muted-foreground/40"><AlertCircle size={19} /></span>
        <h1 className="mt-5 text-[26px] font-medium leading-tight tracking-[-0.03em]">L’analyse n’a pas pu aboutir</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{launch.error}</p>
        <div className="mt-6 space-y-2">
          {launch.errorCode === "credits" || launch.errorCode === "limit" ? (
            <a href="/tarifs" className="flex h-12 w-full items-center justify-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">Voir les tarifs</a>
          ) : (
            <button onClick={() => void startAnalysis(launch.url)} className="flex h-12 w-full items-center justify-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">Réessayer</button>
          )}
          <button onClick={onDismiss} className="flex min-h-11 w-full items-center justify-center text-sm text-muted-foreground">Revenir à l’accueil</button>
        </div>
      </section>
    );
  }

  const current = stageFor(launch.status, launch.progress);
  const stepLabel = STEP_LABELS[launch.step] ?? "";
  return (
    <section className="mx-auto max-w-[420px] pb-10 pt-6" role="status" aria-live="polite" aria-label="Analyse en cours">
      <h1 className="text-[28px] font-medium leading-[1.06] tracking-[-0.04em]">
        <span className="block text-muted-foreground">Décryptage de</span>
        <span className="block">votre audience…</span>
      </h1>

      {launch.videoId && (
        <div className="mt-5 flex items-center gap-3 rounded-[20px] bg-card p-3 shadow-[var(--shadow-soft)]">
          <img src={`https://i.ytimg.com/vi/${launch.videoId}/hqdefault.jpg`} alt="Miniature de la vidéo analysée" className="h-12 w-12 shrink-0 rounded-[12px] object-cover" />
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"><Youtube size={13} className="shrink-0" /> youtube.com/watch?v={launch.videoId}</p>
        </div>
      )}

      <ol className="mt-7 space-y-6">
        {STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.title} className={cn("flex items-start gap-3", index > current && "opacity-40")}>
              <span className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", done ? "border-foreground bg-foreground text-background" : "border-border")}>
                {done ? <Check size={13} aria-hidden="true" /> : active ? <LoaderCircle size={13} className="animate-spin" aria-hidden="true" /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-medium leading-snug">{step.title}</span>
                {(done || active) && <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{step.text}</span>}
                {active && stepLabel && <span className="mt-1 block text-xs text-muted-foreground">{stepLabel}</span>}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        Gabriel transforme des commentaires en émotions, en peurs et en profils. Une analyse prend en général entre 1 et 4 minutes.
      </p>
    </section>
  );
}
