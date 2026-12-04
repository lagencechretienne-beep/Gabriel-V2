import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "@/App";
import { LiveAnalysisProvider } from "@/data/analysis-context";
import { desktopUrl } from "@/lib/desktop-bridge";
import analysisFixture from "./fixtures/analysis-reelle.json";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("Adresses de la passerelle", () => {
  it("construit l’adresse de la version actuelle sans renvoyer vers la mobile", () => {
    expect(desktopUrl({ agent: "createur", folderId: "f1" })).toBe("/orchestrateur?agent=createur&folder_id=f1&vue=ordinateur");
    expect(desktopUrl({ section: "cross" })).toBe("/orchestrateur?section=cross&vue=ordinateur");
  });
});

describe("Créateur et autres écrans : passerelle", () => {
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

  it("ouvre le Créateur sur l’espace de travail de l’analyse ouverte", async () => {
    render(<LiveAnalysisProvider pollMs={10}><App /></LiveAnalysisProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(await screen.findByRole("button", { name: /L'INTÉGRALE/ }));
    await screen.findByText(/Ce sont des citoyens français/);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(await screen.findByRole("button", { name: "Le Créateur" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/orchestrateur?agent=createur&folder_id=dossier-9&vue=ordinateur"));
  });

  it("ouvre Cross Analyses sans espace de travail", async () => {
    render(<LiveAnalysisProvider pollMs={10}><App /></LiveAnalysisProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cross Analyses" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/orchestrateur?section=cross&vue=ordinateur"));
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
    const input = screen.getByPlaceholderText(/Collez un ou plusieurs liens/);
    fireEvent.change(input, { target: { value: "https://www.youtube.com/watch?v=omQ6RQwV_vo" } });
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(calls.some((c) => c.url === "/analyze")).toBe(true));
    expect(calls.find((c) => c.url === "/analyze")?.body).toEqual({ source: "youtube", content: "https://www.youtube.com/watch?v=omQ6RQwV_vo", folder_id: "nouveau-1" });
  });
});
