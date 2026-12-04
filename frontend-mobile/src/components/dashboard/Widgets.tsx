import type { ReactNode } from "react";
import { Activity, Bell, Sparkles, Users } from "lucide-react";
import { useAnalysisData } from "@/data/analysis-context";
import { BentoCard, CardLabel } from "@/components/dashboard/BentoCard";

const formatValue = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

export function EmotionDial() {
  const { emotions } = useAnalysisData();
  const ticks = emotions.flatMap((emotion) =>
    Array.from({ length: Math.round(emotion.value * 0.72) }, () => emotion.color),
  );
  while (ticks.length < 72) ticks.push("var(--border)");

  return (
    <BentoCard variant="neon" className="gabriel-emotion-card p-5">
      <div aria-hidden className="animate-drift pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-neon opacity-60 blur-3xl" />
      <div className="gabriel-emotion-layout relative grid grid-cols-[minmax(120px,0.9fr)_minmax(0,1fr)] items-center gap-4">
        <div className="gabriel-emotion-dial relative mx-auto w-full max-w-[154px]">
          <svg viewBox="0 0 200 200" className="block w-full -rotate-90" role="img" aria-label="Répartition des émotions dominantes">
            <circle cx="100" cy="100" r="72" fill="var(--card)" fillOpacity="0.28" />
            {Array.from({ length: 72 }, (_, index) => (
              <line
                key={index}
                x1="100"
                y1="14"
                x2="100"
                y2="27"
                stroke={ticks[index] ?? "var(--border)"}
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${index * 5} 100 100)`}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-4xl font-light leading-none tracking-[-0.05em]">{formatValue(emotions[0]?.value ?? 0)}<span className="ml-0.5 text-lg text-muted-foreground">%</span></p>
            <p className="mt-2 text-xs text-muted-foreground">{emotions[0]?.label}</p>
          </div>
        </div>
        <ul className="gabriel-emotion-legend space-y-3">
          {emotions.map((emotion) => (
            <li key={emotion.id} className="flex items-center gap-2 text-xs">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: emotion.color }} />
              <span className="min-w-0 flex-1 truncate">{emotion.label}</span>
              <span className="shrink-0 font-medium tabular-nums">{formatValue(emotion.value)} %</span>
            </li>
          ))}
        </ul>
      </div>
    </BentoCard>
  );
}

export function ToneCard() {
  const { tones } = useAnalysisData();
  return (
    <BentoCard delay={100} className="gabriel-metric-card h-full p-4">
      <CardLabel icon={<Activity size={13} />}>Tonalité</CardLabel>
      {tones.length === 0 ? <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">La tonalité n’est pas disponible pour cette analyse.</p> : <>
      <div className="mt-5 flex h-2 gap-1 overflow-hidden rounded-full" aria-label="Répartition de la tonalité">
        {tones.map((tone) => (
          <span key={tone.id} style={{ width: `${tone.value}%`, backgroundColor: tone.color }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {tones.map((tone) => (
          <li key={tone.id} className="flex items-center gap-1.5 text-xs">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: tone.color }} />
            <span className="min-w-0 flex-1 text-muted-foreground">{tone.label}</span>
            <span className="font-medium tabular-nums">{formatValue(tone.value)} %</span>
          </li>
        ))}
      </ul>
      </>}
    </BentoCard>
  );
}

export function AudienceCard() {
  const { audience } = useAnalysisData();
  return (
    <BentoCard delay={160} className="gabriel-metric-card h-full p-4">
      <CardLabel icon={<Users size={13} />}>Audience</CardLabel>
      {!audience ? <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">La répartition hommes et femmes n’est pas disponible pour cette analyse.</p> : <>
      <div className="mt-5 flex h-2 gap-1 overflow-hidden rounded-full" aria-label="Répartition de l’audience">
        <span className="bg-primary" style={{ width: `${audience.men}%` }} />
        <span className="bg-leaf" style={{ width: `${audience.women}%` }} />
      </div>
      <ul className="mt-4 space-y-2.5 text-xs">
        <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-primary" /><span className="flex-1 text-muted-foreground">Hommes</span><strong className="font-medium">{audience.men} %</strong></li>
        <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-leaf" /><span className="flex-1 text-muted-foreground">Femmes</span><strong className="font-medium">{audience.women} %</strong></li>
      </ul>
      {audience.averageAge !== null && <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
        <span className="text-muted-foreground">Âge moyen</span>
        <strong className="font-medium">{audience.averageAge} ans</strong>
      </div>}
      <p className="mt-2 text-[10px] leading-snug text-muted-foreground">Estimation à partir des personas.</p>
      </>}
    </BentoCard>
  );
}

function BulletCard({ title, icon, items, emptyMessage }: { title: string; icon: ReactNode; items: string[]; emptyMessage: string }) {
  return (
    <BentoCard delay={220} className="h-full p-4">
      <CardLabel icon={icon}>{title}</CardLabel>
      {items.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[13px] leading-snug">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">{emptyMessage}</p>}
    </BentoCard>
  );
}

export function FearDesireGrid() {
  const { fears, aspirations } = useAnalysisData();
  return (
    <div className="grid grid-cols-2 gap-3 min-[641px]:gap-5">
      <BulletCard title="Ce qu’ils craignent" icon={<Bell size={13} />} items={fears} emptyMessage="Aucune peur fournie pour cette analyse." />
      <BulletCard title="Ce qu’ils veulent" icon={<Sparkles size={13} />} items={aspirations} emptyMessage="Aucune aspiration fournie pour cette analyse." />
    </div>
  );
}

export function TickNote() {
  const { analysis } = useAnalysisData();
  return <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">Chaque trait pèse environ {analysis.tickWeight.toLocaleString("fr-FR")} % des commentaires analysés.</p>;
}
