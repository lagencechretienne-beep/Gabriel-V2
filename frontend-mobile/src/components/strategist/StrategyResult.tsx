import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Check, ChevronRight, CircleDollarSign, Download, Flag, LineChart, Megaphone, RefreshCw, ShieldCheck, Target } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buildReportMarkdown, type StrategyData } from "@/data/strategy-data";
import { useAnalysisData } from "@/data/analysis-context";
import { BenefitNote, ConfidenceBar, DetailRows, ExampleBadge, StrategyContextCard, StrategyTitle } from "./StrategyPrimitives";

const sections = [
  { id: "synthese", number: "01", label: "Synthèse", question: "Qu’est-ce que je dois faire ?" },
  { id: "marketing", number: "02", label: "Marketing", question: "Comment vendre, à quel prix, et par où commencer ?" },
  { id: "branding", number: "03", label: "Branding", question: "Où et comment m’exprimer ?" },
  { id: "plan", number: "04", label: "Plan d’action", question: "Dans quel ordre ?" },
  { id: "decision", number: "05", label: "Décision", question: "Puis-je me fier à cette stratégie ?" },
] as const;

type SectionId = (typeof sections)[number]["id"];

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

function SmallMetric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-[18px] bg-muted p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-light tracking-[-0.04em]">{value}</p></div>;
}

