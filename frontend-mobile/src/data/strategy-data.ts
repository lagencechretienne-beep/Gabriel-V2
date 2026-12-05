/**
 * Forme unique d'une stratégie, lue par l'écran de résultat du Stratège.
 * `adaptStrategy` transforme la réponse réelle du serveur ; `demoStrategy` ne sert qu'en test et en démonstration.
 * Règle : on n'invente rien. Une information absente reste vide et l'écran n'affiche pas la section.
 */
import { strategyExample } from "@/data/strategy";
import { cleanText } from "@/lib/adapters";

type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Row = [string, string];

export type StrategyData = {
  id: string;
  confidence: number | null;
  strategistScore: number | null;
  criticalScore: number | null;
  verdict: string;
  decision: string;
  thisWeek: string;
  objective: string;
  centralDecision: string;
  expectedImpact: string;
  price: string;
  priceRange: string;
  offer: { name: string; rows: Row[]; justification: string };
  value: Row[];
  psychology: Row[];
  monetization: Row[];
  pricing: Array<{ label: string; value: string; percent: number | null }>;
  opportunities: Array<{ title: string; rows: Row[] }>;
  branding: { platform: string; priority: string; rows: Row[]; avoid: string[] } | null;
  priorities: Array<{ action: string; signal: string; impact: string; delay: string }>;
  ninetyDays: Array<{ phase: string; title: string; actions: string[] }>;
  criticalReview: Row[];
  risks: Row[];
  successIndicators: string[];
  questions: string[];
};

const text = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (typeof v === "string" || typeof v === "number") return cleanText(v);
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(" · ");
  if (typeof v === "object") return Object.values(v as Raw).map(text).filter(Boolean).join(" · ");
  return "";
};

const strings = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [v] : []).map(text).filter(Boolean);

