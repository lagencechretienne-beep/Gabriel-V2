import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "@/App";
import { LiveAnalysisProvider } from "@/data/analysis-context";
import fixture from "./fixtures/analysis-reelle.json";

const history = [
  { analysis_id: "cd4d1b59-4d1", title: "L'INTÉGRALE : Le Grand Débat", source: "YouTube", nb_commentaires: 150, created_at: "2026-11-18T14:43:53+00:00", has_strategy: false },
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("Produit connecté : historique et ouverture d’une analyse réelle", () => {
  let calls: string[] = [];

  beforeEach(() => {
    calls = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url === "/history") return json(history);
      if (url.startsWith("/history/") && url.endsWith("/load")) return json(fixture);
      return json({ error: "inconnu" }, 404);
    }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("n’affiche aucun exemple : la page d’accueil attend une vraie analyse", async () => {
    render(<LiveAnalysisProvider><App /></LiveAnalysisProvider>);
    await waitFor(() => expect(calls).toContain("/history"));
    expect(screen.queryByText(/Le Grand Débat avec G\. Attal/)).toBeNull();
    expect(screen.queryByText(/Mélenchon/)).toBeNull();
  });

  it("liste l’historique réel, puis ouvre l’analyse choisie avec ses vraies données", async () => {
    render(<LiveAnalysisProvider><App /></LiveAnalysisProvider>);
    await waitFor(() => expect(calls).toContain("/history"));

    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    const entry = await screen.findByRole("button", { name: /L'INTÉGRALE : Le Grand Débat/ });
    fireEvent.click(entry);

    await waitFor(() => expect(calls.some((u) => u.includes("/history/cd4d1b59-4d1/load"))).toBe(true));
    expect(await screen.findByText(/Ce sont des citoyens français en quête de reconnaissance/)).toBeInTheDocument();
    expect(screen.getByAltText("Miniature de la vidéo analysée")).toHaveAttribute("src", "https://i.ytimg.com/vi/omQ6RQwV_vo/hqdefault.jpg");
  });

  it("affiche une erreur claire si l’analyse ne s’ouvre pas", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/history") return json(history);
      return json({ error: "Analyse introuvable" }, 404);
    }));
    render(<LiveAnalysisProvider><App /></LiveAnalysisProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(await screen.findByRole("button", { name: /L'INTÉGRALE : Le Grand Débat/ }));
    expect(await screen.findByText("L’analyse n’a pas pu s’ouvrir")).toBeInTheDocument();
    expect(screen.getByText("Analyse introuvable")).toBeInTheDocument();
  });
});