export function StrategyResult({ strategy: s, live, onNewInterview, onGoToCreator }: { strategy: StrategyData; live: boolean; onNewInterview: () => void; onGoToCreator?: (() => void) | undefined }) {
  const { analysis } = useAnalysisData();
  const [openSections, setOpenSections] = useState<string[]>(["synthese"]);
  const [creatorNotice, setCreatorNotice] = useState(false);
  const [active, setActive] = useState<SectionId>("synthese");
  const [readingProgress, setReadingProgress] = useState(0);
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      let current: SectionId = "synthese";
      for (const section of sections) {
        const element = document.getElementById(`strategy-section-${section.id}`);
        if (element && element.getBoundingClientRect().top <= 220) current = section.id;
      }
      setActive(current);
      const available = document.documentElement.scrollHeight - window.innerHeight;
      setReadingProgress(available > 0 ? Math.min(100, Math.max(0, (window.scrollY / available) * 100)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (id: SectionId) => {
    setOpenSections((current) => current.includes(id) ? current : [...current, id]);
    setActive(id);
    window.setTimeout(() => document.getElementById(`strategy-section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const navigation = (desktop: boolean) => (
    <nav aria-label={desktop ? "Sommaire de la stratégie" : "Sections de la stratégie"} className={desktop ? "space-y-1" : "flex gap-1 overflow-x-auto pb-1"}>
      {sections.map((section) => (
        <button key={section.id} onClick={() => goTo(section.id)} aria-current={active === section.id ? "location" : undefined} className={desktop
          ? `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm ${active === section.id ? "bg-pastel font-medium" : "text-muted-foreground"}`
          : `min-h-11 shrink-0 rounded-full px-3 text-xs ${active === section.id ? "bg-pastel font-medium" : "text-muted-foreground"}`}>
          <span>{section.number}</span>{desktop && <span>{section.label}</span>}
        </button>
      ))}
    </nav>
  );

  const hasMarketing = s.pricing.length > 0 || s.monetization.length > 0 || s.opportunities.length > 0 || s.priceRange !== "";
  const hasCritique = s.criticalScore !== null || s.criticalReview.length > 0;
  const gap = s.strategistScore !== null && s.criticalScore !== null ? Math.abs(s.strategistScore - s.criticalScore) : null;
  const itemCard = "scroll-mt-36 rounded-[22px] border-0 bg-card px-5 shadow-[var(--shadow-soft)]";

  return (
    <div className="strategy-result pb-24 min-[641px]:pb-8">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-muted"><span className="block h-full bg-leaf transition-[width]" style={{ width: `${readingProgress}%` }} /></div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
        {!live ? <ExampleBadge /> : <span />}
        <div className="flex gap-2">
          <button onClick={() => downloadReport(s, live)} className="inline-flex h-11 items-center gap-2 rounded-full bg-card px-4 text-sm shadow-[var(--shadow-soft)]"><Download size={16} />Télécharger</button>
          <button onClick={() => setConfirmNew(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-card px-4 text-sm shadow-[var(--shadow-soft)]"><RefreshCw size={15} />Nouvel entretien</button>
        </div>
      </div>
      <StrategyTitle eyebrow="Le Stratège · Restitution" first="Votre stratégie" description={live ? "Diagnostic établi à partir de l’entretien stratégique et de l’analyse d’audience." : "Diagnostic d’exemple établi à partir de l’entretien stratégique et de l’analyse d’audience."} />
      {(!live || analysis.title) && <div className="mb-5"><StrategyContextCard compact /></div>}

      <div className="sticky top-[82px] z-20 -mx-4 mb-4 bg-background/95 px-4 py-2 backdrop-blur-xl min-[641px]:hidden">{navigation(false)}</div>

      <div className="min-[641px]:grid min-[641px]:grid-cols-[210px_minmax(0,1fr)] min-[641px]:items-start min-[641px]:gap-8">
        <aside className="sticky top-28 hidden rounded-[22px] bg-card p-3 shadow-[var(--shadow-soft)] min-[641px]:block">{navigation(true)}<p className="mt-4 px-3 text-xs leading-relaxed text-muted-foreground">Lecture {Math.round(readingProgress)} %</p></aside>

        <Accordion type="multiple" value={openSections} onValueChange={setOpenSections} className="space-y-3">
          <AccordionItem value="synthese" id="strategy-section-synthese" className={itemCard}>
            <AccordionTrigger className="min-h-[76px] py-4 hover:no-underline"><SectionHeading number="01" title="Synthèse" question="Qu’est-ce que je dois faire ?" /></AccordionTrigger>
            <AccordionContent>
              {s.decision ? (
                <div className="rounded-[20px] bg-pastel p-5">
                  <p className="flex items-center gap-2 text-xs font-medium"><Target size={15} />Décision prioritaire</p>
                  <p className="mt-3 text-[22px] font-medium leading-[1.25] tracking-[-0.03em]">{s.decision}</p>
                  {s.thisWeek && <div className="mt-5 border-t border-foreground/10 pt-4"><p className="text-xs font-medium">Cette semaine</p><p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.thisWeek}</p></div>}
                </div>
              ) : <p className="text-sm text-muted-foreground">Aucune décision prioritaire n’a été fournie pour cette stratégie.</p>}
              {s.confidence !== null && <div className="mt-5"><ConfidenceBar value={s.confidence} label="Niveau de confiance" /></div>}
              {s.value.length > 0 && <><Subheading icon={<Flag size={15} />} title="Valeur à créer" /><DetailRows rows={s.value} /></>}
              {s.offer.rows.length > 0 && <><Subheading icon={<CircleDollarSign size={15} />} title={s.offer.name ? `Offre recommandée · ${s.offer.name}` : "Offre recommandée"} /><DetailRows rows={s.offer.rows} /></>}
              {s.price && <div className="my-5 rounded-[20px] bg-primary p-5 text-primary-foreground"><p className="text-sm text-primary-foreground/70">Prix recommandé</p><p className="mt-2 text-4xl font-light">{s.price}</p>{s.offer.justification && <p className="mt-2 text-sm leading-relaxed text-primary-foreground/70">{s.offer.justification}</p>}</div>}
              {(s.confidence !== null || s.price || s.expectedImpact) && (
                <div className="grid grid-cols-3 gap-2">
                  {s.confidence !== null && <SmallMetric label="Alignement" value={`${s.confidence} %`} />}
                  {s.price && <SmallMetric label="Prix" value={s.price} />}
                  {s.expectedImpact && <SmallMetric label="Impact" value={s.expectedImpact.length > 14 ? "Voir détail" : s.expectedImpact} />}
                </div>
              )}
              {s.expectedImpact.length > 14 && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.expectedImpact}</p>}
              {(s.centralDecision || s.objective) && <div className="mt-6 space-y-4"><DetailRows rows={[...(s.centralDecision ? [["Décision centrale", s.centralDecision] as const] : []), ...(s.objective ? [["Objectif reformulé", s.objective] as const] : [])]} /></div>}
              {s.psychology.length > 0 && <><Subheading icon={<LineChart size={15} />} title="Psychologie audience · signaux actifs" /><DetailRows rows={s.psychology} /></>}
            </AccordionContent>
          </AccordionItem>

          {hasMarketing && (
            <AccordionItem value="marketing" id="strategy-section-marketing" className={itemCard}>
              <AccordionTrigger className="min-h-[76px] py-4 hover:no-underline"><SectionHeading number="02" title="Marketing" question="Comment vendre, à quel prix, et par où commencer ?" /></AccordionTrigger>
              <AccordionContent>
                {s.priceRange && <div className="grid grid-cols-3 gap-2"><SmallMetric label="Fourchette" value={s.priceRange} /></div>}
                {s.pricing.length > 0 && (
                  <div className="mt-5 space-y-5">
                    {s.pricing.map((m) => m.percent !== null ? <ConfidenceBar key={m.label} value={m.percent} label={m.label} /> : <DetailRows key={m.label} rows={[[m.label, m.value]]} />)}
                  </div>
                )}
                {s.monetization.length > 0 && <><Subheading icon={<CalendarDays size={15} />} title="Plan de monétisation immédiate" /><DetailRows rows={s.monetization} /></>}
                {s.opportunities.length > 0 && <>
                  <Subheading icon={<Megaphone size={15} />} title="Opportunités détectées" />
                  <div className="space-y-3">{s.opportunities.map((item) => <article key={item.title} className="rounded-[20px] bg-muted p-4"><h3 className="font-medium">{item.title}</h3><div className="mt-4"><DetailRows rows={item.rows} /></div></article>)}</div>
                </>}
              </AccordionContent>
            </AccordionItem>
          )}

          {s.branding && (
            <AccordionItem value="branding" id="strategy-section-branding" className={itemCard}>
              <AccordionTrigger className="min-h-[76px] py-4 hover:no-underline"><SectionHeading number="03" title="Branding" question="Où et comment m’exprimer ?" /></AccordionTrigger>
              <AccordionContent>
                {s.branding.platform && <div className="rounded-[20px] bg-pastel p-5"><p className="text-xs font-medium">Plateforme recommandée</p><p className="mt-2 text-2xl font-light leading-snug">{s.branding.platform}</p>{s.branding.priority && <p className="mt-2 text-sm text-muted-foreground">{s.branding.priority}</p>}</div>}
                {s.branding.rows.length > 0 && <div className="mt-5"><DetailRows rows={s.branding.rows} /></div>}
                {s.branding.avoid.length > 0 && <><p className="mb-2 mt-6 text-sm font-medium">Sujets à éviter</p><div className="flex flex-wrap gap-2">{s.branding.avoid.map((item) => <span key={item} className="rounded-full bg-muted px-3 py-1.5 text-xs">{item}</span>)}</div></>}
              </AccordionContent>
            </AccordionItem>
          )}

          {(s.priorities.length > 0 || s.ninetyDays.length > 0) && (
            <AccordionItem value="plan" id="strategy-section-plan" className={itemCard}>
              <AccordionTrigger className="min-h-[76px] py-4 hover:no-underline"><SectionHeading number="04" title="Plan d’action" question="Dans quel ordre ?" /></AccordionTrigger>
              <AccordionContent>
                {s.priorities.length > 0 && <div className="space-y-3">{s.priorities.map((p, index) => (
                  <article key={`${index}-${p.action}`} className="flex gap-3 rounded-[18px] bg-muted p-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-card text-xs">{index + 1}</span>
                    <div><h3 className="text-sm font-medium">{p.action}</h3>{(p.signal || p.impact || p.delay) && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{p.signal && <>Signal · {p.signal}<br /></>}{p.impact && <>Impact · {p.impact}<br /></>}{p.delay && <>Délai · {p.delay}</>}</p>}</div></article>
                ))}</div>}
                {s.ninetyDays.length > 0 && <>
                  <Subheading icon={<CalendarDays size={15} />} title="Plan sur 90 jours" />
                  <ol className="space-y-0">{s.ninetyDays.map((phase) => <li key={phase.phase + phase.title} className="relative border-l border-border pb-6 pl-5 last:pb-0"><span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-leaf" /><p className="text-xs text-muted-foreground">{phase.phase}</p><h3 className="mt-1 font-medium">{phase.title}</h3><ul className="mt-3 space-y-2">{phase.actions.map((action) => <li key={action} className="flex items-start gap-2 text-sm text-muted-foreground"><Check size={14} className="mt-1 shrink-0" />{action}</li>)}</ul></li>)}</ol>
                </>}
              </AccordionContent>
            </AccordionItem>
          )}

          {(hasCritique || s.risks.length > 0 || s.successIndicators.length > 0 || s.questions.length > 0) && (
            <AccordionItem value="decision" id="strategy-section-decision" className={itemCard}>
              <AccordionTrigger className="min-h-[76px] py-4 hover:no-underline"><SectionHeading number="05" title="Décision" question="Puis-je me fier à cette stratégie ?" /></AccordionTrigger>
              <AccordionContent>
                {(s.strategistScore !== null || s.criticalScore !== null) && <>
                  <p className="text-sm font-medium">Deux lectures de la même décision</p>
                  <div className="mt-4 grid gap-5">
                    {s.strategistScore !== null && <ConfidenceBar value={s.strategistScore} label="Score du Stratège" />}
                    {s.criticalScore !== null && <ConfidenceBar value={s.criticalScore} label="Relecture critique indépendante" />}
                  </div>
                </>}
                {(s.verdict || gap !== null) && <div className="mt-5 flex items-center gap-3">{s.verdict && <span className="rounded-full bg-primary px-3 py-1.5 text-xs text-primary-foreground">{s.verdict}</span>}{gap !== null && <p className="text-xs leading-relaxed text-muted-foreground">L’écart de {gap} points entre les deux lectures compte plus que le premier chiffre seul.</p>}</div>}
                {s.criticalReview.length > 0 && <><Subheading icon={<ShieldCheck size={15} />} title="Regard critique · 2ᵉ avis indépendant" /><DetailRows rows={s.criticalReview} /></>}
                {s.risks.length > 0 && <><Subheading icon={<ShieldCheck size={15} />} title="Risques à surveiller" /><DetailRows rows={s.risks.map(([risk, mitigation]) => [risk, mitigation ? `Mitigation · ${mitigation}` : ""] as const)} /></>}
                {s.successIndicators.length > 0 && <><p className="mb-2 mt-6 text-sm font-medium">Indicateurs de succès</p><div className="flex flex-wrap gap-2">{s.successIndicators.map((item) => <span key={item} className="rounded-full bg-pastel px-3 py-1.5 text-xs">{item}</span>)}</div></>}
                {s.questions.length > 0 && <><p className="mb-2 mt-6 text-sm font-medium">Points à clarifier</p><ul className="space-y-2">{s.questions.map((item) => <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><ChevronRight size={14} className="mt-1 shrink-0" />{item}</li>)}</ul></>}
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </div>
      <BenefitNote>Une décision immédiatement lisible, puis le détail pour vérifier, agir et mesurer.</BenefitNote>
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-background/95 p-4 backdrop-blur-xl min-[641px]:static min-[641px]:mt-6 min-[641px]:bg-transparent min-[641px]:p-0 min-[641px]:backdrop-blur-none">
        <button onClick={() => (onGoToCreator ? onGoToCreator() : setCreatorNotice(true))} aria-describedby="creator-notice" className="ml-auto flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground min-[641px]:w-auto">Passer au Créateur<ArrowRight size={16} /></button>
        {!live && <p id="creator-notice" className="mt-2 text-center text-xs text-muted-foreground min-[641px]:text-right">{creatorNotice ? "Le Créateur n’est pas encore construit dans cette démo." : "Bouton indicatif · le Créateur n’est pas encore construit."}</p>}
      </div>
      <Dialog open={confirmNew} onOpenChange={setConfirmNew}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-[24px] sm:max-w-[400px]">
          <DialogHeader><DialogTitle>Commencer un nouvel entretien ?</DialogTitle><DialogDescription>{live ? "Une nouvelle conversation démarre. Votre stratégie actuelle reste dans votre historique." : "Votre conversation d’exemple sera réinitialisée. Le rapport téléchargé reste disponible."}</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2"><button onClick={() => setConfirmNew(false)} className="h-11 rounded-full bg-muted px-4 text-sm">Annuler</button><button onClick={() => { setConfirmNew(false); onNewInterview(); }} className="h-11 rounded-full bg-primary px-4 text-sm text-primary-foreground">Nouvel entretien</button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SectionHeading({ number, title, question }: { number: string; title: string; question: string }) {
  return <span className="flex min-w-0 items-start gap-3 pr-3"><span className="mt-0.5 text-xs font-medium text-leaf">{number}</span><span><span className="block text-lg font-medium">{title}</span><span className="mt-1 block text-xs font-normal leading-relaxed text-muted-foreground">{question}</span></span></span>;
}

function Subheading({ icon, title }: { icon: React.ReactNode; title: string }) {
  return <h3 className="mb-4 mt-7 flex items-center gap-2 border-t border-border pt-6 text-sm font-medium">{icon}{title}</h3>;
}
