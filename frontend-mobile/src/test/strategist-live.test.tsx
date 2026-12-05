import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "@/App";
import { LiveAnalysisProvider } from "@/data/analysis-context";
import { adaptStrategy } from "@/data/strategy-data";
import analysisFixture from "./fixtures/analysis-reelle.json";
import strategyFixture from "./fixtures/strategie-reelle.json";

const history = [{ analysis_id: "cd4d1b59-4d1", title: "L'INTÉGRALE : Le Grand Débat", source: "YouTube", nb_commentaires: 150, created_at: "2026-11-18T14:43:53+00:00", has_strategy: false }];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("Adaptateur de stratégie : réponse réelle du serveur", () => {
  const s = adaptStrategy(strategyFixture.strategy_id, strategyFixture.strategy_result as Record<string, unknown>);

  it("reprend la décision, la confiance et la semaine à venir", () => {
    expect(s.decision).toMatch(/offre d.accompagnement express/);
    expect(s.confidence).toBe(90);
    expect(s.thisWeek.length).toBeGreaterThan(0);
  });
  it("retire la mise en forme sans changer le texte", () => {
    expect(JSON.stringify(s)).not.toContain("**");
  });
  it("reprend priorités, plan sur 90 jours, risques et indicateurs", () => {
    expect(s.priorities.length).toBeGreaterThan(0);
    expect(s.priorities[0]?.action).toBeTruthy();
    expect(s.ninetyDays.length).toBeGreaterThan(0);
    expect(s.risks[0]?.[0]).toBeTruthy();
    expect(s.successIndicators.length).toBeGreaterThan(0);
    expect(s.questions.length).toBeGreaterThan(0);
  });
  it("n’invente pas de regard critique ni de score indépendant quand ils manquent", () => {
    expect(s.criticalScore).toBeNull();
    expect(s.criticalReview).toEqual([]);
    expect(s.verdict).toBe("");
  });
  it("ne fabrique rien à partir d’une réponse vide", () => {
    const empty = adaptStrategy("x", {});
    expect(empty.decision).toBe("");
    expect(empty.confidence).toBeNull();
    expect(empty.priorities).toEqual([]);
    expect(empty.branding).toBeNull();
  });
});

