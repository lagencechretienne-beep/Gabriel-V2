import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrategyResult, speakableSummary, splitSteps } from "@/components/strategist/StrategyResult";
import { demoStrategy } from "@/data/strategy-data";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const renderResult = () => render(<StrategyResult strategy={demoStrategy} live={false} onNewInterview={() => {}} />);

describe("Restitution de la stratégie", () => {
  it("copie la stratégie entière puis une section seule", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderResult();
    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Stratégie copié"));
    expect(writeText.mock.calls[0]?.[0]).toContain(demoStrategy.decision);

    fireEvent.click(screen.getByRole("button", { name: "Copier la section Plan d’action" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    const plan = String(writeText.mock.calls[1]?.[0]);
    expect(plan.startsWith("PLAN D’ACTION")).toBe(true);
    expect(plan).toContain(`1. ${demoStrategy.priorities[0]?.action}`);
  });

  it("lit l’essentiel à voix haute et se met en pause", () => {
    const speak = vi.fn();
    const pause = vi.fn();
    Object.assign(window, { speechSynthesis: { speak, pause, resume: vi.fn(), cancel: vi.fn() } });
    vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; onend: (() => void) | null = null; constructor(public text: string) {} });
    renderResult();
    fireEvent.click(screen.getByRole("button", { name: "Écouter" }));
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[0]?.[0].text).toContain("Votre décision prioritaire");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(pause).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Reprendre" })).toBeInTheDocument();
  });

  it("découpe « Cette semaine » en étapes numérotées", () => {
    expect(splitSteps("1. Filmer la vidéo. 2. Ajouter le CTA. 3. Envoyer l’email.")).toEqual(["Filmer la vidéo.", "Ajouter le CTA.", "Envoyer l’email."]);
    expect(splitSteps("Publier une vidéo de 60 secondes.")).toEqual(["Publier une vidéo de 60 secondes."]);
  });

  it("résumé vocal court et sans section vide", () => {
    const text = speakableSummary(demoStrategy);
    expect(text.length).toBeLessThanOrEqual(1800);
    expect(speakableSummary({ ...demoStrategy, decision: "", thisWeek: "", price: "", priorities: [], branding: null })).toBe("");
  });
});
