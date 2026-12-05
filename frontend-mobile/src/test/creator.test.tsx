import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CreatorExperience } from "@/components/creator/CreatorExperience";
import { StrategyResult } from "@/components/strategist/StrategyResult";
import { demoStrategy } from "@/data/strategy-data";
import { DEMO_STEPS, deliveryText, guessFormat, spokenText, startCreation, stepPhrase, toDelivery } from "@/lib/creator";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("Lecture des résultats du moteur", () => {
  it("met l’accroche en avant puis les parties d’un script", () => {
    const d = toDelivery({ titre_video: "T", sections: [{ section: "Hook", secondes: "0-3", texte: "A" }, { section: "Tension", secondes: "3-15", texte: "B", note_realisateur: "plan serré" }] }, "script");
    expect(d.title).toBe("T");
    expect(d.lead).toEqual({ label: "Hook · 0-3 s", text: "A", note: "" });
    expect(d.blocks[0]).toMatchObject({ text: "B", note: "plan serré" });
  });

  it("lit les posts, les emails, la page de vente et retombe sur le texte brut", () => {
    expect(toDelivery({ posts: [{ accroche: "Ligne 1", corps: "Corps", hashtags: ["#ia"] }] }, "linkedin").lead?.text).toBe("Ligne 1");
    expect(toDelivery({ sequence: [{ numero: 1, objet: "Bonjour", corps: "Texte", cta: "Réservez" }] }, "email").lead).toMatchObject({ label: "Email 1 · Bonjour", text: "Texte\n\nRéservez" });
    expect(toDelivery({ headline: "Titre", probleme: "P" }, "sales_page").blocks[0]).toMatchObject({ label: "Le problème", text: "P" });
    expect(toDelivery({ hook: "H", corps: { probleme: "P" }, cta: "C" }, "tiktok").blocks.map((b) => b.text)).toEqual(["P", "C"]);
    const raw = toDelivery({ inconnu: true }, "post", "Premier paragraphe\n\nSecond");
    expect(raw.lead?.text).toBe("Premier paragraphe");
    expect(raw.blocks).toHaveLength(1);
  });

  it("garde pour le prompteur uniquement les phrases à dire", () => {
    const d = toDelivery({ hook: "H", cta: "C", texte_a_lecran: ["x"] }, "tiktok");
    expect(spokenText(d)).toEqual(["H", "C"]);
    expect(deliveryText(d)).toContain("Texte à l’écran");
  });

  it("devine le format d’une étape du plan", () => {
    expect(guessFormat("Créer une vidéo LinkedIn de 60 secondes")).toEqual({ format: "tiktok", channel: "linkedin" });
    expect(guessFormat("Envoyer un email personnalisé aux 50 téléchargeurs")).toMatchObject({ format: "email" });
    expect(guessFormat("Rédiger la page de vente")).toMatchObject({ format: "sales_page" });
    expect(guessFormat("Publier sur LinkedIn")).toMatchObject({ format: "linkedin" });
    expect(guessFormat("Créer un vidéo LinkedIn/YouTube de 60 secondes")).toMatchObject({ format: "tiktok", channel: "linkedin" });
    expect(guessFormat("Tourner une vidéo YouTube de 10 minutes")).toMatchObject({ format: "youtube" });
  });

  it("dit les étapes du moteur à la première personne", () => {
    expect(stepPhrase("Gabriel critique son propre texte…")).toBe("Je relis mon texte d’un œil critique");
    expect(stepPhrase("Gabriel fait autre chose…")).toBe("fait autre chose");
  });
});

describe("Envoi au moteur", () => {
  it("transmet la stratégie seulement quand l’analyse n’a pas d’espace de travail", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal("fetch", vi.fn(async (_u: RequestInfo | URL, init?: RequestInit) => { bodies.push(JSON.parse(String(init?.body))); return new Response(JSON.stringify({ job_id: "cr_1" }), { status: 200 }); }));
    const base = { format: "email" as const, channel: "email", tone: "emotional", request: "Un email", analysisId: "a1", strategy: { executive_decision: {} } };
    await startCreation(base);
    await startCreation({ ...base, folderId: "f1" });
    expect(bodies[0]).toMatchObject({ analysis_id: "a1", strategy: { executive_decision: {} } });
    expect(bodies[1]).toMatchObject({ folder_id: "f1" });
    expect(bodies[1]).not.toHaveProperty("strategy");
    vi.unstubAllGlobals();
  });
});

