import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoiceMode, type IncomingSpeech } from "@/components/strategist/VoiceMode";

class FakeRecorder {
  static isTypeSupported = (t: string) => t === "audio/mp4";
  state = "inactive";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() { this.state = "recording"; }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob([new Uint8Array(4000)], { type: "audio/mp4" }) });
    void this.onstop?.();
  }
}

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Mode vocal du Stratège", () => {
  it("écoute, transcrit, envoie, lit la réponse puis réécoute", async () => {
    const track = { stop: vi.fn() };
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [track] })) } });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const speak = vi.fn(async () => {});
    const transcribe = vi.fn(async (blob: Blob) => (blob.type === "audio/mp4" ? "Je vends des formations aux indépendants" : ""));
    const onSend = vi.fn();
    const props = {
      question: "Que proposez-vous ?", thinking: false, ready: false, count: 0, total: 7,
      onSend, onClose: vi.fn(), onGenerate: vi.fn(), speak, transcribe, stopSpeaking: vi.fn(),
    };
    const { rerender } = render(<VoiceMode {...props} incoming={null} />);

    fireEvent.click(screen.getByRole("button", { name: "Commencer l’entretien vocal" }));
    await waitFor(() => expect(speak).toHaveBeenCalledWith("Que proposez-vous ?", expect.anything(), undefined, expect.any(Function)));
    expect(await screen.findByText(/^Je vous écoute/)).toBeInTheDocument();

    // Fin de réponse (ici par un appui ; en vrai, par 1,3 s de silence).
    fireEvent.click(screen.getByRole("button", { name: "J’ai fini de parler" }));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith("Je vends des formations aux indépendants"));
    expect(transcribe).toHaveBeenCalledOnce();
    expect(screen.getByText("Le Stratège réfléchit")).toBeInTheDocument();

    const reply: IncomingSpeech = { id: 1, text: "Compris.\nÀ quel prix ?", display: "Compris. À quel prix vendez-vous ?", pace: "measured" };
    rerender(<VoiceMode {...props} thinking incoming={null} />);
    rerender(<VoiceMode {...props} incoming={reply} />);
    await waitFor(() => expect(speak).toHaveBeenLastCalledWith("Compris.\nÀ quel prix ?", expect.anything(), "measured", expect.any(Function)));
    expect(screen.getByText("Compris. À quel prix vendez-vous ?")).toBeInTheDocument();
    expect(await screen.findByText(/^Je vous écoute/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Couper le micro" }));
    expect(screen.getByText("Micro coupé")).toBeInTheDocument();
    expect(track.stop).toHaveBeenCalled();
  });

  function setup() {
    const track = { stop: vi.fn() };
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [track] }));
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const base = { question: "Q ?", thinking: false, ready: false, count: 0, total: 7, onSend: vi.fn(), onClose: vi.fn(), onGenerate: vi.fn(), transcribe: vi.fn(async () => "réponse"), stopSpeaking: vi.fn() };
    return { track, getUserMedia, base };
  }

  it("n’ouvre plus le micro une fois l’entretien terminé", async () => {
    const { getUserMedia, base } = setup();
    const speak = vi.fn(async () => {});
    const { rerender } = render(<VoiceMode {...base} speak={speak} incoming={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Commencer l’entretien vocal" }));
    await screen.findByText(/^Je vous écoute/);
    fireEvent.click(screen.getByRole("button", { name: "J’ai fini de parler" }));
    await waitFor(() => expect(base.onSend).toHaveBeenCalled());
    getUserMedia.mockClear();
    rerender(<VoiceMode {...base} ready speak={speak} incoming={{ id: 9, text: "Synthèse.", display: "Voici ma lecture." }} />);
    expect(await screen.findByText("Entretien terminé")).toBeInTheDocument();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Générer ma stratégie/ })).toBeInTheDocument();
  });

  it("ne joue pas une réponse encore en chargement si on l’interrompt", async () => {
    const { base } = setup();
    let release: () => void = () => {};
    let cancelled: (() => boolean) | null = null;
    const speak = vi.fn((_t: string, _a: HTMLAudioElement, _p: string | undefined, isCancelled: () => boolean) => {
      cancelled = isCancelled;
      return new Promise<void>((resolve) => { release = resolve; });
    });
    render(<VoiceMode {...base} speak={speak} incoming={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Commencer l’entretien vocal" }));
    fireEvent.click(await screen.findByRole("button", { name: "Interrompre le Stratège" }));
    expect(cancelled!()).toBe(true);
    await act(async () => { release(); });
    expect(await screen.findByText(/^Je vous écoute/)).toBeInTheDocument();
  });

  it("un nouveau rendu du parent ne coupe ni le micro ni la voix", async () => {
    const { track, base } = setup();
    const speak = vi.fn(async () => {});
    const { rerender } = render(<VoiceMode {...base} speak={speak} incoming={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Commencer l’entretien vocal" }));
    await screen.findByText(/^Je vous écoute/);
    rerender(<VoiceMode {...base} stopSpeaking={vi.fn()} speak={vi.fn(async () => {})} incoming={null} count={1} />);
    expect(track.stop).not.toHaveBeenCalled();
    expect(screen.getByText(/^Je vous écoute/)).toBeInTheDocument();
  });

  it("explique le refus du micro au lieu de rester bloqué", async () => {
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn(async () => { throw new Error("NotAllowedError"); }) } });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    render(<VoiceMode question="Q ?" incoming={null} thinking={false} ready={false} count={0} total={7} onSend={vi.fn()} onClose={vi.fn()} onGenerate={vi.fn()} speak={async () => {}} transcribe={async () => ""} stopSpeaking={vi.fn()} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Commencer l’entretien vocal" })); });
    expect(await screen.findByText(/accès au micro a été refusé/)).toBeInTheDocument();
  });
});
