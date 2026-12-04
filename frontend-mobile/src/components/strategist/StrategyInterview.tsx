import { useEffect, useRef, useState } from "react";
import { ArrowUp, AudioLines, Check, ChevronDown, CircleAlert, Lightbulb, Mic, Pause, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { agents } from "@/data/demo";
import { STRATEGY_COST } from "@/data/strategy";
import { useAnalysisStore } from "@/data/analysis-context";
import { fetchVoices, requestSpeech, type Voice } from "@/lib/api";
import { useDemoInterview, useLiveInterview, type ChatMessage } from "./interview-engines";
import { BenefitNote, ExampleBadge, UnderstandingLists, VoiceWave } from "./StrategyPrimitives";
import { PersonalPhotoField } from "./PersonalPhotoField";
import { cn } from "@/lib/utils";

type VoiceState = "idle" | "listening" | "unavailable";
type AudioState = "idle" | "playing" | "paused";
type RecognitionResult = { readonly 0: { transcript: string } };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type RecognitionError = { error: string };
type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => RecognitionLike;

function recognitionConstructor() {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}


export function StrategyInterview({ fromPsychologist, onGenerate }: { fromPsychologist: boolean; onGenerate: (context: Record<string, unknown> | null) => void }) {
  const store = useAnalysisStore();
  const live = store.mode === "live";
  const [draft, setDraft] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState("La dictée n’est pas prise en charge par ce navigateur.");
  const [supportsRecognition, setSupportsRecognition] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [voiceMode, setVoiceMode] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [audioState, setAudioState] = useState<AudioState>("idle");
  const [lastSpoken, setLastSpoken] = useState("");
  const recognition = useRef<RecognitionLike | null>(null);
  const timer = useRef<number | null>(null);
  const strategist = agents.find((agent) => agent.id === "stratege")!;
  const [serverVoices, setServerVoices] = useState<Voice[]>([]);
  const [voiceId, setVoiceId] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceModeRef = useRef(false);
  voiceModeRef.current = voiceMode;
  const speakRef = useRef<(text: string, pace?: string) => void>(() => {});
  const onAssistant = (text: string, pace?: string) => { if (voiceModeRef.current) window.setTimeout(() => speakRef.current(text, pace), 0); };
  const demoEngine = useDemoInterview(!live, onAssistant);
  const liveEngine = useLiveInterview(live, onAssistant);
  const engine = live ? liveEngine : demoEngine;
  const { messages, understood, remaining, count, total, ready, thinking } = engine;

  useEffect(() => {
    setSupportsRecognition(Boolean(recognitionConstructor()));
    if (!("speechSynthesis" in window)) return;
    const synthesis = window.speechSynthesis;
    const loadVoices = () => setVoices(synthesis.getVoices());
    loadVoices();
    synthesis.addEventListener("voiceschanged", loadVoices);
    return () => synthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  useEffect(() => {
    if (voiceState !== "listening") return;
    timer.current = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [voiceState]);

  useEffect(() => {
    if (live && voiceMode && serverVoices.length === 0) void fetchVoices().then(setServerVoices);
  }, [live, voiceMode, serverVoices.length]);

  useEffect(() => () => {
    audioRef.current?.pause();
    recognition.current?.abort();
    if ("speechSynthesis" in window) window.speechSynthesis?.cancel();
  }, []);

  const speakServer = async (text: string, pace?: string) => {
    audioRef.current?.pause();
    setLastSpoken(text);
    setAudioState("playing");
    const blob = await requestSpeech(text, voiceId || undefined, pace);
    if (!blob) { setAudioState("idle"); return; } // voix indisponible : le mode vocal reste silencieux
    const audio = new Audio(URL.createObjectURL(blob));
    audioRef.current = audio;
    audio.onended = () => setAudioState("idle");
    audio.onerror = () => setAudioState("idle");
    try { await audio.play(); } catch { setAudioState("idle"); }
  };

  const speak = (text: string, pace?: string) => {
    if (live) { void speakServer(text, pace); return; }
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR";
    utterance.rate = /risque|attention|mais|contraint|fragile/i.test(text) ? 0.88 : 0.98;
    const selected = voices.find((voice) => voice.voiceURI === voiceURI);
    if (selected) utterance.voice = selected;
    utterance.onend = () => setAudioState("idle");
    utterance.onerror = () => setAudioState("idle");
    setLastSpoken(text);
    setAudioState("playing");
    window.speechSynthesis.speak(utterance);
  };

  speakRef.current = speak;

  const sendMessage = () => {
    const text = draft.trim();
    if (!text || thinking || ready) return;
    setDraft("");
    engine.send(text);
  };

  const startListening = () => {
    const Constructor = recognitionConstructor();
    if (!Constructor) {
      setVoiceError("La dictée n’est pas prise en charge par ce navigateur. Vous pouvez continuer par écrit.");
      setVoiceState("unavailable");
      return;
    }
    try {
      const instance = new Constructor();
      recognition.current = instance;
      instance.lang = "fr-FR";
      instance.continuous = true;
      instance.interimResults = true;
      instance.onresult = (event) => {
        const transcript = Array.from(event.results).map((result) => result[0].transcript).join(" ");
        setDraft(transcript.trim());
      };
      instance.onerror = (event) => {
        setVoiceError(event.error === "not-allowed" ? "L’accès au micro a été refusé. Autorisez-le dans votre navigateur ou continuez par écrit." : "Le micro ne répond pas. Vérifiez votre appareil ou continuez par écrit.");
        setVoiceState("unavailable");
      };
      instance.onend = () => setVoiceState((current) => current === "listening" ? "idle" : current);
      setElapsed(0);
      setDraft("");
      setVoiceState("listening");
      instance.start();
    } catch {
      setVoiceError("Le micro n’a pas pu démarrer. Vous pouvez réessayer ou continuer par écrit.");
      setVoiceState("unavailable");
    }
  };

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (live && audio) {
      if (audioState === "playing") { audio.pause(); setAudioState("paused"); }
      else if (audioState === "paused") { void audio.play(); setAudioState("playing"); }
      return;
    }
    if (!("speechSynthesis" in window)) return;
    if (audioState === "playing") {
      window.speechSynthesis.pause();
      setAudioState("paused");
    } else if (audioState === "paused") {
      window.speechSynthesis.resume();
      setAudioState("playing");
    }
  };

  const conversation = (
    <div className="space-y-4" aria-live="polite">
      {messages.map((message) => (
        <article key={message.id} className={cn("flex items-start gap-2.5", message.role === "user" && "justify-end")}>
          {message.role === "assistant" && <img src={strategist.image} alt="" className="mt-1 h-8 w-8 shrink-0 rounded-full object-cover" />}
          <div className={cn("max-w-[88%]", message.role === "user" && "text-right")}>
            <div className={cn(
              "rounded-[20px] px-4 py-3 text-left text-[15px] leading-relaxed",
              message.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-tl-md bg-card shadow-[var(--shadow-soft)]",
            )}>{message.text}</div>
            {message.observation && <p className="mt-2 flex items-start gap-2 px-1 text-left text-xs leading-relaxed text-muted-foreground"><Lightbulb size={14} className="mt-0.5 shrink-0 text-leaf" /><span><strong className="font-medium text-foreground">Observation · </strong>{message.observation}</span></p>}
          </div>
        </article>
      ))}
      {thinking && <div className="flex items-center gap-2.5"><img src={strategist.image} alt="" className="h-8 w-8 rounded-full object-cover" /><div className="flex items-center gap-2 rounded-[20px] rounded-tl-md bg-card px-4 py-3 text-sm text-muted-foreground shadow-[var(--shadow-soft)]">Le Stratège structure votre réponse<span className="flex gap-1">{[0, 1, 2].map((dot) => <span key={dot} className="h-1.5 w-1.5 animate-pulse rounded-full bg-leaf" style={{ animationDelay: `${dot * 130}ms` }} />)}</span></div></div>}
    </div>
  );

  const contextPanel = (
    <div className="rounded-[22px] bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="mb-5 flex items-center justify-between"><h2 className="font-medium">Clarté du contexte stratégique</h2><span className="text-xs text-muted-foreground">{count} / {total}</span></div>
      <div className="mb-5 h-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-leaf transition-[width]" style={{ width: `${(count / Math.max(total, 1)) * 100}%` }} /></div>
      <UnderstandingLists understood={understood} remaining={remaining} />
      <div className="mt-6 border-t border-border pt-5"><h3 className="mb-3 text-xs font-medium">Historique</h3>{messages.length <= 1 ? <p className="text-sm text-muted-foreground">Aucune réponse pour le moment.</p> : <ul className="max-h-56 space-y-3 overflow-y-auto">{messages.slice(1).map((message) => <li key={message.id} className="text-xs leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">{message.role === "user" ? "Vous · " : "Stratège · "}</span>{message.text}</li>)}</ul>}</div>
    </div>
  );

  return (
    <div>
      {!live && <div className="flex items-center justify-between gap-3 pt-5"><ExampleBadge /><span className="text-xs text-muted-foreground">Parcours de démonstration</span></div>}
      {fromPsychologist && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Check size={14} className="shrink-0 text-leaf" />Analyse du Psychologue liée à cet entretien.</p>}
      {!live && <PersonalPhotoField />}
      <div className="min-[641px]:grid min-[641px]:grid-cols-[minmax(0,1fr)_330px] min-[641px]:items-start min-[641px]:gap-7">
        <div className="pb-56 min-[641px]:pb-0">
          <details className="group mt-5 rounded-[20px] bg-card p-4 shadow-[var(--shadow-soft)] min-[641px]:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3"><span className="font-medium">Ce que j’ai compris</span><span className="flex items-center gap-2 text-xs text-muted-foreground">{count} / {total}<ChevronDown size={15} className="transition-transform group-open:rotate-180" /></span></summary>
            <div className="pt-4"><UnderstandingLists understood={understood} remaining={remaining} compact /></div>
          </details>
          <div className="py-6">{conversation}</div>
          {ready && <div className="mb-6 rounded-[22px] bg-pastel p-5"><p className="text-lg font-medium leading-snug">Votre situation est suffisamment claire. Le Stratège peut maintenant produire votre diagnostic.</p><p className="mt-2 text-xs text-muted-foreground">{STRATEGY_COST} crédits · débités au lancement · environ 1 à 2 minutes.</p><button onClick={() => onGenerate(engine.context())} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">Générer mon diagnostic stratégique<ArrowUp size={16} className="rotate-45" /></button></div>}

          {voiceState === "listening" && <div className="mb-4 rounded-[22px] bg-card p-5 shadow-[var(--shadow-soft)]"><div className="flex items-center justify-between"><p className="text-sm font-medium">Le Stratège · Écoute</p><span className="text-sm font-light">{formatTime(elapsed)}</span></div><div className="mt-4 flex items-center gap-3"><VoiceWave /><p className="text-sm text-muted-foreground">Micro actif…</p></div><p className="mt-4 min-h-12 text-[15px] leading-relaxed">{draft || "Parlez, je transcris au fil de l’eau…"}<span className="ml-1 inline-block h-4 w-px animate-pulse bg-leaf align-middle" /></p><div className="mt-5 flex gap-2"><button onClick={() => { recognition.current?.stop(); setVoiceState("idle"); }} className="h-11 flex-1 rounded-full bg-primary text-sm text-primary-foreground">Terminer</button><button onClick={() => { recognition.current?.abort(); setDraft(""); setVoiceState("idle"); }} className="h-11 flex-1 rounded-full bg-muted text-sm">Annuler</button></div></div>}

          {voiceState === "unavailable" && <div className="mb-4 rounded-[22px] bg-card p-5 shadow-[var(--shadow-soft)]"><p className="flex items-center gap-2 text-sm font-medium"><CircleAlert size={16} />Le Stratège · Micro indisponible</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{voiceError}</p><div className="mt-5 flex flex-col gap-2"><button onClick={startListening} className="h-11 rounded-full bg-muted text-sm">Réessayer le micro</button><button onClick={() => setVoiceState("idle")} className="h-11 rounded-full bg-primary text-sm text-primary-foreground">Continuer par écrit</button></div></div>}

          {audioState !== "idle" && <div className="mb-4 flex items-center gap-3 rounded-[20px] bg-card/80 p-3 shadow-[var(--shadow-soft)] backdrop-blur-xl"><button onClick={toggleAudio} aria-label={audioState === "playing" ? "Mettre la voix en pause" : "Reprendre la voix"} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">{audioState === "playing" ? <Pause size={17} /> : <Play size={17} />}</button><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">Le Stratège vous répond</p><VoiceWave active={audioState === "playing"} /></div><button onClick={() => speak(lastSpoken)} className="inline-flex h-11 items-center gap-2 rounded-full bg-muted px-3 text-xs"><RotateCcw size={14} />Réécouter</button></div>}

          <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] bg-background px-4 py-3 min-[641px]:static min-[641px]:max-w-none min-[641px]:bg-transparent min-[641px]:px-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button onClick={() => { setVoiceMode((current) => !current); if (voiceMode && "speechSynthesis" in window) { window.speechSynthesis.cancel(); } audioRef.current?.pause(); setAudioState("idle"); }} aria-pressed={voiceMode} className="flex min-h-11 items-center gap-2 rounded-full bg-muted px-3 text-xs"><span className={cn("h-2 w-2 rounded-full", voiceMode ? "bg-leaf" : "bg-muted-foreground/40")} /><Volume2 size={14} />Mode vocal</button>
              {voiceMode && live && serverVoices.length > 0 && <select aria-label="Voix de Gabriel" value={voiceId} onChange={(event) => setVoiceId(event.target.value)} className="min-h-11 max-w-[190px] rounded-full bg-muted px-3 text-xs"><option value="">Voix par défaut</option>{serverVoices.map((voice) => <option key={voice.id} value={voice.id}>{voice.label}</option>)}</select>}
              {voiceMode && !live && <select aria-label="Voix de Gabriel" value={voiceURI} onChange={(event) => setVoiceURI(event.target.value)} className="min-h-11 max-w-[190px] rounded-full bg-muted px-3 text-xs"><option value="">Voix par défaut</option>{voices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}</select>}
            </div>
            {supportsRecognition && messages.length === 1 && voiceState === "idle" && <button onClick={startListening} className="mb-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-pastel px-4 text-sm font-medium"><AudioLines size={16} />Commencer l’entretien à la voix</button>}
            <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <label htmlFor="strategy-project-answer" className="mb-2 block px-1 text-xs font-medium">{count === 0 ? "Décrivez votre projet" : "Votre réponse au Stratège"}</label>
              <div className="flex items-end gap-2 rounded-[24px] bg-card p-2 shadow-[var(--shadow-soft)]">
              <button type="button" onClick={voiceState === "listening" ? () => { recognition.current?.stop(); setVoiceState("idle"); } : startListening} aria-label={voiceState === "listening" ? "Arrêter la dictée" : "Démarrer la dictée"} className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", voiceState === "listening" ? "bg-primary text-primary-foreground ring-4 ring-pastel" : "bg-muted")}>{voiceState === "listening" ? <Square size={15} fill="currentColor" /> : <Mic size={18} />}</button>
              <textarea id="strategy-project-answer" aria-label="Votre réponse au Stratège" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} rows={1} disabled={ready} placeholder={voiceState === "listening" ? "Micro actif…" : ready ? "Entretien terminé" : count === 0 ? "Décrivez votre projet en quelques mots…" : "Écrivez votre réponse…"} className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-1 py-3 text-[15px] outline-none placeholder:text-muted-foreground disabled:opacity-60" />
              <button type="submit" disabled={!draft.trim() || thinking || ready} aria-label="Envoyer la réponse" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-30"><ArrowUp size={18} /></button>
              </div>
            </form>
            <p className="mt-2 hidden text-center text-xs text-muted-foreground min-[641px]:block">Entrée pour envoyer · Maj + Entrée pour un saut de ligne</p>
          </div>
          <BenefitNote>Vous savez toujours ce qui est compris, ce qui manque et pourquoi la prochaine question est posée.</BenefitNote>
        </div>
        <aside className="sticky top-28 mt-6 hidden min-[641px]:block">{contextPanel}</aside>
      </div>
    </div>
  );
}
