import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, CalendarDays, Check, ChevronRight, CircleDollarSign, Copy, Download, Flag, LineChart, Megaphone, Pause, PenLine, Play, RefreshCw, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buildReportMarkdown, type Row, type StrategyData } from "@/data/strategy-data";
import { useAnalysisData } from "@/data/analysis-context";
import { requestSpeech } from "@/lib/api";
import { ConfidenceBar, DetailRows, ExampleBadge, StrategyContextCard } from "./StrategyPrimitives";
import { cn } from "@/lib/utils";
import { ArcGauge, NightCard, NightGlows } from "@/components/immersive/Immersive";

type SectionId = "synthese" | "marketing" | "branding" | "plan" | "decision";
const SECTION_LABELS: Record<SectionId, { label: string; question: string }> = {
  synthese: { label: "Synthèse", question: "Qu’est-ce que je dois faire ?" },
  marketing: { label: "Marketing", question: "Comment vendre, à quel prix, par où commencer ?" },
  branding: { label: "Branding", question: "Où et comment m’exprimer ?" },
  plan: { label: "Plan d’action", question: "Dans quel ordre ?" },
  decision: { label: "Fiabilité", question: "Puis-je me fier à cette stratégie ?" },
};

const kv = (items: readonly Row[]) => items.map(([k, v]) => `${k} : ${v}`).join("\n");
const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

/** Texte copiable d'une section : exactement ce qui est affiché, rien d'ajouté. */
function sectionText(id: SectionId, s: StrategyData): string {
  const parts: string[] = [SECTION_LABELS[id].label.toUpperCase()];
  if (id === "synthese") {
    if (s.decision) parts.push(`Décision prioritaire : ${s.decision}`);
    if (s.thisWeek) parts.push(`Cette semaine : ${s.thisWeek}`);
    if (s.centralDecision) parts.push(`Décision centrale : ${s.centralDecision}`);
    if (s.objective) parts.push(`Objectif : ${s.objective}`);
    if (s.value.length) parts.push(kv(s.value));
    if (s.offer.rows.length) parts.push(`Offre recommandée${s.offer.name ? ` · ${s.offer.name}` : ""}\n${kv(s.offer.rows)}`);
    if (s.price) parts.push(`Prix recommandé : ${s.price}`);
    if (s.psychology.length) parts.push(kv(s.psychology));
  } else if (id === "marketing") {
    if (s.priceRange) parts.push(`Fourchette de prix : ${s.priceRange}`);
    if (s.pricing.length) parts.push(s.pricing.map((m) => `${m.label} : ${m.percent !== null ? `${m.percent} %` : m.value}`).join("\n"));
    if (s.monetization.length) parts.push(kv(s.monetization));
    s.opportunities.forEach((o) => parts.push(`${o.title}\n${kv(o.rows)}`));
  } else if (id === "branding" && s.branding) {
    if (s.branding.platform) parts.push(`Plateforme : ${s.branding.platform}`);
    if (s.branding.rows.length) parts.push(kv(s.branding.rows));
    if (s.branding.avoid.length) parts.push(`À éviter :\n${bullets(s.branding.avoid)}`);
  } else if (id === "plan") {
    if (s.priorities.length) parts.push(s.priorities.map((p, i) => `${i + 1}. ${p.action}${p.delay ? ` (${p.delay})` : ""}`).join("\n"));
    s.ninetyDays.forEach((p) => parts.push(`${p.phase} — ${p.title}\n${bullets(p.actions)}`));
  } else if (id === "decision") {
    if (s.strategistScore !== null) parts.push(`Score du Stratège : ${s.strategistScore} %`);
    if (s.criticalScore !== null) parts.push(`Relecture critique : ${s.criticalScore} %`);
    if (s.verdict) parts.push(`Verdict : ${s.verdict}`);
    if (s.criticalReview.length) parts.push(kv(s.criticalReview));
    if (s.risks.length) parts.push(`Risques :\n${s.risks.map(([r, m]) => `- ${r}${m ? ` → ${m}` : ""}`).join("\n")}`);
    if (s.successIndicators.length) parts.push(`Indicateurs de succès :\n${bullets(s.successIndicators)}`);
  }
  return parts.join("\n\n");
}

