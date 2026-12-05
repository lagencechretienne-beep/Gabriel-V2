import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "@/App";
import { LiveAnalysisProvider } from "@/data/analysis-context";
import analysisFixture from "./fixtures/analysis-reelle.json";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("Le Créateur dans l’application mobile", () => {
  let calls: Array<{ url: string; body: unknown }> = [];
  let assign: ReturnType<typeof vi.fn>;
  const history = [{ analysis_id: "cd4d1b59-4d1", title: "L'INTÉGRALE : Le Grand Débat", source: "YouTube", nb_commentaires: 150, created_at: "2026-11-18T14:43:53+00:00", has_strategy: true }];

  beforeEach(() => {
    calls = []; window.localStorage.clear();
    assign = vi.fn();
    Object.defineProperty(window, "location", { configurable: true, value: { ...window.location, assign, origin: "http://localhost", pathname: "/" } });
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
      if (url === "/history") return json(history);
      if (url.startsWith("/history/") && url.endsWith("/load")) return json({ ...analysisFixture, strategie_result: null });
      if (url === "/api/v2/bootstrap") return json({ workspaces: [{ folder_id: "dossier-9", analysis_id: "cd4d1b59-4d1", strategy_id: "s-1" }] });
      if (url === "/credits") return json({ credits: 10 });
      return json({ error: "inconnu" }, 404);
    }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("ouvre le Créateur dans l’application, écrit avec l’espace de travail et livre le texte final", async () => {
    let polls = 0;
    const base = (globalThis.fetch as unknown as (i: RequestInfo | URL, n?: RequestInit) => Promise<Response>);
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/v2/agents/createur/generate") { calls.push({ url, body: JSON.parse(String(init?.body)) }); return json({ job_id: "cr_1", status: "running" }); }
      if (url === "/status/cr_1") {
        polls += 1;
        if (polls === 1) return json({ status: "running", step: "Gabriel rassemble tout votre contexte…" });
        if (polls === 2) return json({ status: "running", step: "Gabriel critique son propre texte…", partial: { draft: { content: { hooks: [{ texte: "Premier jet de l’accroche" }] }, full_text: "" } } });
        return json({ status: "done", data: { content: { hooks: [{ texte: "L’accroche finale", emotion_visee: "espoir" }, { texte: "Une deuxième accroche" }] }, full_text: "", writing_brief: { target_persona: "" } } });
      }
      return base(input, init);
    }));
    render(<LiveAnalysisProvider pollMs={10}><App /></LiveAnalysisProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(await screen.findByRole("button", { name: /L'INTÉGRALE/ }));
    await screen.findByText(/Ce sont des citoyens français/);
    fireEvent.click(screen.getAllByRole("button", { name: "Choisir un agent" })[0]!);
    fireEvent.click(screen.getAllByRole("button", { name: "Créateur" })[0]!);
    expect(await screen.findByRole("heading", { name: "Qu’est-ce qu’on écrit ?" })).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^Accroches/ }));
    expect(await screen.findByText("Je relis votre audience et votre stratégie", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(await screen.findByText("Premier jet de l’accroche", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(await screen.findByText("L’accroche finale", {}, { timeout: 6000 })).toBeInTheDocument();
    expect(screen.getByText("Une deuxième accroche")).toBeInTheDocument();

    const body = calls.find((c) => c.url === "/api/v2/agents/createur/generate")?.body as Record<string, unknown>;
    expect(body).toMatchObject({ content_type: "hooks", analysis_id: "cd4d1b59-4d1", folder_id: "dossier-9" });
  }, 15000);

  it("le menu ne renvoie plus vers l’ancienne version", async () => {
    render(<LiveAnalysisProvider pollMs={10}><App /></LiveAnalysisProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    await screen.findByRole("button", { name: /L'INTÉGRALE/ });
    for (const name of ["Cross Analyses", "Conversation", "Bibliothèque", "Stratégies enregistrées"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByText(/version ordinateur/)).not.toBeInTheDocument();
  });

  it("crée un espace de travail au lancement d’une analyse et le transmet au serveur", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
      if (url === "/history") return json([]);
      if (url === "/credits") return json({ credits: 10 });
      if (url === "/api/v2/workspaces") return json({ success: true, workspace: { folder_id: "nouveau-1" } }, 201);
      if (url === "/analyze") return json({ job_id: "j1", analysis_id: "a1" });
      return json({ status: "running", partial: {} });
    }));
    render(<LiveAnalysisProvider pollMs={10}><App /></LiveAnalysisProvider>);
    const input = screen.getByPlaceholderText(/Collez un lien/i);
    fireEvent.change(input, { target: { value: "https://www.youtube.com/watch?v=omQ6RQwV_vo" } });
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(calls.some((c) => c.url === "/analyze")).toBe(true));
    expect(calls.find((c) => c.url === "/analyze")?.body).toEqual({ source: "youtube", content: "https://www.youtube.com/watch?v=omQ6RQwV_vo", folder_id: "nouveau-1" });
  });
});
