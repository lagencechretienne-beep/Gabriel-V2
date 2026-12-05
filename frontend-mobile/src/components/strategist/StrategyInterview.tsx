import { useEffect, useRef, useState } from "react";
import { ArrowUp, AudioLines, Check, ChevronDown, CircleAlert, Lightbulb, Mic, Square } from "lucide-react";
import { agents } from "@/data/demo";
import { STRATEGY_COST } from "@/data/strategy";
import { useAnalysisStore } from "@/data/analysis-context";
import { fetchVoices, requestSpeech, transcribeAudio, type Voice } from "@/lib/api";
import { useDemoInterview, useLiveInterview, type ChatMessage } from "./interview-engines";
import { ExampleBadge, UnderstandingLists, VoiceWave } from "./StrategyPrimitives";
import { VoiceMode, type IncomingSpeech } from "./VoiceMode";
import { PersonalPhotoField } from "./PersonalPhotoField";
import { cn } from "@/lib/utils";
import { NightCard } from "@/components/immersive/Immersive";

type VoiceState = "idle" | "listening" | "unavailable";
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


/** Lit un texte dans l'élément audio donné et se résout à la fin (voix ElevenLabs du serveur). */
async function playServerSpeech(text: string, audio: HTMLAudioElement, pace: string | undefined, isCancelled: () => boolean, voiceId?: string) {
  const blob = await requestSpeech(text, voiceId || undefined, pace);
  if (!blob) throw new Error("voix indisponible");
  if (isCancelled()) return; // interrompu pendant le chargement : on ne joue rien
  const url = URL.createObjectURL(blob);
  await new Promise<void>((resolve) => {
    const done = () => { audio.onended = null; audio.onerror = null; audio.onpause = null; URL.revokeObjectURL(url); resolve(); };
    audio.onended = done;
    audio.onerror = done;
    audio.onpause = done; // interruption par l'utilisateur
    audio.src = url;
    audio.play().catch(done);
  });
}

