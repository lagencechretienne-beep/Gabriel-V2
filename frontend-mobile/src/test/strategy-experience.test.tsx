import { act, fireEvent, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StrategyExperience } from "@/components/strategist/StrategyExperience";
import { buildStrategyReport } from "@/data/strategy";

function renderStrategy() {
  return render(<StrategyExperience fromPsychologist={false} onOpenProfile={vi.fn()} onStageChange={vi.fn()} />);
}

function openInterview(utils: ReturnType<typeof renderStrategy>) {
  fireEvent.click(utils.getByRole("button", { name: /Ou décrivez-moi votre activité maintenant/ }));
}

function answer(utils: ReturnType<typeof renderStrategy>, text = "Je propose un atelier concret pour aider les citoyens à décoder les débats.") {
  fireEvent.change(utils.getByLabelText("Votre réponse au Stratège"), { target: { value: text } });
  fireEvent.click(utils.getByRole("button", { name: "Envoyer la réponse" }));
  act(() => { vi.advanceTimersByTime(450); });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Parcours du Stratège", () => {
  it("annonce le coût de 50 crédits et liste le profil manquant", () => {
    const utils = renderStrategy();
    expect(utils.getAllByText(/50 crédits/).length).toBeGreaterThan(0);
    fireEvent.click(utils.getByRole("button", { name: "Générer la stratégie" }));
    expect(utils.getByText("Ce que vous proposez")).toBeInTheDocument();
    expect(utils.getByText("Votre budget disponible")).toBeInTheDocument();
  });

  it("demande clairement de décrire le projet sans imposer de photo", () => {
    const utils = renderStrategy();
    openInterview(utils);
    expect(utils.getByText("Décrivez votre projet", { exact: true })).toBeInTheDocument();
    expect(utils.getByPlaceholderText("Décrivez votre projet…")).toBeEnabled();
    expect(utils.getByText("Facultatif")).toBeInTheDocument();
    expect(utils.getByLabelText("Votre réponse au Stratège")).toBeEnabled();
  });

  it("permet d’ajouter un aperçu de sa photo puis de le retirer", async () => {
    const utils = renderStrategy();
    openInterview(utils);
    const photo = new File(["portrait"], "portrait.png", { type: "image/png" });
    fireEvent.change(utils.getByLabelText("Choisir votre photo personnelle"), { target: { files: [photo] } });
    expect(await utils.findByAltText("Aperçu de votre photo personnelle")).toBeVisible();
    fireEvent.click(utils.getByRole("button", { name: "Retirer" }));
    expect(utils.queryByAltText("Aperçu de votre photo personnelle")).not.toBeInTheDocument();
  });

  it("refuse une réponse vague sans faire avancer la compréhension", () => {
    vi.useFakeTimers();
    const utils = renderStrategy();
    openInterview(utils);
    answer(utils, "Bonjour");
    expect(utils.getAllByText(/Votre réponse est encore trop vague/).length).toBeGreaterThan(0);
    expect(utils.getAllByText("0 / 7").length).toBeGreaterThan(0);
  });

  it("documente les sept dimensions avant de proposer le diagnostic", () => {
    vi.useFakeTimers();
    const utils = renderStrategy();
    openInterview(utils);
    for (let index = 0; index < 7; index += 1) answer(utils);
    expect(utils.getAllByText("7 / 7").length).toBeGreaterThan(0);
    expect(utils.getByRole("button", { name: /Générer mon diagnostic stratégique/ })).toBeInTheDocument();
  });

  it("passe par la génération puis affiche les cinq sections du résultat", () => {
    vi.useFakeTimers();
    const utils = renderStrategy();
    openInterview(utils);
    for (let index = 0; index < 7; index += 1) answer(utils);
    fireEvent.click(utils.getByRole("button", { name: /Générer mon diagnostic stratégique/ }));
    expect(utils.getByText("Construction de")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    expect(utils.getByRole("heading", { name: "Votre stratégie" })).toBeInTheDocument();
    for (const label of ["Synthèse", "Marketing", "Branding", "Plan d’action", "Fiabilité"]) {
      expect(utils.getAllByText(label, { exact: true }).length).toBeGreaterThan(0);
    }
    expect(utils.getByRole("toolbar", { name: "Actions sur la stratégie" })).toBeInTheDocument();
    for (const name of ["Écouter", "Copier", "Télécharger", "Nouvel entretien"]) {
      expect(utils.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(utils.getByRole("button", { name: "Copier la section Synthèse" })).toBeInTheDocument();
    fireEvent.click(utils.getByRole("button", { name: /Passer au Créateur/ }));
    expect(utils.getByText("Le Créateur n’est pas encore construit dans cette démo.")).toBeInTheDocument();
  });

  it("relance la même génération depuis l’écran d’erreur", () => {
    vi.useFakeTimers();
    const utils = renderStrategy();
    openInterview(utils);
    for (let index = 0; index < 7; index += 1) answer(utils);
    fireEvent.click(utils.getByRole("button", { name: /Générer mon diagnostic stratégique/ }));
    fireEvent.click(utils.getByRole("button", { name: "Prévisualiser l’écran d’erreur" }));
    fireEvent.click(utils.getByRole("button", { name: "Réessayer" }));
    act(() => { vi.advanceTimersByTime(3000); });
    expect(utils.getByRole("heading", { name: "Votre stratégie" })).toBeInTheDocument();
  });

  it("permet de continuer par écrit lorsque le micro est indisponible", () => {
    const utils = renderStrategy();
    openInterview(utils);
    fireEvent.click(utils.getByRole("button", { name: "Démarrer la dictée" }));
    expect(utils.getByText("Le Stratège · Micro indisponible")).toBeInTheDocument();
    fireEvent.click(utils.getByRole("button", { name: "Continuer par écrit" }));
    expect(utils.queryByText("Le Stratège · Micro indisponible")).not.toBeInTheDocument();
    expect(utils.getByLabelText("Votre réponse au Stratège")).toBeEnabled();
  });

  it("affiche la transcription pendant l’écoute et la conserve à la fin", () => {
    class RecognitionMock {
      static current: RecognitionMock | null = null;
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() { RecognitionMock.current = this; }
      stop() { this.onend?.(); }
      abort() { this.onend?.(); }
      transcribe(text: string) { this.onresult?.({ results: [{ 0: { transcript: text } }] }); }
    }
    vi.stubGlobal("webkitSpeechRecognition", RecognitionMock);
    const utils = renderStrategy();
    openInterview(utils);
    fireEvent.click(utils.getByRole("button", { name: "Démarrer la dictée" }));
    expect(utils.getByText("Le Stratège · Écoute")).toBeInTheDocument();
    act(() => { RecognitionMock.current?.transcribe("Je travaille seul avec un budget de mille euros"); });
    fireEvent.click(utils.getByRole("button", { name: "Terminer" }));
    expect(utils.getByLabelText("Votre réponse au Stratège")).toHaveValue("Je travaille seul avec un budget de mille euros");
  });

  it("ouvre le mode vocal plein écran, lit la question et revient à l’écrit", async () => {
    const speak = vi.fn((u: { onend: (() => void) | null }) => { u.onend?.(); });
    vi.stubGlobal("speechSynthesis", { cancel: vi.fn(), speak, getVoices: () => [], addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; onend: (() => void) | null = null; onerror = null; constructor(public text: string) {} });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const utils = renderStrategy();
    openInterview(utils);
    fireEvent.click(utils.getByRole("button", { name: "Parler au Stratège" }));
    const dialog = utils.getByRole("dialog", { name: "Entretien vocal avec le Stratège" });
    expect(within(dialog).getByText("Touchez pour commencer")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Commencer l’entretien vocal" }));
    expect(speak).toHaveBeenCalledOnce();
    // Sans enregistrement possible (démonstration, navigateur de test), on propose l’écrit au lieu de rester bloqué.
    expect(await within(dialog).findByText(/continuez par écrit/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Quitter le mode vocal" }));
    expect(utils.queryByRole("dialog", { name: "Entretien vocal avec le Stratège" })).not.toBeInTheDocument();
    expect(utils.getByLabelText("Votre réponse au Stratège")).toBeEnabled();
  });

  it("remplace le bouton vocal par l’envoi dès qu’une réponse est écrite", () => {
    const utils = renderStrategy();
    openInterview(utils);
    expect(utils.queryByRole("button", { name: "Envoyer la réponse" })).not.toBeInTheDocument();
    fireEvent.change(utils.getByLabelText("Votre réponse au Stratège"), { target: { value: "Je vends des formations" } });
    expect(utils.getByRole("button", { name: "Envoyer la réponse" })).toBeEnabled();
    expect(utils.queryByRole("button", { name: "Parler au Stratège" })).not.toBeInTheDocument();
  });

  it("identifie le rapport téléchargé comme un exemple", () => {
    expect(buildStrategyReport()).toContain("Contenu d’exemple");
    expect(buildStrategyReport()).toContain("Prix : 29 €");
  });
});