describe("Stratège connecté", () => {
  let calls: Array<{ url: string; method: string; body: unknown }> = [];
  let chatReplies: Array<Record<string, unknown>> = [];
  let strategizeReply: () => Response = () => json({ job_id: "st_1" });
  let statusReply: (n: number) => Response = () => json({ status: "done", data: { strategy_id: "s-1", data: { strategie: strategyFixture.strategy_result } } });
  let statusCalls = 0;
  let analysisLoad: () => Response = () => json({ ...analysisFixture, strategie_result: null });

  beforeEach(() => {
    window.localStorage.clear();
    calls = []; chatReplies = []; statusCalls = 0;
    strategizeReply = () => json({ job_id: "st_1" });
    analysisLoad = () => json({ ...analysisFixture, strategie_result: null });
    statusReply = () => json({ status: "done", data: { strategy_id: "s-1", data: { strategie: strategyFixture.strategy_result } } });
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = String(init?.method ?? "GET");
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null });
      if (url === "/history") return json(history);
      if (url.startsWith("/history/") && url.endsWith("/load")) return analysisLoad();
      if (url.startsWith("/business-context")) return json({ messages: [{ role: "assistant", content: "Quelle est votre activité ?" }], context_progress: { understood: [], remaining: ["Identité de l’entreprise", "Vision"] }, is_ready: false, updated_context: {} });
      if (url === "/context-chat") {
        const next = chatReplies.shift() ?? {};
        return json(next);
      }
      if (url === "/strategize") return strategizeReply();
      if (url === "/status/st_1") { statusCalls += 1; return statusReply(statusCalls); }
      if (url === "/voice/voices") return json({ voices: [], available: false });
      return json({ error: "inconnu" }, 404);
    }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.localStorage.clear(); });

  async function openStrategistFromAnalysis() {
    render(<LiveAnalysisProvider pollMs={10}><App /></LiveAnalysisProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(await screen.findByRole("button", { name: /L'INTÉGRALE : Le Grand Débat/ }));
    await screen.findByText(/Ce sont des citoyens français en quête de reconnaissance/);
    fireEvent.click(screen.getByRole("button", { name: /Voir les chiffres/ }));
    fireEvent.click(screen.getByRole("button", { name: /Voir les personas/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Passer au Stratège/ }));
  }

  it("propose de générer depuis l’analyse ouverte, sans exemple ni photo fictive", async () => {
    await openStrategistFromAnalysis();
    expect(await screen.findByText("Une analyse est disponible")).toBeInTheDocument();
    expect(screen.getByText("150 commentaires lus")).toBeInTheDocument();
    expect(screen.queryByText("Exemple")).toBeNull();
  });

  it("génère la stratégie réelle : envoi de l’analyse, suivi du job puis résultat", async () => {
    statusReply = (n) => (n < 2 ? json({ status: "running", step: "x", progress: 30 }) : json({ status: "done", data: { strategy_id: "s-1", data: { strategie: strategyFixture.strategy_result } } }));
    await openStrategistFromAnalysis();
    fireEvent.click(await screen.findByRole("button", { name: /Générer la stratégie/ }));
    expect(await screen.findByText("Construction de")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Votre stratégie" }, { timeout: 4000 })).toBeInTheDocument();
    const post = calls.find((c) => c.url === "/strategize");
    expect(post?.body).toEqual({ analysis_id: "cd4d1b59-4d1" });
    expect(screen.getAllByText(/offre d.accompagnement express/).length).toBeGreaterThan(0);
    expect(screen.queryByText("Regard critique · 2ᵉ avis indépendant")).toBeNull(); // pas de critique fournie : pas de section inventée
  });

  it("annonce le manque de crédits avec le vrai coût", async () => {
    strategizeReply = () => json({ error: "credits_insufficient", cost: 50, credits: 12 }, 402);
    await openStrategistFromAnalysis();
    fireEvent.click(await screen.findByRole("button", { name: /Générer la stratégie/ }));
    expect(await screen.findByText("Il vous faut 50 crédits pour une stratégie — il vous en reste 12.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voir les tarifs/ })).toHaveAttribute("href", "/tarifs");
  });

  it("liste les informations de profil que le serveur réclame", async () => {
    strategizeReply = () => json({ success: false, error: "Contexte business insuffisant.", missing_fields: [{ field: "offer", label: "Ce que vous proposez" }, { field: "budget", label: "Votre budget" }] }, 400);
    await openStrategistFromAnalysis();
    fireEvent.click(await screen.findByRole("button", { name: /Générer la stratégie/ }));
    expect(await screen.findByText("Ce que vous proposez")).toBeInTheDocument();
    expect(screen.getByText("Votre budget")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Compléter mon profil business/ })).toBeInTheDocument();
  });

  it("mène l’entretien avec le serveur puis génère avec le contexte recueilli", async () => {
    await openStrategistFromAnalysis();
    fireEvent.click(await screen.findByRole("button", { name: /Ou décrivez-moi votre activité maintenant/ }));
    expect(await screen.findByText("Quelle est votre activité ?")).toBeInTheDocument();
    expect(screen.getAllByText("0 / 2").length).toBeGreaterThan(0);

    chatReplies.push({
      reply: { display_text: "Merci, c’est clair. Quelle est votre vision ?", strategic_observation: "Votre offre est posée.", speech_text: "Merci.", speech_profile: { pace: "standard" } },
      context_progress: { understood: ["Identité de l’entreprise"], remaining: ["Vision"] }, is_ready: false, updated_context: { offer: "ateliers" },
    });
    fireEvent.change(screen.getByLabelText("Votre réponse au Stratège"), { target: { value: "Je propose des ateliers pour décoder les débats." } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer la réponse" }));
    expect((await screen.findAllByText("Merci, c’est clair. Quelle est votre vision ?")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Votre offre est posée.").length).toBeGreaterThan(0);
    // L'analyse ouverte est liée à l'entretien : le serveur la relit pour confronter les réponses à l'audience.
    expect(calls.find((c) => c.url === "/context-chat")?.body).toEqual({ message: "Je propose des ateliers pour décoder les débats.", analysis_id: "cd4d1b59-4d1" });
    expect(calls.some((c) => c.url === "/business-context?analysis_id=cd4d1b59-4d1")).toBe(true);
    await waitFor(() => expect(screen.getAllByText("1 / 2").length).toBeGreaterThan(0));

    chatReplies.push({
      reply: { display_text: "Votre situation est claire." },
      context_progress: { understood: ["Identité de l’entreprise", "Vision"], remaining: [] }, is_ready: true, updated_context: { offer: "ateliers", vision: "autonomie" },
    });
    fireEvent.change(screen.getByLabelText("Votre réponse au Stratège"), { target: { value: "Je veux rendre les citoyens autonomes face aux promesses." } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer la réponse" }));
    fireEvent.click(await screen.findByRole("button", { name: /Générer mon diagnostic stratégique/ }));
    expect(await screen.findByRole("heading", { name: "Votre stratégie" }, { timeout: 4000 })).toBeInTheDocument();
    expect(calls.find((c) => c.url === "/strategize")?.body).toEqual({ analysis_id: "cd4d1b59-4d1", brain_profile: { offer: "ateliers", vision: "autonomie" } });
  });

  it("affiche directement la stratégie déjà enregistrée pour l’analyse", async () => {
    analysisLoad = () => json({ ...analysisFixture, strategie_result: strategyFixture.strategy_result });
    await openStrategistFromAnalysis();
    expect(await screen.findByRole("heading", { name: "Votre stratégie" })).toBeInTheDocument();
    expect(calls.some((c) => c.url === "/strategize")).toBe(false); // rien n'est relancé, aucun crédit débité
  });

  it("signale une génération interrompue et permet de réessayer", async () => {
    statusReply = () => json({ status: "interrupted", error: "Le serveur a redémarré." });
    await openStrategistFromAnalysis();
    fireEvent.click(await screen.findByRole("button", { name: /Générer la stratégie/ }));
    expect(await screen.findByText("Le serveur a redémarré.", {}, { timeout: 4000 })).toBeInTheDocument();
    statusReply = () => json({ status: "done", data: { strategy_id: "s-1", data: { strategie: strategyFixture.strategy_result } } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Réessayer" })); });
    expect(await screen.findByRole("heading", { name: "Votre stratégie" }, { timeout: 4000 })).toBeInTheDocument();
  });
});
