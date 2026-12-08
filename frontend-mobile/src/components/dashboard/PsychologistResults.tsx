import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, Heart, Quote, ShieldAlert, ShoppingBag, ThumbsUp, UsersRound, X, Youtube } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BentoCard, CardLabel } from "@/components/dashboard/BentoCard";
import { AudienceCard, EmotionDial, FearDesireGrid, TickNote, ToneCard } from "@/components/dashboard/Widgets";
import { useAnalysisData } from "@/data/analysis-context";
import type { ReadingChapter } from "@/data/analysis-data";
import type { Persona } from "@/data/demo";
import { cn } from "@/lib/utils";
import { emotionPortrait } from "@/data/portraits";
import { FineRings, FlowLines, INKS, NightCard } from "@/components/immersive/Immersive";

/* Les quatre lectures d'un résultat : l'essentiel, les chiffres, les personas, le détail. */
export type PsychologistView = "synthese" | "chiffres" | "personas" | "detail";

const VIEWS: Array<[PsychologistView, string]> = [["synthese", "Synthèse"], ["chiffres", "Chiffres"], ["personas", "Personas"], ["detail", "Détail"]];

const fmt = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

export function ResultTabs({ value, onChange }: { value: PsychologistView; onChange: (view: PsychologistView) => void }) {
  return (
    <div role="tablist" aria-label="Résultats du Psychologue" className="grid grid-cols-4 rounded-full bg-muted p-1 min-[641px]:max-w-[480px]">
      {VIEWS.map(([view, label]) => (
        <button
          key={view}
          id={`tab-${view}`}
          role="tab"
          aria-selected={value === view}
          aria-controls={`panel-${view}`}
          onClick={() => onChange(view)}
          className={cn(
            "h-9 rounded-full px-1 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-200",
            value === view ? "bg-card text-foreground shadow-[0_1px_2px_oklch(0_0_0/8%)]" : "text-muted-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** En-tête du résultat : la vidéo, son volume et la fiabilité, sans carte autour. */
export function AnalysisSummaryCard({ compact = false }: { compact?: boolean }) {
  const { analysis, reliabilityPct, warnings } = useAnalysisData();
  const meta = [
    analysis.commentsRead !== null ? `${analysis.commentsRead} commentaires` : "",
    analysis.commentsAnalysed !== null ? `${analysis.commentsAnalysed} analysés` : "",
    analysis.reliability ? `${analysis.reliability}${reliabilityPct !== null ? ` · ${reliabilityPct} %` : ""}` : "",
  ].filter(Boolean).join(" · ");
  return (
    <div className="flex items-center gap-3 pt-4">
      <div className={cn("relative shrink-0 overflow-hidden rounded-xl bg-muted", compact ? "h-10 w-10" : "h-12 w-12")}>
        {analysis.thumbnail ? (
          <img src={analysis.thumbnail} alt="Miniature de la vidéo analysée" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-muted-foreground" aria-label="Miniature indisponible"><Youtube size={18} strokeWidth={1.4} /></div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="line-clamp-2 text-[15px] font-medium leading-snug tracking-[-0.01em]">{analysis.title}</h1>
        {meta && <p className="mt-0.5 truncate text-xs text-muted-foreground">{meta}</p>}
        {warnings.length > 0 && (
          <p role="alert" className="mt-1.5 text-xs leading-snug text-foreground/80">
            <span className="font-medium">Analyse faite en mode dégradé.</span> {warnings.join(" ")}
          </p>
        )}
      </div>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

function SectionTitle({ children, note }: { children: string; note?: string | undefined }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] font-medium tracking-[-0.01em]">{children}</h2>
      {note && <span className="text-[11px] text-muted-foreground">{note}</span>}
    </div>
  );
}

function EmptyContent({ children }: { children: string }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

/* ── 1. Synthèse : l'audience en dix secondes ── */

/** Petite étiquette posée sur la photo, comme une annotation de données. */
function GlassChip({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={cn("glass-chip absolute rounded-[14px] px-3 py-2", className)}>
      <p className="text-[10.5px] leading-tight text-foreground/70">{label}</p>
      <p className="text-[15px] font-medium leading-tight tabular-nums">{value}</p>
    </div>
  );
}

/** Le visage de l'émotion dominante, ses chiffres posés dessus. Sans émotion reconnue : un dégradé, jamais un visage au hasard. */
function EmotionHero() {
  const { emotions, stances, questionPct, personas } = useAnalysisData();
  const top = emotions[0];
  if (!top) return null;
  const portrait = emotionPortrait(top.label, personas.map((p) => p.image));
  const favorable = stances.find((s) => s.id === "favorable");
  const chips = [
    favorable ? { value: `${fmt(favorable.value)} %`, label: "favorables" } : null,
    questionPct !== null ? { value: `${fmt(questionPct)} %`, label: "posent une question" } : null,
  ].filter((c): c is { value: string; label: string } => c !== null);
  return (
    <section aria-label="Émotion dominante" className={cn("settle relative h-[400px] overflow-hidden rounded-[28px]", portrait ? "bg-muted" : "mesh-mint")}>
      {portrait && <>
        <img src={portrait} alt="" width={720} height={800} className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_42%,oklch(0.16_0.005_70/62%)_100%)]" />
      </>}
      {!portrait && <FlowLines className="absolute inset-x-6 top-24 h-24 w-[calc(100%-3rem)] text-foreground/40" />}
      {chips[0] && <GlassChip {...chips[0]} className="left-4 top-4" />}
      {chips[1] && <GlassChip {...chips[1]} className="right-4 top-[88px]" />}
      <div className={cn("absolute inset-x-5 bottom-5 flex items-end justify-between gap-3", portrait ? "text-white" : "text-foreground")}>
        <div className="min-w-0">
          <p className="numeral text-[80px]">{fmt(top.value)}<span className="text-[34px]"> %</span></p>
          <p className="mt-1.5 text-[13px] opacity-90">Émotion dominante · <span className="font-medium">{top.label}</span></p>
        </div>
        {portrait && <p className="shrink-0 text-right text-[10px] leading-tight opacity-75">Portrait<br />d’illustration</p>}
      </div>
    </section>
  );
}

/** Spectre émotionnel : un anneau fin par émotion. */
function EmotionSpectrum() {
  const { emotions } = useAnalysisData();
  const top = emotions.slice(0, 4);
  if (top.length < 2) return null;
  const items = top.map((e, i) => ({ label: e.label, value: e.value, ink: INKS[i % INKS.length]! }));
  return (
    <section className="flex items-center gap-4 rounded-[24px] border border-border bg-card p-4">
      <FineRings items={items} size={116} label={`Répartition des émotions : ${items.map((e) => `${e.label} ${fmt(e.value)} %`).join(", ")}`} />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-xs text-muted-foreground">Spectre émotionnel</p>
        {items.map((e) => (
          <div key={e.label} className="flex items-baseline justify-between gap-2 text-[13px]">
            <span className="flex min-w-0 items-center gap-2"><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: e.ink }} /><span className="truncate">{e.label}</span></span>
            <span className="shrink-0 tabular-nums" style={{ color: e.ink }}>{fmt(e.value)} %</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Les visages de l'audience : on voit qu'il y a des personnes derrière les chiffres. */
function PersonaFaces({ onSeePersonas }: { onSeePersonas: () => void }) {
  const { personas } = useAnalysisData();
  if (personas.length === 0) return null;
  return (
    <button type="button" onClick={onSeePersonas} className="flex w-full items-center gap-3 rounded-[22px] border border-border bg-card p-3 text-left active:scale-[0.99]">
      <span className="flex shrink-0">
        {personas.slice(0, 3).map((p, i) => (
          <span key={p.id} className={cn("grid h-11 w-11 place-items-center overflow-hidden rounded-full border-2 border-card bg-pastel text-[12px]", i > 0 && "-ml-3")}>
            {p.image ? <img src={p.image} alt="" className="h-full w-full object-cover object-[50%_25%]" /> : personaInitials(p.name)}
          </span>
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium">{personas.length} profils dans votre audience</span>
        <span className="block truncate text-[12px] text-muted-foreground">{personas.map((p) => p.name).join(" · ")}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
    </button>
  );
}

export function EssentialPanel({ onSeePersonas }: { onSeePersonas?: (() => void) | undefined }) {
  const { brief, currents } = useAnalysisData();
  const dominant = currents[0];
  const [who, insight, action] = brief;

  if (brief.length === 0) return <EmptyContent>Le résumé de l’audience apparaîtra ici avec les données de l’analyse.</EmptyContent>;

  return (
    <div className="space-y-5">
      <EmotionHero />
      {who && <div><Label>Qui sont-ils</Label><p className="mt-1 text-[15px] leading-relaxed">{who}</p></div>}
      {insight && <div><Label>Ce qu’ils veulent vraiment</Label><p className="mt-1 text-[15px] leading-relaxed">{insight}</p></div>}
      {action && (
        <NightCard label="À faire maintenant">
          <p className="mt-2 text-pretty text-[16px] leading-[1.5] text-white/95">{action}</p>
        </NightCard>
      )}
      {dominant && (
        <div className="mesh-dusk rounded-[24px] p-4">
          <div className="flex items-start justify-between gap-3">
            <Label>Courant de pensée dominant</Label>
            <p className="numeral shrink-0 text-[34px]">{fmt(dominant.pct)}<span className="text-[16px]"> %</span></p>
          </div>
          <FlowLines className="mt-1 h-10 w-full text-foreground/60" />
          <p className="mt-2 text-[17px] font-medium leading-snug tracking-[-0.01em]">{dominant.name}</p>
          {dominant.thesis && <p className="mt-1 text-sm leading-relaxed text-foreground/70">{dominant.thesis}</p>}
          <CurrentsBar />
        </div>
      )}
      <EmotionSpectrum />
      {onSeePersonas && <PersonaFaces onSeePersonas={onSeePersonas} />}
    </div>
  );
}

/* ── 2. Chiffres : le tableau de bord lisible d'un regard ── */

const CURRENT_COLORS = ["var(--leaf)", "var(--primary)", "oklch(0.55 0.005 106)", "oklch(0.72 0.004 106)", "oklch(0.84 0.003 106)", "oklch(0.9 0.04 152)"];

/** Barre des courants de pensée : chaque segment = part des commentaires rattachés. */
function CurrentsBar() {
  const { currents, currentsNoOpinionPct } = useAnalysisData();
  if (currents.length === 0) return null;
  return (
    <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label="Répartition des courants de pensée">
      {currents.map((c, i) => <span key={c.name} style={{ width: `${c.pct}%`, backgroundColor: CURRENT_COLORS[i % CURRENT_COLORS.length] }} />)}
      {currentsNoOpinionPct ? <span className="sr-only">{fmt(currentsNoOpinionPct)} % sans opinion rattachable</span> : null}
    </div>
  );
}

function CurrentsSection() {
  const { currents, currentsNoOpinionPct } = useAnalysisData();
  if (currents.length === 0) return null;
  return (
    <section>
      <SectionTitle note="part des commentaires">Courants de pensée</SectionTitle>
      <CurrentsBar />
      <ul className="mt-4 space-y-4">
        {currents.map((c, i) => (
          <li key={c.name} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CURRENT_COLORS[i % CURRENT_COLORS.length] }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium leading-snug">{c.name}{i === 0 && <span className="ml-2 rounded-full bg-pastel px-2 py-0.5 align-middle text-[10px] font-medium">dominant</span>}</p>
                <span className="shrink-0 text-sm font-medium tabular-nums">{fmt(c.pct)} %</span>
              </div>
              {c.thesis && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{c.thesis}</p>}
              {c.orientation && <p className="mt-1 text-[11px] text-muted-foreground">Orientation exprimée : {c.orientation}</p>}
            </div>
          </li>
        ))}
      </ul>
      {currentsNoOpinionPct ? <p className="mt-3 text-[11px] text-muted-foreground">{fmt(currentsNoOpinionPct)} % des commentaires n’expriment pas d’opinion (remerciements, blagues…).</p> : null}
    </section>
  );
}

function Chips({ items }: { items: string[] }) {
  return <div className="flex flex-wrap gap-1.5">{items.map((t) => <span key={t} className="rounded-full bg-muted px-2.5 py-1 text-[12px]">{t}</span>)}</div>;
}

function ProfileSection() {
  const { profile, audience, ageBands } = useAnalysisData();
  const women = profile?.women ?? audience?.women ?? null;
  const men = profile?.men ?? audience?.men ?? null;
  if (!profile && !audience && ageBands.length === 0) return null;
  return (
    <section>
      <SectionTitle note="estimation de l’IA">Qui sont-ils</SectionTitle>
      <div className="space-y-5">
        {women !== null && men !== null && (
          <StackedBar label="Répartition hommes et femmes" items={[
            { id: "femmes", label: "Femmes", value: women, color: "var(--leaf)" },
            { id: "hommes", label: "Hommes", value: men, color: "var(--primary)" },
          ]} />
        )}
        {ageBands.length > 0 && <BarRows label="Tranches d’âge" items={ageBands.map((b) => ({ id: b.label, ...b }))} />}
        {profile?.countries.length ? <div><Label>Pays</Label><div className="mt-1.5"><Chips items={profile.countries} /></div></div> : null}
        {profile?.regions.length ? <div><Label>Villes et régions</Label><div className="mt-1.5"><Chips items={profile.regions} /></div></div> : null}
        {profile?.jobs.length ? (
          <div><Label>Métiers probables</Label>
            <ul className="mt-1.5 space-y-1.5">{profile.jobs.slice(0, 4).map((j) => <li key={j} className="flex items-start gap-2 text-sm leading-snug"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-leaf" />{j}</li>)}</ul>
          </div>
        ) : null}
        {profile?.socialLevel && <div><Label>Niveau social</Label><p className="mt-1 text-sm leading-snug">{profile.socialLevel}</p></div>}
      </div>
    </section>
  );
}

const STANCE_COLORS: Record<string, string> = { favorable: "var(--leaf)", neutre: "oklch(0.86 0.003 106)", nuance: "oklch(0.6 0.005 106)", oppose: "var(--primary)" };

function StackedBar({ items, label }: { items: Array<{ id: string; label: string; value: number; color: string }>; label: string }) {
  return (
    <>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={label}>
        {items.map((item) => <span key={item.id} style={{ width: `${item.value}%`, backgroundColor: item.color }} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 text-[13px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{item.label}</span>
            <span className="font-medium tabular-nums">{fmt(item.value)} %</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function BarRows({ items, label }: { items: Array<{ id: string; label: string; value: number }>; label: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3" aria-label={label}>
      {items.map((item, index) => (
        <li key={item.id}>
          <div className="flex items-baseline justify-between text-[13px]">
            <span>{item.label}</span>
            <span className="font-medium tabular-nums">{fmt(item.value)} %</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", index === 0 ? "bg-leaf" : "bg-foreground/70")} style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Indicators() {
  const { indicators } = useAnalysisData();
  if (indicators.length === 0) return null;
  return (
    <section>
      <SectionTitle>Indicateurs</SectionTitle>
      <ul className="space-y-3">
        {indicators.map((indicator) => (
          <li key={indicator.id}>
            <div className="flex items-baseline justify-between text-[13px]">
              <span>{indicator.label} <span className="text-muted-foreground">· {indicator.detail}</span></span>
              <span className="font-medium tabular-nums">{indicator.value} %</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" role="meter" aria-label={indicator.label} aria-valuenow={indicator.value} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-foreground/80" style={{ width: `${indicator.value}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TopCommentsCard() {
  const { topComments } = useAnalysisData();
  return (
    <section>
      <SectionTitle note="classés par « j’aime »">Les commentaires les plus aimés</SectionTitle>
      {topComments.length > 0 ? (
        <ol className="divide-y divide-border">
          {topComments.slice(0, 10).map((comment, index) => (
            <li key={comment.id} className="flex gap-3 py-3.5">
              <span className="w-5 shrink-0 pt-px text-[13px] text-muted-foreground tabular-nums">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-relaxed">{comment.text}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span className="truncate">{comment.author}</span>
                  <span className="inline-flex items-center gap-1"><ThumbsUp size={12} />{comment.likes.toLocaleString("fr-FR")}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : <EmptyContent>Les commentaires réels et leurs « j’aime » seront affichés ici, sans contenu inventé.</EmptyContent>}
    </section>
  );
}

export function NumbersPanel() {
  const { emotions, stances, tones, analysis } = useAnalysisData();
  return (
    <div className="space-y-8">
      <CurrentsSection />
      <ProfileSection />
      <section>
        <SectionTitle note={analysis.commentsAnalysed ? `${analysis.commentsAnalysed} commentaires analysés` : undefined}>Émotions</SectionTitle>
        {emotions.length > 0 ? <BarRows label="Répartition des émotions" items={emotions.slice(0, 6)} /> : <EmptyContent>Les émotions ne sont pas disponibles pour cette analyse.</EmptyContent>}
      </section>
      {stances.length > 0 && (
        <section>
          <SectionTitle>Positions</SectionTitle>
          <StackedBar label="Positions de l’audience" items={stances.map((s) => ({ ...s, color: STANCE_COLORS[s.id] ?? "var(--muted-foreground)" }))} />
        </section>
      )}
      {tones.length > 0 && (
        <section>
          <SectionTitle>Tonalité</SectionTitle>
          <StackedBar label="Répartition de la tonalité" items={tones.map((t) => ({ ...t, color: t.id === "neutre" ? "oklch(0.86 0.003 106)" : t.color }))} />
        </section>
      )}
      <Indicators />
      <TopCommentsCard />
    </div>
  );
}

/* ── 3. Personas : un profil à la fois, en faisant glisser ── */

function personaInitials(name: string) {
  const words = name.split(/\s+/).filter((word) => !["les", "de", "des", "du", "en", "d'", "l'"].includes(word.toLowerCase()));
  return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

function cleanPersonaText(value: string) {
  return value.replace(/\*/g, "").trim();
}

function PersonaCard({ persona, onOpen }: { persona: Persona; onOpen: () => void }) {
  const emotion = cleanPersonaText(persona.dominantEmotion).split(/[ (]/)[0];
  const lines = [
    persona.fear ? { label: "Craint", text: persona.fear } : null,
    persona.desire ? { label: "Veut", text: persona.desire } : null,
  ].filter((l): l is { label: string; text: string } => l !== null);
  return (
    <article className="flex w-[86%] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] bg-muted min-[641px]:w-[340px]">
      <div className="relative aspect-[4/3] bg-pastel">
        {persona.image ? <img src={persona.image} alt={`Portrait illustratif de ${persona.name}`} loading="lazy" className="h-full w-full object-cover object-[50%_25%]" /> : <div className="grid h-full w-full place-items-center text-4xl font-light">{personaInitials(persona.name)}</div>}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-medium">{persona.audienceShare} % · poids estimé</span>
          {emotion && <span className="rounded-full bg-primary/80 px-2.5 py-1 text-[11px] text-primary-foreground">{emotion}</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 pt-4">
      <h2 className="text-[19px] font-medium leading-tight tracking-[-0.02em]">{persona.name}</h2>
      <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{[persona.age ? `${persona.age} ans` : "", cleanPersonaText(persona.job)].filter(Boolean).join(" · ")}</p>
      <div className="mt-4 flex-1 space-y-3 border-t border-border pt-4">
        {lines.length > 0 ? lines.map((l) => (
          <div key={l.label}><p className="text-[11px] text-muted-foreground">{l.label}</p><p className="mt-0.5 line-clamp-3 text-sm leading-snug">{cleanPersonaText(l.text)}</p></div>
        )) : persona.situation?.length ? persona.situation.slice(0, 2).map((f) => (
          <div key={f.label || f.text}><p className="text-[11px] text-muted-foreground">{f.label || "Sa situation"}</p><p className="mt-0.5 line-clamp-3 text-sm leading-snug">{f.text}</p></div>
        )) : <p className="text-sm text-muted-foreground">Profil résumé : ouvrez la fiche pour le détail disponible.</p>}
      </div>
      <button onClick={onOpen} aria-label={`Voir la fiche de ${persona.name}`} className="mt-5 flex h-10 w-full items-center justify-between rounded-full bg-card pl-4 pr-1 text-[13px] font-medium transition-transform duration-150 active:scale-[0.98]">
        Lire sa fiche <span className="grid h-8 w-8 place-items-center rounded-full bg-pastel"><ArrowUpRight size={14} /></span>
      </button>
      </div>
    </article>
  );
}

function DetailList({ title, icon, items }: { title: string; icon: ReactNode; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h3 className="flex items-center gap-2 text-sm font-medium">{icon}{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => <li key={item} className="flex items-start gap-2 text-[15px] leading-relaxed text-foreground/85"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-leaf" />{cleanPersonaText(item)}</li>)}
      </ul>
    </section>
  );
}

export function PersonaSheet({ persona, onClose }: { persona: Persona | null; onClose: () => void }) {
  return (
    <Sheet open={persona !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {persona && (
        <SheetContent side="bottom" className="mx-auto h-[92dvh] max-w-[560px] overflow-y-auto overscroll-contain rounded-t-[28px] border-t-0 p-5 pb-12 min-[641px]:p-8">
          <div aria-hidden className="mx-auto mb-5 h-1 w-9 rounded-full bg-border" />
          <SheetHeader className="pr-8 text-left">
            <div className="flex items-center gap-4">
              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-[20px] bg-pastel text-lg font-light">
                {persona.image ? <img src={persona.image} alt={`Portrait illustratif de ${persona.name}`} className="h-full w-full object-cover object-[50%_25%]" /> : <span>{personaInitials(persona.name)}</span>}
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-[20px] font-medium leading-tight tracking-[-0.02em]">{persona.name}</SheetTitle>
                <SheetDescription className="mt-1 text-[13px] leading-snug">{[persona.age ? `${persona.age} ans` : "", cleanPersonaText(persona.job)].filter(Boolean).join(" · ")}</SheetDescription>
              </div>
            </div>
          </SheetHeader>
          <div className="mt-7 space-y-7">
            {persona.situation?.length ? (
              <section>
                <h3 className="text-sm font-medium">Sa situation</h3>
                <dl className="mt-3 space-y-3">{persona.situation.map((f) => <div key={f.label || f.text}>{f.label && <dt className="text-xs text-muted-foreground">{f.label}</dt>}<dd className="mt-0.5 text-[15px] leading-relaxed text-foreground/85">{f.text}</dd></div>)}</dl>
              </section>
            ) : null}
            <DetailList title="Peurs profondes" icon={<ShieldAlert size={15} />} items={persona.fears} />
            <DetailList title="Désirs cachés" icon={<Heart size={15} />} items={persona.desires} />
            <DetailList title="Frustrations" icon={<Quote size={15} />} items={persona.frustrations} />
            <DetailList title="Ce qui le ferait adhérer ou acheter" icon={<ShoppingBag size={15} />} items={persona.buyingTriggers} />
            <DetailList title="Ce qui le ferait fuir" icon={<ShieldAlert size={15} />} items={persona.turnOffs} />
            {persona.objection && <section className="rounded-[20px] bg-muted p-4"><h3 className="text-sm font-medium">Objection principale</h3><p className="mt-2 text-[15px] leading-relaxed">{cleanPersonaText(persona.objection)}</p></section>}
            {persona.message && <section className="rounded-[20px] bg-pastel p-4"><h3 className="text-sm font-medium">Message à lui dire</h3><p className="mt-2 text-[15px] leading-relaxed">{cleanPersonaText(persona.message)}</p></section>}
            {persona.image && <p className="text-[11px] leading-relaxed text-muted-foreground">Portrait illustratif généré pour représenter l’émotion dominante de ce persona. Ce n’est pas une personne réelle.</p>}
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}

export function PersonaResults() {
  const { personas } = useAnalysisData();
  const [selected, setSelected] = useState<Persona | null>(null);
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    setActive(Math.min(personas.length - 1, Math.round(el.scrollLeft / (first.offsetWidth + 12))));
  };

  if (personas.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-muted"><UsersRound size={19} strokeWidth={1.5} /></span>
        <h2 className="mt-4 text-lg font-medium">Aucun persona disponible</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">Les profils et leurs motivations apparaîtront ici dès que l’analyse les aura fournis.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">{personas.length} profils dans votre audience{personas.length > 1 ? " · glissez pour les voir" : ""}</p>
      <div ref={track} onScroll={onScroll} className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[641px]:-mx-8 min-[641px]:px-8">
        {personas.map((persona) => <PersonaCard key={persona.id} persona={persona} onOpen={() => setSelected(persona)} />)}
      </div>
      {personas.length > 1 && (
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
          {personas.map((p, i) => <span key={p.id} className={cn("h-1 rounded-full transition-all duration-300", i === active ? "w-4 bg-foreground" : "w-1 bg-border")} />)}
        </div>
      )}
      <p className="mt-6 flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground"><ArrowRight size={14} className="mt-0.5 shrink-0 text-leaf" /><span>Passage au Stratège : la synthèse et les personas seront conservés.</span></p>
      <PersonaSheet persona={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

/* ── 4. Détail : lecture chapitre par chapitre ── */

function ChapterReader({ chapters, index, onIndex, onClose }: { chapters: ReadingChapter[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const chapter = index !== null ? chapters[index] : undefined;
  return (
    <Sheet open={chapter !== undefined} onOpenChange={(open) => { if (!open) onClose(); }}>
      {chapter && index !== null && (
        <SheetContent side="bottom" className="mx-auto flex h-[94dvh] max-w-[620px] flex-col gap-0 rounded-t-[28px] border-t-0 p-0 [&>button:first-child]:hidden">
          <div className="px-5 pt-3">
            <div className="flex h-11 items-center justify-between">
              <button onClick={onClose} aria-label="Fermer la lecture" className="grid h-9 w-9 place-items-center rounded-full bg-muted"><X size={16} /></button>
              <span className="text-xs text-muted-foreground tabular-nums">Chapitre {index + 1} sur {chapters.length}</span>
              <span className="w-9" />
            </div>
            <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-leaf transition-[width] duration-500" style={{ width: `${((index + 1) / chapters.length) * 100}%` }} /></div>
          </div>
          <div key={chapter.id} className="animate-fade flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-6">
            <SheetHeader className="text-left">
              <SheetTitle className="text-[22px] font-medium leading-tight tracking-[-0.02em]">{chapter.title}</SheetTitle>
              <SheetDescription className="sr-only">Lecture détaillée du Psychologue</SheetDescription>
            </SheetHeader>
            {chapter.interpretation && <p className="mt-4 text-base leading-[1.7]">{chapter.interpretation}</p>}
            {chapter.observation && (
              <div className="mt-6 border-l-2 border-leaf pl-3">
                <p className="text-[11px] font-medium text-muted-foreground">Ce qu’on observe</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground/80">{chapter.observation}</p>
              </div>
            )}
            {chapter.implication && (
              <div className="mt-6 rounded-[20px] bg-pastel p-4">
                <p className="text-xs font-medium">Ce que vous pouvez en faire</p>
                <p className="mt-1.5 text-[15px] leading-relaxed">{chapter.implication}</p>
              </div>
            )}
          </div>
          <div className="pb-safe flex gap-2 border-t border-border px-5 pt-3">
            <button disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Chapitre précédent" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted disabled:opacity-35"><ArrowLeft size={16} /></button>
            {index < chapters.length - 1 ? (
              <button onClick={() => onIndex(index + 1)} className="flex h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-primary pl-5 pr-4 text-sm font-medium text-primary-foreground">
                <span className="truncate">{chapters[index + 1]?.title}</span><ArrowRight size={16} className="shrink-0" />
              </button>
            ) : (
              <button onClick={onClose} className="h-11 flex-1 rounded-full bg-primary text-sm font-medium text-primary-foreground">Terminer la lecture</button>
            )}
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}

export function DetailPanel({ onOpenAll }: { onOpenAll?: () => void }) {
  const { chapters, quotes, frustrations, worldview, currents } = useAnalysisData();
  const [reading, setReading] = useState<number | null>(null);
  return (
    <div className="space-y-8">
      <section>
        <SectionTitle note={chapters.length ? `${chapters.length} chapitres` : undefined}>Lecture guidée</SectionTitle>
        {chapters.length > 0 ? (
          <ol className="divide-y divide-border">
            {chapters.map((c, i) => (
              <li key={c.id}>
                <button onClick={() => setReading(i)} className="flex w-full items-center gap-3 py-3.5 text-left transition-colors active:bg-muted">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{c.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-muted-foreground">{c.interpretation || c.implication}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ol>
        ) : <EmptyContent>La lecture détaillée n’est pas disponible pour cette analyse.</EmptyContent>}
      </section>
      {currents.length > 0 && (
        <section>
          <SectionTitle note="part des commentaires">Les courants de pensée</SectionTitle>
          <div className="space-y-6">
            {currents.map((c) => (
              <article key={c.name}>
                <div className="flex items-baseline justify-between gap-3"><h3 className="text-[15px] font-medium">{c.name}</h3><span className="text-sm tabular-nums text-muted-foreground">{fmt(c.pct)} % · {c.count} commentaires</span></div>
                {c.thesis && <p className="mt-1 text-[15px] leading-relaxed">{c.thesis}</p>}
                {c.philosophy && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground"><span className="text-foreground">Philosophie : </span>{c.philosophy}</p>}
                {c.orientation && <p className="mt-1 text-sm text-muted-foreground"><span className="text-foreground">Orientation exprimée : </span>{c.orientation}</p>}
                {c.examples.slice(0, 2).map((e) => <p key={e} className="mt-2 border-l-2 border-border pl-3 text-sm leading-relaxed text-foreground/80">« {e} »</p>)}
              </article>
            ))}
          </div>
        </section>
      )}
      {quotes.length > 0 && (
        <section>
          <SectionTitle>Ils l’ont dit</SectionTitle>
          <ul className="space-y-4">
            {quotes.slice(0, 4).map((q) => <li key={q} className="border-l-2 border-border pl-3 text-[15px] leading-relaxed text-foreground/85">« {q} »</li>)}
          </ul>
        </section>
      )}
      {frustrations.length > 0 && (
        <section>
          <SectionTitle>Leur douleur</SectionTitle>
          <ul className="space-y-2">{frustrations.map((f) => <li key={f} className="flex items-start gap-2 text-[15px] leading-relaxed"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-leaf" />{f}</li>)}</ul>
        </section>
      )}
      {worldview.vision && (
        <section>
          <SectionTitle>Leur vision du monde</SectionTitle>
          <p className="text-[15px] leading-relaxed text-foreground/85">{worldview.vision}</p>
        </section>
      )}
      {onOpenAll && <button onClick={onOpenAll} className="text-sm font-medium underline decoration-border underline-offset-4">Tout lire sur une seule page</button>}
      <ChapterReader chapters={chapters} index={reading} onIndex={setReading} onClose={() => setReading(null)} />
    </div>
  );
}

/* ── Lecture complète sur une page (onglet Analyses) ── */

function PainCard() {
  const { frustrations } = useAnalysisData();
  if (frustrations.length === 0) return null;
  return (
    <BentoCard className="p-5">
      <CardLabel icon={<ShieldAlert size={13} />}>Leur douleur</CardLabel>
      <ul className="mt-4 space-y-2.5">{frustrations.slice(0, 5).map((f) => <li key={f} className="flex items-start gap-2.5 text-sm leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf" />{f}</li>)}</ul>
    </BentoCard>
  );
}

export function SynthesisContent() {
  return (
    <div className="space-y-7 pt-6">
      <EssentialPanel />
      <section>
        <SectionTitle>Émotions dominantes</SectionTitle>
        <EmotionDial />
        <TickNote />
      </section>
      <div className="grid grid-cols-2 gap-3"><ToneCard /><AudienceCard /></div>
      <FearDesireGrid />
      <PainCard />
      <TopCommentsCard />
      <Indicators />
    </div>
  );
}

export function SynthesisPanel() {
  return (
    <div role="tabpanel" id="panel-synthese" aria-labelledby="tab-synthese">
      <EssentialPanel />
    </div>
  );
}
