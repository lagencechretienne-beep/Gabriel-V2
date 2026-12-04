import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "@/App";
import { LiveAnalysisProvider } from "@/data/analysis-context";
import fixture from "./fixtures/analysis-reelle.json";

const URL_OK = "https://www.youtube.com/watch?v=omQ6RQwV_vo";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function renderApp() {
  return render(<LiveAnalysisProvider pollMs={15}><App /></LiveAnalysisProvider>);
}

function submitLink(link = URL_OK) {
  const input = screen.getByPlaceholderText(/Collez un ou plusieurs liens/);
  fireEvent.change(input, { target: { value: link } });
  fireEvent.submit(input.closest("form")!);
}

describe("Lancer une vraie analyse", () => {
  let posts: Array<{ url: string; body: unknown }> = [];
  let statusCalls = 0;

  function stubServer(opts: { analyze?: () => Response; status?: (call: number) => Response } = {}) {
    posts = [];
    statusCalls = 0;
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/history") return json([]);
      if (url === "/analyze") {
        posts.push({ url, body: JSON.parse(String(init?.body ?? "{}")) });
        return opts.analyze ? opts.analyze() : json({ job_id: "job1", analysis_id: "cd4d1b59-4d1" });
      }
      if (url === "/status/job1") {
        statusCalls += 1;
        return opts.status ? opts.status(statusCalls) : json({ status: "done", data: { ...fixture.full_result, analysis_id: "cd4d1b59-4d1" } });
      }
      return json({ error: "inconnu" }, 404);
    }));
  }

  beforeEach(() => { window.localStorage.clear(); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.localStorage.clear(); });

  it("envoie le lien au serveur, affiche les étapes, puis le résultat réel", async () => {
    stubServer({
      status: (call) => (call < 3
        ? json({ status: "running", step: "scoring", progress: 20, partial: {} })
        : json({ status: "done", data: { ...fixture.full_result, analysis_id: "cd4d1b59-4d1" } })),
    });
    renderApp();
    submitLink();

    expect(await screen.findByText("Collecte des commentaires")).toBeInTheDocument();
    expect(await screen.findByText("Mesure des émotions et de la tonalité…")).toBeInTheDocument();
    expect(screen.queryByText("scoring")).toBeNull(); // jamais de code technique à l'écran
    expect(screen.getByText("votre audience…")).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual({ source: "youtube", content: URL_OK });

    expect(await screen.findByText(/Ce sont des citoyens français en quête de reconnaissance/)).toBeInTheDocument();
    expect(statusCalls).toBeGreaterThanOrEqual(3);
    expect(window.localStorage.getItem("gabriel_mobile_pending_analysis")).toBeNull();
  });

  it("affiche les résultats partiels pendant que l’analyse continue", async () => {
    const partialDashboard = {
      analysis_id: "cd4d1b59-4d1",
      video_context: "Une vidéo",
      meta: fixture.full_result.meta,
      dashboard: fixture.full_result.dashboard,
      top_comments: fixture.full_result.top_comments,
    };
    stubServer({ status: () => json({ status: "running", step: "Interprétation", partial: { dashboard: partialDashboard } }) });
    renderApp();
    submitLink();
    expect(await screen.findByText(/L’analyse se complète/)).toBeInTheDocument();
    expect(screen.getByText("Une vidéo")).toBeInTheDocument();
  });

  it("explique le manque de crédits et oriente vers les tarifs", async () => {
    stubServer({ analyze: () => json({ error: "credits_insufficient", cost: 90, credits: 12 }, 402) });
    renderApp();
    submitLink();
    expect(await screen.findByText("Il vous faut 90 crédits pour une analyse — il vous en reste 12.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir les tarifs" })).toHaveAttribute("href", "/tarifs");
  });

  it("signale la limite de l’offre", async () => {
    stubServer({ analyze: () => json({ error: "limit_reached", upgrade_required: true }, 403) });
    renderApp();
    submitLink();
    expect(await screen.findByText("Vous avez atteint la limite d’analyses de votre offre.")).toBeInTheDocument();
  });

  it("affiche l’erreur du serveur et permet de réessayer", async () => {
    stubServer({ analyze: () => json({ error: "Aucun commentaire trouvé." }, 400) });
    renderApp();
    submitLink();
    expect(await screen.findByText("Aucun commentaire trouvé.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    await waitFor(() => expect(posts).toHaveLength(2));
  });

  it("signale une analyse interrompue côté serveur", async () => {
    stubServer({ status: () => json({ status: "interrupted", error: "Le serveur a redémarré pendant l’analyse." }) });
    renderApp();
    submitLink();
    expect(await screen.findByText("Le serveur a redémarré pendant l’analyse.")).toBeInTheDocument();
  });

  it("revient à l’accueil depuis l’écran d’erreur", async () => {
    stubServer({ analyze: () => json({ error: "Aucun commentaire trouvé." }, 400) });
    renderApp();
    submitLink();
    await screen.findByText("Aucun commentaire trouvé.");
    fireEvent.click(screen.getByRole("button", { name: "Revenir à l’accueil" }));
    expect(await screen.findByPlaceholderText(/Collez un ou plusieurs liens/)).toBeInTheDocument();
  });

  it("refuse plusieurs liens à la fois sans rien lancer", async () => {
    stubServer();
    renderApp();
    submitLink(`${URL_OK} https://www.youtube.com/watch?v=dQw4w9WgXcQ`);
    expect(await screen.findByText(/Une analyse à la fois/)).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  it("reprend une analyse en cours après un rechargement de la page", async () => {
    stubServer();
    window.localStorage.setItem("gabriel_mobile_pending_analysis", JSON.stringify({ id: "job1", url: URL_OK, t0: Date.now() }));
    renderApp();
    expect(await screen.findByText(/Ce sont des citoyens français en quête de reconnaissance/)).toBeInTheDocument();
    expect(posts).toHaveLength(0); // aucun nouveau lancement, donc aucun nouveau crédit débité
  });
});