/** Pourcentage 0-100 à partir d'un nombre (0-1 ou 0-100) ou d'un texte « 72 % ». */
export function toPercent(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", ".").replace("%", ""));
  if (!Number.isFinite(n)) return null;
  const pct = n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

const rows = (pairs: Array<[string, unknown]>): Row[] =>
  pairs.map(([label, value]): Row => [label, text(value)]).filter(([, value]) => value !== "");

function verdictLabel(raw: unknown): string {
  const v = String(raw ?? "").toLowerCase();
  if (!v) return "";
  if (v.includes("fragile")) return "Fragile";
  if (v.includes("ajust")) return "À ajuster";
  return "Solide";
}

export function adaptStrategy(id: string, d: Raw): StrategyData {
  const ed = (d["executive_decision"] ?? {}) as Raw;
  const offer = (d["offre_recommandee"] ?? {}) as Raw;
  const pricing = (d["pricing_logic"] ?? {}) as Raw;
  const imon = (d["immediate_monetization_plan"] ?? {}) as Raw;
  const vtc = (d["value_to_create"] ?? {}) as Raw;
  const ap = (d["audience_psychology_used"] ?? {}) as Raw;
  const sm = (d["social_media_decision"] ?? {}) as Raw;
  const content = (d["strategie_contenu"] ?? {}) as Raw;
  const crit = (d["critique_strategique"] ?? {}) as Raw;
  const plan = (d["plan_90_jours"] ?? {}) as Raw;

  const decision = text(ed["one_sentence_decision"]) || text(d["decision_centrale"]) || text(d["message_central"]);
  const central = text(d["decision_centrale"]);

  const phases = ["phase_1", "phase_2", "phase_3"].flatMap((key, index) => {
    const ph = plan[key] as Raw | undefined;
    if (!ph) return [];
    const actions = strings(ph["taches"]).length ? strings(ph["taches"]) : strings(ph["objectifs"]);
    return [{ phase: text(ph["periode"]) || `Phase ${index + 1}`, title: text(ph["titre"]) || `Phase ${index + 1}`, actions }];
  });

  const platform = text(sm["best_platform"]);
  const brandRows = rows([
    ["Format", sm["best_content_format"] || content["format_prioritaire"]],
    ["Angle", sm["main_content_angle"]],
    ["Premier contenu à créer", sm["first_post_or_video_to_create"]],
    ["Fréquence", content["frequence"]],
    ["Tonalité", content["tonalite"]],
  ]);
  const avoid = strings(content["sujets_a_eviter"]);

  return {
    id,
    confidence: toPercent(ed["confidence_score"]),
    strategistScore: toPercent(ed["confidence_score"]),
    criticalScore: toPercent(crit["confidence_score_independant"]),
    verdict: verdictLabel(crit["verdict"]),
    decision,
    thisWeek: text(ed["what_to_do_this_week"]),
    objective: text(d["objectif_utilisateur_reformule"]),
    centralDecision: central && central !== decision ? central : "",
    expectedImpact: text(ed["expected_business_impact"]),
    price: text(offer["prix_recommande"]),
    priceRange: text(pricing["fourchette"]),
    offer: {
      name: text(offer["nom"]),
      rows: rows([
        ["Cible précise", offer["cible_precise"]], ["Problème traité", offer["probleme_traite"]], ["Promesse", offer["promesse"]],
        ["Résultat attendu", offer["resultat_attendu"]], ["Format", offer["format"]], ["Livrables", offer["livrables"]],
        ["Message de vente", offer["message_de_vente"]],
      ]),
      justification: text(offer["justification_prix"]),
    },
    value: rows([
      ["Valeur centrale", vtc["core_value"]], ["Pourquoi cette valeur compte", vtc["why_this_value_matters"]],
      ["Ce que l’audience achète vraiment", vtc["what_the_audience_is_really_buying"]], ["Écart à combler", vtc["value_gap_in_current_business"]],
      ["Message central", d["message_central"]], ["Angle positionnel", d["angle_positionnel"]],
    ]),
    psychology: rows([
      ["Problème principal", ap["main_problem"]], ["Désir principal", ap["main_desire"]], ["Peur principale", ap["main_fear"]],
      ["Frustration clé", ap["main_frustration"]], ["Objection principale", ap["main_objection"]], ["Valeurs recherchées", ap["values_sought"]],
    ]),
    monetization: rows([
      ["Dans 24 h", imon["next_24h_action"]], ["Dans 7 jours", imon["next_7_days_action"]], ["Offre à tester", imon["first_offer_to_test"]],
      ["Appel à l’action", imon["first_call_to_action"]], ["Mesure clé", imon["metric_to_watch"]],
    ]),
    pricing: ([["Valeur perçue", pricing["valeur_percue"]], ["Douleur du marché", pricing["niveau_douleur"]], ["Budget cible", pricing["capacite_paiement"]]] as Array<[string, unknown]>)
      .map(([label, value]) => ({ label, value: text(value), percent: typeof value === "number" || /^\s*\d+([.,]\d+)?\s*%?\s*$/.test(String(value ?? "")) ? toPercent(value) : null }))
      .filter((m) => m.value !== ""),
    opportunities: (Array.isArray(d["opportunites_marche"]) ? (d["opportunites_marche"] as Raw[]) : []).filter((o) => o && typeof o === "object").map((o, i) => ({
      title: text(o["titre"]) || text(o["recommandation"]) || `Opportunité ${i + 1}`,
      rows: rows([["Décision recommandée", o["recommandation"]], ["Action concrète", o["action_concrete"]], ["Mesure de succès", o["mesure_succes"]], ["Signal détecté", o["signal"]], ["Lecture stratégique", o["lecture_strategique"]]]),
    })),
    branding: platform || brandRows.length || avoid.length ? { platform, priority: text(sm["posting_priority_this_week"]), rows: brandRows, avoid } : null,
    priorities: (Array.isArray(d["recommandations_prioritaires"]) ? (d["recommandations_prioritaires"] as unknown[]) : []).map((r) => {
      const o = (typeof r === "object" && r ? r : {}) as Raw;
      return { action: typeof r === "object" ? text(o["action"]) : text(r), signal: text(o["signal_source"]), impact: text(o["impact"]), delay: text(o["delai"]) };
    }).filter((p) => p.action),
    ninetyDays: phases,
    criticalReview: rows([
      ["Point faible principal", crit["point_faible_principal"]], ["Ce qu’un contrarien ferait", crit["angle_contrarien"]],
      ["Risque non couvert", crit["risque_non_couvert"]], ["Ajustement recommandé", crit["ajustement_recommande"]],
    ]),
    risks: (Array.isArray(d["risques"]) ? (d["risques"] as unknown[]) : []).map((r): Row => {
      const o = (typeof r === "object" && r ? r : {}) as Raw;
      return [typeof r === "object" ? text(o["risque"]) : text(r), text(o["mitigation"])];
    }).filter(([risk]) => risk),
    successIndicators: strings(d["indicateurs_succes"]),
    questions: strings(d["questions_a_clarifier"]),
  };
}

/** Exemple affiché seulement en test et en démonstration. */
export const demoStrategy: StrategyData = {
  id: "demo",
  confidence: strategyExample.confidence,
  strategistScore: strategyExample.strategistScore,
  criticalScore: strategyExample.criticalScore,
  verdict: strategyExample.verdict,
  decision: strategyExample.decision,
  thisWeek: strategyExample.thisWeek,
  objective: strategyExample.objective,
  centralDecision: strategyExample.centralDecision,
  expectedImpact: "Élevé",
  price: strategyExample.price,
  priceRange: strategyExample.priceRange,
  offer: {
    name: "",
    rows: [
      ["Cible précise", strategyExample.offer.target], ["Problème traité", strategyExample.offer.problem], ["Promesse", strategyExample.offer.promise],
      ["Résultat attendu", strategyExample.offer.result], ["Format", strategyExample.offer.format], ["Message de vente", strategyExample.offer.salesMessage],
    ],
    justification: strategyExample.offer.justification,
  },
  value: strategyExample.value.map(([a, b]): Row => [a, b]),
  psychology: strategyExample.psychology.map(([a, b]): Row => [a, b]),
  monetization: strategyExample.monetization.map(([a, b]): Row => [a, b]),
  pricing: [
    { label: "Valeur perçue", value: "72 %", percent: 72 },
    { label: "Douleur du marché", value: "68 %", percent: 68 },
    { label: "Budget cible", value: "61 %", percent: 61 },
  ],
  opportunities: strategyExample.opportunities.map((o) => ({
    title: o.title,
    rows: [["Décision recommandée", o.decision], ["Action concrète", o.action], ["Mesure de succès", o.measure], ["Signal détecté", o.signal], ["Lecture stratégique", o.reading]],
  })),
  branding: {
    platform: strategyExample.branding.platform,
    priority: strategyExample.branding.priority,
    rows: [["Format", strategyExample.branding.format], ["Angle", strategyExample.branding.angle], ["Premier contenu à créer", strategyExample.branding.firstContent], ["Fréquence", strategyExample.branding.frequency], ["Tonalité", strategyExample.branding.tone]],
    avoid: [...strategyExample.branding.avoid],
  },
  priorities: strategyExample.priorities.map(([action, signal, impact, delay]) => ({ action, signal, impact, delay })),
  ninetyDays: strategyExample.ninetyDays.map((p) => ({ phase: p.phase, title: p.title, actions: [...p.actions] })),
  criticalReview: strategyExample.criticalReview.map(([a, b]): Row => [a, b]),
  risks: strategyExample.risks.map(([a, b]): Row => [a, b]),
  successIndicators: [...strategyExample.successIndicators],
  questions: [...strategyExample.questions],
};

/** Rapport téléchargeable (Markdown), généré à partir des seules données de la stratégie. */
export function buildReportMarkdown(s: StrategyData, title = "Votre stratégie"): string {
  const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  const kv = (items: Row[]) => items.map(([k, v]) => `**${k}** : ${v}`).join("\n\n");
  const out: string[] = [`# ${title}`];
  if (s.decision) out.push(`## Décision prioritaire\n${s.decision}`);
  if (s.thisWeek) out.push(`## Cette semaine\n${s.thisWeek}`);
  if (s.confidence !== null) out.push(`Niveau de confiance : ${s.confidence} %`);
  if (s.centralDecision) out.push(`## Décision centrale\n${s.centralDecision}`);
  if (s.objective) out.push(`## Objectif reformulé\n${s.objective}`);
  if (s.value.length) out.push(`## Valeur à créer\n${kv(s.value)}`);
  if (s.offer.rows.length) out.push(`## Offre recommandée\n${s.price ? `Prix recommandé : ${s.price}\n\n` : ""}${kv(s.offer.rows)}${s.offer.justification ? `\n\n${s.offer.justification}` : ""}`);
  if (s.psychology.length) out.push(`## Psychologie de l’audience\n${kv(s.psychology)}`);
  if (s.monetization.length) out.push(`## Monétisation immédiate\n${kv(s.monetization)}`);
  if (s.branding) out.push(`## Branding\n${s.branding.platform ? `Plateforme : ${s.branding.platform}\n\n` : ""}${kv(s.branding.rows)}${s.branding.avoid.length ? `\n\nÀ éviter :\n${list(s.branding.avoid)}` : ""}`);
  if (s.priorities.length) out.push(`## Priorités\n${s.priorities.map((p, i) => `${i + 1}. ${p.action}${p.delay ? ` (${p.delay})` : ""}`).join("\n")}`);
  if (s.ninetyDays.length) out.push(`## Plan sur 90 jours\n${s.ninetyDays.map((p) => `### ${p.phase} — ${p.title}\n${list(p.actions)}`).join("\n\n")}`);
  if (s.criticalReview.length) out.push(`## Regard critique\n${s.verdict ? `Verdict : ${s.verdict}\n\n` : ""}${kv(s.criticalReview)}`);
  if (s.risks.length) out.push(`## Risques\n${s.risks.map(([r, m]) => `- ${r}${m ? ` → ${m}` : ""}`).join("\n")}`);
  if (s.successIndicators.length) out.push(`## Indicateurs de succès\n${list(s.successIndicators)}`);
  if (s.questions.length) out.push(`## Points à clarifier\n${list(s.questions)}`);
  return `${out.join("\n\n")}\n`;
}