/** Démonstration : voix du navigateur. */
function playBrowserSpeech(text: string, isCancelled: () => boolean) {
  return new Promise<void>((resolve) => {
    if (!("speechSynthesis" in window) || isCancelled()) { resolve(); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR";
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export function StrategyInterview({ fromPsychologist, onGenerate, autoVoice = false }: { fromPsychologist: boolean; onGenerate: (context: Record<string, unknown> | null) => void; autoVoice?: boolean }) {
  const store = useAnalysisStore();
  const live = store.mode === "live";
  const [draft, setDraft] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState("La dictée n’est pas prise en charge par ce navigateur.");
  const [supportsRecognition, setSupportsRecognition] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [voiceOpen, setVoiceOpen] = useState(autoVoice);
  const [incoming, setIncoming] = useState<IncomingSpeech | null>(null);
  const [voiceList, setVoiceList] = useState<Voice[]>([]);
  const [voiceId, setVoiceId] = useState("");
  const recognition = useRef<RecognitionLike | null>(null);
  const timer = useRef<number | null>(null);
  const strategist = agents.find((agent) => agent.id === "stratege")!;
  const voiceOpenRef = useRef(voiceOpen);
  voiceOpenRef.current = voiceOpen;
  const speechId = useRef(0);
  const onAssistant = (speech: string, pace?: string, display?: string) => {
    if (voiceOpenRef.current) setIncoming({ id: ++speechId.current, text: speech, display: display || speech, pace });
  };
  const demoEngine = useDemoInterview(!live, onAssistant);
  const liveEngine = useLiveInterview(live, onAssistant, live ? store.data.id : "");
  const engine = live ? liveEngine : demoEngine;
  const { messages, understood, remaining, count, total, ready, thinking } = engine;

  useEffect(() => { setSupportsRecognition(Boolean(recognitionConstructor())); }, []);

  useEffect(() => {
    if (voiceState !== "listening") return;
    timer.current = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [voiceState]);

  useEffect(() => () => { recognition.current?.abort(); }, []);
  useEffect(() => { if (live && voiceOpen && voiceList.length === 0) void fetchVoices().then(setVoiceList); }, [live, voiceOpen, voiceList.length]);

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

  // Une vraie conversation : le dernier message reste en vue, sans à-coup.
  const endRef = useRef<HTMLDivElement | null>(null);
  const shownCount = useRef(messages.length);
  useEffect(() => {
    if (messages.length === shownCount.current && !thinking) return;
    shownCount.current = messages.length;
    endRef.current?.scrollIntoView?.({ block: "end", behavior: "smooth" });
  }, [messages.length, thinking]);

  const conversation = (
    <div className="space-y-5" aria-live="polite">
      {messages.map((message) => message.role === "user" ? (
        <article key={message.id} className="animate-fade flex justify-end">
          <p className="max-w-[85%] whitespace-pre-line rounded-[20px] bg-muted px-4 py-2.5 text-[15px] leading-relaxed">{message.text}</p>
        </article>
      ) : (
        <article key={message.id} className="animate-fade">
          <p className="mb-1.5 flex items-center gap-2 text-[12px] text-muted-foreground"><img src={strategist.image} alt="" className="h-5 w-5 rounded-full object-cover" />Le Stratège</p>
          <p className="whitespace-pre-line text-[15px] leading-relaxed">{message.text}</p>
          {message.observation && <p className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground"><Lightbulb size={14} className="mt-0.5 shrink-0 text-leaf" /><span>{message.observation}</span></p>}
        </article>
      ))}
      {thinking && <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><img src={strategist.image} alt="" className="h-5 w-5 rounded-full object-cover" />Le Stratège réfléchit<span className="flex gap-1">{[0, 1, 2].map((dot) => <span key={dot} className="h-1 w-1 animate-pulse rounded-full bg-leaf" style={{ animationDelay: `${dot * 130}ms` }} />)}</span></p>}
      <div ref={endRef} />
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
      <div className="min-[641px]:grid min-[641px]:grid-cols-[minmax(0,1fr)_330px] min-[641px]:items-start min-[641px]:gap-7">
        <div className="pb-28 min-[641px]:pb-0">
          {/* Où en est l'entretien : une ligne fine, le détail à la demande. */}
          <details className="group sticky top-[calc(max(env(safe-area-inset-top),0.5rem)+3.25rem)] z-20 -mx-4 bg-background px-4 pb-2 pt-1 min-[641px]:hidden">
            <summary className="flex min-h-9 cursor-pointer list-none items-center gap-3">
              <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-leaf transition-[width] duration-500" style={{ width: `${(count / Math.max(total, 1)) * 100}%` }} /></span>
              <span className="flex items-center gap-1 text-[12px] tabular-nums text-muted-foreground"><span className="sr-only">Ce que j’ai compris : </span>{count} / {total}<ChevronDown size={13} className="transition-transform group-open:rotate-180" /></span>
            </summary>
            <div className="animate-fade rounded-[18px] bg-muted/60 p-4"><UnderstandingLists understood={understood} remaining={remaining} compact /></div>
          </details>
          {(!live || fromPsychologist) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
              {!live && <ExampleBadge />}
              {fromPsychologist && <span className="flex items-center gap-1.5"><Check size={13} className="text-leaf" />Analyse du Psychologue liée</span>}
            </div>
          )}
          <div className="pt-4">{conversation}</div>
          {!live && count === 0 && <PersonalPhotoField />}
          {ready && (
            <NightCard label="Entretien terminé" className="animate-fade my-6" aside={<span className="text-right"><span className="numeral block text-[30px] leading-none">{count}<span className="text-white/45">/{total}</span></span><span className="text-[10px] text-white/55">sujets compris</span></span>}>
              <p className="mt-3 text-[21px] font-normal leading-[1.2] tracking-[-0.02em]">J’ai de quoi bâtir votre stratégie.</p>
              <p className="mt-2 text-[13px] leading-relaxed text-white/65">Un plan d’action pour votre audience : la décision prioritaire, le bon prix et quoi faire cette semaine.</p>
              <button onClick={() => onGenerate(engine.context())} className="mt-5 flex h-12 w-full items-center justify-between rounded-full bg-white pl-5 pr-1.5 text-sm font-medium text-[oklch(0.16_0.01_160)] active:scale-[0.99]">Construire ma stratégie<span className="grid h-9 w-9 place-items-center rounded-full bg-[oklch(0.16_0.01_160)] text-white"><ArrowUp size={15} className="rotate-45" /></span></button>
              <p className="mt-3 text-center text-[11px] text-white/50">{STRATEGY_COST} crédits, débités au lancement · 1 à 2 minutes</p>
            </NightCard>
          )}

          {voiceState === "listening" && <div className="mb-4 rounded-[22px] bg-card p-5 shadow-[var(--shadow-soft)]"><div className="flex items-center justify-between"><p className="text-sm font-medium">Le Stratège · Écoute</p><span className="text-sm font-light">{formatTime(elapsed)}</span></div><div className="mt-4 flex items-center gap-3"><VoiceWave /><p className="text-sm text-muted-foreground">Micro actif…</p></div><p className="mt-4 min-h-12 text-[15px] leading-relaxed">{draft || "Parlez, je transcris au fil de l’eau…"}<span className="ml-1 inline-block h-4 w-px animate-pulse bg-leaf align-middle" /></p><div className="mt-5 flex gap-2"><button onClick={() => { recognition.current?.stop(); setVoiceState("idle"); }} className="h-11 flex-1 rounded-full bg-primary text-sm text-primary-foreground">Terminer</button><button onClick={() => { recognition.current?.abort(); setDraft(""); setVoiceState("idle"); }} className="h-11 flex-1 rounded-full bg-muted text-sm">Annuler</button></div></div>}

          {voiceState === "unavailable" && <div className="mb-4 rounded-[22px] bg-card p-5 shadow-[var(--shadow-soft)]"><p className="flex items-center gap-2 text-sm font-medium"><CircleAlert size={16} />Le Stratège · Micro indisponible</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{voiceError}</p><div className="mt-5 flex flex-col gap-2"><button onClick={startListening} className="h-11 rounded-full bg-muted text-sm">Réessayer le micro</button><button onClick={() => setVoiceState("idle")} className="h-11 rounded-full bg-primary text-sm text-primary-foreground">Continuer par écrit</button></div></div>}

          <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] bg-background px-4 py-3 min-[641px]:static min-[641px]:max-w-none min-[641px]:bg-transparent min-[641px]:px-0">
            <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <label htmlFor="strategy-project-answer" className="sr-only">{count === 0 ? "Décrivez votre projet" : "Votre réponse au Stratège"}</label>
              <div className="flex items-end gap-1 rounded-[22px] bg-muted p-[3px]">
                <button type="button" onClick={voiceState === "listening" ? () => { recognition.current?.stop(); setVoiceState("idle"); } : startListening} aria-label={voiceState === "listening" ? "Arrêter la dictée" : "Démarrer la dictée"} className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", voiceState === "listening" ? "bg-primary text-primary-foreground" : "text-foreground")}>{voiceState === "listening" ? <Square size={13} fill="currentColor" /> : <Mic size={17} strokeWidth={1.6} />}</button>
                <textarea id="strategy-project-answer" aria-label="Votre réponse au Stratège" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} rows={1} disabled={ready} placeholder={voiceState === "listening" ? "Micro actif…" : ready ? "Entretien terminé" : count === 0 ? "Décrivez votre projet…" : "Votre réponse…"} className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-[14px] outline-none placeholder:text-muted-foreground disabled:opacity-60" />
                {draft.trim() ? (
                  <button type="submit" disabled={thinking || ready} aria-label="Envoyer la réponse" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-30"><ArrowUp size={16} strokeWidth={2} /></button>
                ) : (
                  <button type="button" onClick={() => setVoiceOpen(true)} disabled={ready} aria-label="Parler au Stratège" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-30"><AudioLines size={16} strokeWidth={2} /></button>
                )}
              </div>
            </form>
            <p className="mt-2 hidden text-center text-xs text-muted-foreground min-[641px]:block">Entrée pour envoyer · Maj + Entrée pour un saut de ligne</p>
          </div>
        </div>
        <aside className="sticky top-28 mt-6 hidden min-[641px]:block">{contextPanel}</aside>
      </div>
      {voiceOpen && (
        <VoiceMode
          question={[...messages].reverse().find((m) => m.role === "assistant")?.text ?? ""}
          incoming={incoming}
          thinking={thinking}
          ready={ready}
          count={count}
          total={total}
          onSend={(text) => engine.send(text)}
          onClose={() => setVoiceOpen(false)}
          onGenerate={() => { setVoiceOpen(false); onGenerate(engine.context()); }}
          speak={(text, audio, pace, isCancelled) => (live ? playServerSpeech(text, audio, pace, isCancelled, voiceId) : playBrowserSpeech(text, isCancelled))}
          voices={live ? voiceList : undefined}
          voiceId={voiceId}
          onVoiceChange={setVoiceId}
          stopSpeaking={(audio) => { audio.pause(); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); }}
          transcribe={live ? transcribeAudio : () => Promise.reject(new Error("La voix n’est disponible que dans le produit connecté. En démonstration, répondez par écrit."))}
          costNote={ready ? `${STRATEGY_COST} crédits au lancement` : undefined}
        />
      )}
    </div>
  );
}