/** Ce que Gabriel lit à voix haute : l'essentiel, en phrases (la voix n'est pas faite pour un rapport entier). */
export function speakableSummary(s: StrategyData): string {
  const out: string[] = [];
  if (s.decision) out.push(`Votre décision prioritaire. ${s.decision}`);
  if (s.thisWeek) out.push(`Cette semaine. ${s.thisWeek}`);
  if (s.price) out.push(`Prix recommandé : ${s.price}.`);
  if (s.priorities.length) out.push(`Vos priorités. ${s.priorities.slice(0, 3).map((p, i) => `${i + 1}. ${p.action}.`).join(" ")}`);
  if (s.branding?.platform) out.push(`Où vous exprimer : ${s.branding.platform}.`);
  return out.join("\n").slice(0, 1800);
}

function downloadReport(strategy: StrategyData, live: boolean) {
  const blob = new Blob([buildReportMarkdown(strategy, live ? "Votre stratégie" : "Votre stratégie — Exemple")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = live ? "gabriel-strategie.md" : "gabriel-strategie-exemple.md";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function StrategyResult({ strategy: s, live, onNewInterview, onGoToCreator, onWrite }: { strategy: StrategyData; live: boolean; onNewInterview: () => void; onGoToCreator?: (() => void) | undefined; onWrite?: ((text: string) => void) | undefined }) {
  const { analysis, personas } = useAnalysisData();
  const [creatorNotice, setCreatorNotice] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [toast, setToast] = useState("");
  const [voice, setVoice] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => { audioRef.current?.pause(); if ("speechSynthesis" in window) window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(""), 1800); return () => window.clearTimeout(t); }, [toast]);

  const notify = async (text: string, what: string) => setToast((await copy(text)) ? `${what} copié` : "Copie impossible sur cet appareil");

  const listen = async () => {
    if (voice === "playing") {
      if (audioRef.current) audioRef.current.pause(); else window.speechSynthesis?.pause();
      setVoice("paused");
      return;
    }
    if (voice === "paused") {
      if (audioRef.current) void audioRef.current.play(); else window.speechSynthesis?.resume();
      setVoice("playing");
      return;
    }
    const text = speakableSummary(s);
    if (!text) return;
    if (live) {
      // L'élément audio est créé dans le geste : iOS refuse sinon la lecture après le chargement.
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      setVoice("loading");
      const blob = await requestSpeech(text);
      if (!blob) { setVoice("idle"); setToast("La lecture vocale est indisponible pour le moment"); return; }
      audio.src = URL.createObjectURL(blob);
      audio.onended = () => setVoice("idle");
      try { await audio.play(); setVoice("playing"); } catch { setVoice("idle"); }
      return;
    }
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    u.onend = () => setVoice("idle");
    setVoice("playing");
    window.speechSynthesis.speak(u);
  };

  const hasMarketing = s.pricing.length > 0 || s.monetization.length > 0 || s.opportunities.length > 0 || s.priceRange !== "";
  const hasPlan = s.priorities.length > 0 || s.ninetyDays.length > 0;
  const hasDecision = s.strategistScore !== null || s.criticalScore !== null || s.criticalReview.length > 0 || s.risks.length > 0 || s.successIndicators.length > 0 || s.questions.length > 0;
  const present: SectionId[] = ["synthese", ...(hasMarketing ? ["marketing" as const] : []), ...(s.branding ? ["branding" as const] : []), ...(hasPlan ? ["plan" as const] : []), ...(hasDecision ? ["decision" as const] : [])];
  const gap = s.strategistScore !== null && s.criticalScore !== null ? Math.abs(s.strategistScore - s.criticalScore) : null;

  const metrics = [
    s.confidence !== null ? { label: "Confiance", value: `${s.confidence} %` } : null,
    s.price ? { label: "Prix recommandé", value: s.price } : null,
    s.branding?.platform ? { label: "Plateforme", value: s.branding.platform } : null,
    s.verdict ? { label: "Relecture critique", value: s.verdict } : null,
  ].filter((m): m is { label: string; value: string } => m !== null);
  // La confiance a sa jauge dans la carte de décision : on ne la répète pas en tuile.
  const tiles = s.decision ? metrics.filter((m) => m.label !== "Confiance") : metrics;
  // La personne que la décision doit rassurer, seulement si l'analyse a vraiment une objection pour elle.
  const blocker = personas.find((p) => p.objection?.trim());

  const goTo = (id: SectionId) => document.getElementById(`strategy-section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="strategy-result animate-fade pb-28 min-[641px]:pb-8">
      <header className="pt-4">
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">{!live && <ExampleBadge />}<span>Le Stratège · Restitution</span></div>
        <h1 className="mt-2 text-[26px] font-medium tracking-[-0.03em]">Votre stratégie</h1>
        <div role="toolbar" aria-label="Actions sur la stratégie" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <ActionPill onClick={() => void listen()} icon={voice === "playing" ? <Pause size={14} /> : <Play size={14} />} label={voice === "playing" ? "Pause" : voice === "paused" ? "Reprendre" : voice === "loading" ? "Préparation…" : "Écouter"} disabled={voice === "loading"} primary />
          <ActionPill onClick={() => void notify(buildReportMarkdown(s), "Stratégie")} icon={<Copy size={14} />} label="Copier" />
          <ActionPill onClick={() => downloadReport(s, live)} icon={<Download size={14} />} label="Télécharger" />
          <ActionPill onClick={() => setConfirmNew(true)} icon={<RefreshCw size={14} />} label="Nouvel entretien" />
        </div>
      </header>

      {/* L'essentiel d'abord : la décision et ce qu'on fait cette semaine. */}
      {s.decision ? (
        <NightCard label="Décision prioritaire" className="mt-5" aside={s.confidence !== null ? <ArcGauge value={s.confidence} label="Confiance" size={68} ink="oklch(0.97 0.01 270)" /> : undefined}>
          <p className={cn("text-pretty text-white/95", s.confidence !== null ? "mt-2" : "mt-3", s.decision.length > 140 ? "text-[17px] font-normal leading-[1.5] tracking-[-0.01em]" : "text-[22px] font-normal leading-[1.3] tracking-[-0.02em]")}>{s.decision}</p>
        </NightCard>
      ) : <p className="mt-5 text-sm text-muted-foreground">Aucune décision prioritaire n’a été fournie pour cette stratégie.</p>}

      {/* Le noir est réservé à la décision ; ce qui l'accompagne reste clair et léger. */}
      {blocker && (
        <div className="mt-2 flex items-center gap-3 rounded-[20px] border border-border bg-card p-2.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-pastel text-[12px]">
            {blocker.image ? <img src={blocker.image} alt="" className="h-full w-full object-cover object-[50%_25%]" /> : blocker.name.slice(0, 1)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11.5px] text-muted-foreground">Ce qui bloque {blocker.name}</span>
            <span className="line-clamp-2 block text-[13.5px] font-medium leading-snug">{blocker.objection.replace(/\*/g, "")}</span>
          </span>
        </div>
      )}
      {s.decision && s.thisWeek && (
        <section aria-label="Cette semaine" className="mt-2 rounded-[22px] border border-border bg-card p-4">
          <p className="text-[12px] font-medium">Cette semaine</p>
          <Steps text={s.thisWeek} onWrite={onWrite} />
        </section>
      )}

      {tiles.length > 0 && (
        <div className={cn("mt-3 grid gap-2", tiles.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {tiles.map((m, i) => {
            const big = m.value.length <= 12;
            return (
              <div key={m.label} className={cn("rounded-[20px] p-3.5", m.label === "Plateforme" ? "mesh-dusk" : "border border-border bg-card", tiles.length % 2 === 1 && i === tiles.length - 1 && "col-span-full")}>
                <p className="text-[11px] text-muted-foreground">{m.label}</p>
                {big
                  ? <p title={m.value} className="numeral mt-2 truncate text-[36px]">{m.value}</p>
                  : <p title={m.value} className="mt-1 line-clamp-3 text-[15px] font-medium leading-snug tracking-[-0.01em]">{m.value}</p>}
              </div>
            );
          })}
        </div>
      )}

      {(!live || analysis.title) && <div className="mt-3"><StrategyContextCard compact /></div>}

      <nav aria-label="Sections de la stratégie" className="sticky top-[calc(max(env(safe-area-inset-top),0.5rem)+3.25rem)] z-20 -mx-4 mt-5 flex gap-1.5 overflow-x-auto bg-background px-4 py-2 [scrollbar-width:none]">
        {present.map((id) => <button key={id} type="button" onClick={() => goTo(id)} className="h-8 shrink-0 rounded-full bg-muted px-3 text-[12px] transition-colors active:bg-border">{SECTION_LABELS[id].label}</button>)}
      </nav>

      <div className="mt-2 space-y-3">
        <SectionCard id="synthese" onCopy={() => void notify(sectionText("synthese", s), "Synthèse")}>
          {s.centralDecision || s.objective ? <DetailRows rows={[...(s.centralDecision ? [["Décision centrale", s.centralDecision] as const] : []), ...(s.objective ? [["Objectif reformulé", s.objective] as const] : [])]} /> : null}
          {s.confidence !== null && <div className="mt-5"><ConfidenceBar value={s.confidence} label="Niveau de confiance" /></div>}
          {s.value.length > 0 && <Block icon={<Flag size={14} />} title="Valeur à créer"><DetailRows rows={s.value} /></Block>}
          {s.offer.rows.length > 0 && <Block icon={<CircleDollarSign size={14} />} title={s.offer.name ? `Offre recommandée · ${s.offer.name}` : "Offre recommandée"}>
            <DetailRows rows={s.offer.rows} />
            {s.price && <NightCard label="Prix recommandé" className="mt-4 rounded-[22px]"><p className={cn("mt-2", s.price.length <= 14 ? "numeral text-[44px]" : "text-[17px] leading-[1.45] text-white/95")}>{s.price}</p>{s.offer.justification && <p className="mt-2 text-[13px] leading-relaxed text-white/65">{s.offer.justification}</p>}</NightCard>}
          </Block>}
          {s.expectedImpact && <Block icon={<LineChart size={14} />} title="Impact attendu"><p className="text-sm leading-relaxed text-muted-foreground">{s.expectedImpact}</p></Block>}
          {s.psychology.length > 0 && <Block icon={<LineChart size={14} />} title="Ce que l’audience a révélé"><DetailRows rows={s.psychology} /></Block>}
        </SectionCard>

        {hasMarketing && (
          <SectionCard id="marketing" onCopy={() => void notify(sectionText("marketing", s), "Marketing")}>
            {s.priceRange && <p className="text-sm"><span className="text-muted-foreground">Fourchette de prix · </span>{s.priceRange}</p>}
            {s.pricing.length > 0 && <div className="mt-4 space-y-5">{s.pricing.map((m) => m.percent !== null ? <ConfidenceBar key={m.label} value={m.percent} label={m.label} /> : <DetailRows key={m.label} rows={[[m.label, m.value]]} />)}</div>}
            {s.monetization.length > 0 && <Block icon={<CalendarDays size={14} />} title="Monétisation immédiate"><DetailRows rows={s.monetization} /></Block>}
            {s.opportunities.length > 0 && <Block icon={<Megaphone size={14} />} title="Opportunités détectées">
              <div className="grid gap-2">{s.opportunities.map((item) => <article key={item.title} className="rounded-[16px] bg-muted p-4"><h3 className="text-sm font-medium">{item.title}</h3><div className="mt-3"><DetailRows rows={item.rows} /></div></article>)}</div>
            </Block>}
          </SectionCard>
        )}

        {s.branding && (
          <SectionCard id="branding" onCopy={() => void notify(sectionText("branding", s), "Branding")}>
            {s.branding.platform && <div className="rounded-[18px] bg-pastel p-4"><p className="text-[12px] font-medium">Plateforme recommandée</p><p className="mt-1 text-xl font-light leading-snug">{s.branding.platform}</p>{s.branding.priority && <p className="mt-1 text-[13px] text-foreground/70">{s.branding.priority}</p>}</div>}
            {s.branding.rows.length > 0 && <div className="mt-4"><DetailRows rows={s.branding.rows} /></div>}
            {s.branding.avoid.length > 0 && <Block title="Sujets à éviter"><div className="flex flex-wrap gap-2">{s.branding.avoid.map((item) => <span key={item} className="rounded-full bg-muted px-3 py-1.5 text-xs">{item}</span>)}</div></Block>}
          </SectionCard>
        )}

        {hasPlan && (
          <SectionCard id="plan" onCopy={() => void notify(sectionText("plan", s), "Plan d’action")}>
            {s.priorities.length > 0 && <ol className="space-y-2">{s.priorities.map((p, index) => (
              <li key={`${index}-${p.action}`} className="flex gap-3 rounded-[16px] bg-muted p-3.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-card text-[11px] font-medium">{index + 1}</span>
                <div className="min-w-0"><p className="text-sm font-medium leading-snug">{p.action}</p>{onWrite && <WriteThis text={p.action} onWrite={onWrite} />}{(p.impact || p.delay) && <p className="mt-1 text-[12px] text-muted-foreground">{[p.delay, p.impact].filter(Boolean).join(" · ")}</p>}{p.signal && <p className="mt-1 text-[12px] text-muted-foreground">Signal · {p.signal}</p>}</div>
              </li>
            ))}</ol>}
            {s.ninetyDays.length > 0 && <Block icon={<CalendarDays size={14} />} title="Plan sur 90 jours">
              <ol>{s.ninetyDays.map((phase) => <li key={phase.phase + phase.title} className="relative border-l border-border pb-5 pl-5 last:pb-0"><span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-leaf" /><p className="text-[12px] text-muted-foreground">{phase.phase}</p><h3 className="mt-0.5 text-sm font-medium">{phase.title}</h3><ul className="mt-2 space-y-1.5">{phase.actions.map((action) => <li key={action} className="flex items-start gap-2 text-[13px] text-muted-foreground"><Check size={13} className="mt-0.5 shrink-0" />{action}</li>)}</ul></li>)}</ol>
            </Block>}
          </SectionCard>
        )}

        {hasDecision && (
          <SectionCard id="decision" onCopy={() => void notify(sectionText("decision", s), "Fiabilité")}>
            {(s.strategistScore !== null || s.criticalScore !== null) && <div className="flex flex-wrap gap-x-8 gap-y-4">
              {s.strategistScore !== null && <div className="flex flex-col items-center gap-2"><ArcGauge value={s.strategistScore} label="Stratège" size={88} ink="var(--ink-leaf)" /><p className="text-[12px] text-muted-foreground">Score du Stratège</p></div>}
              {s.criticalScore !== null && <div className="flex flex-col items-center gap-2"><ArcGauge value={s.criticalScore} label="Critique" size={88} ink="var(--ink-sky)" /><p className="text-[12px] text-muted-foreground">Relecture critique</p></div>}
            </div>}
            {s.criticalScore !== null && personas.length > 0 && (
              <div className="night-card relative isolate mt-4 flex items-center gap-3 overflow-hidden rounded-[20px] p-3.5 text-white"><NightGlows />
                <span className="relative flex shrink-0">{personas.slice(0, 3).map((p, i) => <span key={p.id} className={cn("grid h-8 w-8 place-items-center overflow-hidden rounded-full relative border-2 border-[oklch(0.16_0.01_275)] bg-pastel text-[11px] text-foreground", i > 0 && "-ml-2.5")}>{p.image ? <img src={p.image} alt="" className="h-full w-full object-cover object-[50%_25%]" /> : p.name.slice(0, 1)}</span>)}</span>
                <p className="relative text-[13px] leading-snug text-white/85">Bâtie sur ce que votre audience a réellement écrit, puis relue par une critique indépendante.</p>
              </div>
            )}
            {(s.verdict || gap !== null) && <div className="mt-4 flex items-center gap-3">{s.verdict && <span className="rounded-full bg-primary px-3 py-1.5 text-xs text-primary-foreground">{s.verdict}</span>}{gap !== null && <p className="text-[12px] leading-relaxed text-muted-foreground">L’écart de {gap} points entre les deux lectures compte plus que le premier chiffre seul.</p>}</div>}
            {s.criticalReview.length > 0 && <Block icon={<ShieldCheck size={14} />} title="Regard critique · 2ᵉ avis indépendant"><DetailRows rows={s.criticalReview} /></Block>}
            {s.risks.length > 0 && <Block icon={<ShieldCheck size={14} />} title="Risques à surveiller"><DetailRows rows={s.risks.map(([risk, mitigation]) => [risk, mitigation ? `Parade · ${mitigation}` : ""] as const)} /></Block>}
            {s.successIndicators.length > 0 && <Block title="Indicateurs de succès"><div className="flex flex-wrap gap-2">{s.successIndicators.map((item) => <span key={item} className="rounded-full bg-pastel px-3 py-1.5 text-xs">{item}</span>)}</div></Block>}
            {s.questions.length > 0 && <Block title="Points à clarifier"><ul className="space-y-2">{s.questions.map((item) => <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><ChevronRight size={14} className="mt-1 shrink-0" />{item}</li>)}</ul></Block>}
          </SectionCard>
        )}
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-background px-4 pb-3 pt-2 min-[641px]:static min-[641px]:mt-6 min-[641px]:bg-transparent min-[641px]:p-0">
        <button onClick={() => (onGoToCreator ? onGoToCreator() : setCreatorNotice(true))} aria-describedby="creator-notice" className="mx-auto flex h-11 w-full max-w-[430px] items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground min-[641px]:ml-auto min-[641px]:mr-0 min-[641px]:w-auto">Passer au Créateur<ArrowRight size={16} /></button>
        {!live && <p id="creator-notice" className="mt-1.5 text-center text-[11px] text-muted-foreground min-[641px]:text-right">{creatorNotice ? "Le Créateur n’est pas encore construit dans cette démo." : "Bouton indicatif · le Créateur n’est pas encore construit."}</p>}
      </div>

      {toast && <p role="status" className="animate-fade fixed inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full bg-primary px-4 py-2 text-[13px] text-primary-foreground">{toast}</p>}

      <Dialog open={confirmNew} onOpenChange={setConfirmNew}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-[24px] sm:max-w-[400px]">
          <DialogHeader><DialogTitle>Commencer un nouvel entretien ?</DialogTitle><DialogDescription>{live ? "Une nouvelle conversation démarre. Votre stratégie actuelle reste dans votre historique." : "Votre conversation d’exemple sera réinitialisée. Le rapport téléchargé reste disponible."}</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2"><button onClick={() => setConfirmNew(false)} className="h-11 rounded-full bg-muted px-4 text-sm">Annuler</button><button onClick={() => { setConfirmNew(false); onNewInterview(); }} className="h-11 rounded-full bg-primary px-4 text-sm text-primary-foreground">Nouvel entretien</button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActionPill({ onClick, icon, label, primary = false, disabled = false }: { onClick: () => void; icon: ReactNode; label: string; primary?: boolean; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] transition-transform active:scale-95 disabled:opacity-60", primary ? "bg-primary text-primary-foreground" : "bg-muted")}>
      {icon}{label}
    </button>
  );
}

/** Découpe « 1. … 2. … 3. … » en étapes lisibles ; sinon, un simple paragraphe. */
export function splitSteps(text: string): string[] {
  const parts = text.split(/(?:^|\s)\d{1,2}[.)]\s+/).map((p) => p.trim()).filter(Boolean);
  return parts.length >= 2 ? parts : [text.trim()];
}

function Steps({ text, onWrite, dark = false }: { text: string; onWrite?: ((text: string) => void) | undefined; dark?: boolean }) {
  const steps = splitSteps(text);
  if (steps.length === 1) return <><p className={cn("mt-1 text-[14px] leading-relaxed", dark ? "text-white/80" : "text-foreground/75")}>{steps[0]}</p>{onWrite && steps[0] && <WriteThis text={steps[0]} onWrite={onWrite} dark={dark} />}</>;
  return (
    <ol className="mt-2 space-y-2">
      {steps.map((step, i) => (
        <li key={i} className={cn("flex gap-2.5 text-[14px] leading-relaxed", dark ? "text-white/85" : "text-foreground/80")}>
          <span className={cn("mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[10px] font-medium", dark ? "bg-white/12 text-white" : "bg-background/70")}>{i + 1}</span>
          <span className="min-w-0">{step}{onWrite && <WriteThis text={step} onWrite={onWrite} dark={dark} />}</span>
        </li>
      ))}
    </ol>
  );
}

/** Une étape du plan devient un contenu : le Créateur s'ouvre avec la demande déjà formulée. */
function WriteThis({ text, onWrite, dark = false }: { text: string; onWrite: (text: string) => void; dark?: boolean }) {
  return (
    <button type="button" onClick={() => onWrite(text)} aria-label={`Écrire ça : ${text.slice(0, 80)}`} className={cn("mt-1.5 flex h-7 w-fit items-center gap-1 rounded-full px-2.5 text-[12px] font-medium active:scale-95", dark ? "bg-white text-[oklch(0.16_0.008_270)]" : "bg-pastel text-foreground")}>
      <PenLine size={12} />Écrire ça
    </button>
  );
}

function SectionCard({ id, onCopy, children }: { id: SectionId; onCopy: () => void; children: ReactNode }) {
  const { label, question } = SECTION_LABELS[id];
  return (
    <section id={`strategy-section-${id}`} aria-labelledby={`strategy-title-${id}`} className="scroll-mt-28 rounded-[22px] border border-border bg-card p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id={`strategy-title-${id}`} className="text-[17px] font-medium">{label}</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{question}</p>
        </div>
        <button type="button" onClick={onCopy} aria-label={`Copier la section ${label}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors active:text-foreground"><Copy size={14} /></button>
      </div>
      {children}
    </section>
  );
}

function Block({ icon, title, children }: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="mt-5 border-t border-border pt-4">
      <h3 className="mb-3 flex items-center gap-2 text-[13px] font-medium">{icon}{title}</h3>
      {children}
    </div>
  );
}