describe("Le Créateur branché au serveur", () => {
  const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } });
  afterEach(() => vi.unstubAllGlobals());

  it("envoie le réseau nommé dans l’étape du plan, et retient le travail lancé", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal("fetch", vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url).includes("/generate")) { bodies.push(JSON.parse(String(init?.body))); return json({ job_id: "cr_9" }); }
      return json({ status: "done", data: { content: { hook: "H", cta: "C" }, content_type: "tiktok" } });
    }));
    const onJob = vi.fn();
    render(<CreatorExperience live analysisId="a1" suggestion="Créer une vidéo LinkedIn/YouTube de 60 secondes" strategy={{ x: 1 }} onJob={onJob} />);
    expect(screen.getByText("Je connais votre audience et votre stratégie.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Recommandé par votre stratégie/ }));
    await screen.findByText("H");
    expect(bodies[0]).toMatchObject({ content_type: "tiktok", channel: "linkedin", analysis_id: "a1", strategy: { x: 1 } });
    expect(onJob).toHaveBeenCalledWith("cr_9");
  });

  it("rouvre le dernier contenu sans relancer d’écriture", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: RequestInfo | URL) => {
      urls.push(String(url));
      return json({ status: "done", data: { content: { sequence: [{ numero: 1, objet: "Bonjour Léa", corps: "Le corps de l’email" }] }, content_type: "email" } });
    }));
    render(<CreatorExperience live analysisId="a1" lastJob="cr_old" openLast />);
    expect(await screen.findByText("Le corps de l’email")).toBeInTheDocument();
    expect(urls).toEqual(["/status/cr_old"]);
    expect(screen.getByRole("article", { name: "Emails" })).toBeInTheDocument();
  });

  it("propose de revoir le dernier contenu et ne prétend rien sans analyse", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "done", data: { content: { hook: "Déjà écrit" } } })));
    const { unmount } = render(<CreatorExperience live analysisId="a1" lastJob="cr_old" />);
    fireEvent.click(screen.getByRole("button", { name: "Revoir mon dernier contenu" }));
    await waitFor(() => expect(screen.getByText("Déjà écrit")).toBeInTheDocument());
    unmount();
    render(<CreatorExperience live />);
    expect(screen.getByText(/Dites-moi ce qu’il faut écrire/)).toBeInTheDocument();
    expect(screen.queryByText(/Je connais/)).not.toBeInTheDocument();
  });
});

describe("Le Créateur (démonstration)", () => {
  it("réfléchit une étape à la fois puis livre le script, avec le prompteur", () => {
    vi.useFakeTimers();
    render(<CreatorExperience live={false} suggestion="Une vidéo LinkedIn de 60 secondes" personas={["Léa", "Thomas"]} />);
    expect(screen.getByRole("heading", { name: "Qu’est-ce qu’on écrit ?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Recommandé par votre stratégie/ }));
    act(() => { vi.advanceTimersByTime(1200); });
    expect(screen.getByLabelText("Gabriel réfléchit")).toHaveTextContent(DEMO_STEPS[1]!);
    act(() => { vi.advanceTimersByTime(DEMO_STEPS.length * 1100); });
    expect(screen.getByText(/Vous avez lu le guide/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pour Léa/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Réflexion · 7/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le prompteur" }));
    expect(screen.getByRole("dialog", { name: "Prompteur" })).toHaveTextContent("Le lien est en commentaire");
    fireEvent.click(screen.getByRole("button", { name: "Fermer le prompteur" }));
    expect(screen.queryByRole("dialog", { name: "Prompteur" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Pour Léa/ }));
    fireEvent.click(screen.getByRole("button", { name: "Thomas" }));
    expect(screen.getByLabelText("Gabriel réfléchit")).toBeInTheDocument();
  });
});

describe("Du plan du Stratège au Créateur", () => {
  it("chaque étape de la semaine propose « Écrire ça »", () => {
    const onWrite = vi.fn();
    render(<StrategyResult strategy={{ ...demoStrategy, thisWeek: "1. Filmer la vidéo LinkedIn. 2. Envoyer l’email." }} live={false} onNewInterview={() => {}} onWrite={onWrite} />);
    fireEvent.click(screen.getByRole("button", { name: /Écrire ça : Envoyer l’email/ }));
    expect(onWrite).toHaveBeenCalledWith("Envoyer l’email.");
  });
});
