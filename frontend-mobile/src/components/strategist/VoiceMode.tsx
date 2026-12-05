import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, MicOff, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mode vocal du Stratège, plein écran : on parle, Gabriel détecte la fin de la phrase,
 * transcrit, répond à voix haute, puis réécoute. Un appui sur la boule coupe la parole
 * de Gabriel ou termine votre réponse. Le texte reste affiché en petit, pour relire.
 */

export type VoicePhase = "intro" | "listening" | "transcribing" | "thinking" | "speaking" | "paused" | "done" | "error";
export type IncomingSpeech = { id: number; text: string; display: string; pace?: string | undefined };
export type VoiceOption = { id: string; label: string };

type VoiceModeProps = {
  /** Dernière question du Stratège (affichée et lue au démarrage). */
  question: string;
  /** Nouvelle réponse du Stratège à lire ; un nouvel `id` déclenche la lecture. */
  incoming: IncomingSpeech | null;
  thinking: boolean;
  /** Entretien terminé : on lit la synthèse puis le micro reste fermé. */
  ready: boolean;
  count: number;
  total: number;
  onSend: (text: string) => void;
  onClose: () => void;
  onGenerate: () => void;
  /** Lit le texte dans l'élément audio fourni et se résout à la fin. Ne doit rien jouer si `isCancelled()` devient vrai. */
  speak: (text: string, audio: HTMLAudioElement, pace: string | undefined, isCancelled: () => boolean) => Promise<void>;
  transcribe: (audio: Blob) => Promise<string>;
  stopSpeaking: (audio: HTMLAudioElement) => void;
  costNote?: string | undefined;
  voices?: VoiceOption[] | undefined;
  voiceId?: string | undefined;
  onVoiceChange?: ((id: string) => void) | undefined;
};

// Fin de phrase : niveau sonore au-dessus du seuil = parole ; 1,3 s de silence après avoir parlé = fin.
const SPEECH_LEVEL = 0.03;
const END_SILENCE_MS = 1300;
const MAX_ANSWER_MS = 90_000;
const NO_SPEECH_MS = 15_000;
const MAX_EMPTY_IN_A_ROW = 2;
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const type of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) {
    try { if (MediaRecorder.isTypeSupported(type)) return type; } catch { /* navigateur ancien */ }
  }
  return "";
}

const LABELS: Record<VoicePhase, string> = {
  intro: "Touchez pour commencer",
  listening: "Je vous écoute",
  transcribing: "Je relis ce que vous avez dit",
  thinking: "Le Stratège réfléchit",
  speaking: "Le Stratège parle · touchez pour l’interrompre",
  paused: "Micro coupé",
  done: "Entretien terminé",
  error: "",
};

export function VoiceMode(props: VoiceModeProps) {
  const { question, incoming, thinking, ready, count, total, onClose, onGenerate, costNote, voices, voiceId, onVoiceChange } = props;
  const [phase, setPhase] = useState<VoicePhase>("intro");
  const [level, setLevel] = useState(0);
  const [manual, setManual] = useState(false);
  const [caption, setCaption] = useState(question);
  const [heard, setHeard] = useState("");
  const [error, setError] = useState("");

  // Dernières versions des fonctions du parent : les effets n'en dépendent pas (sinon chaque rendu du parent couperait le micro).
  const latest = useRef(props);
  latest.current = props;
  const audio = useRef<HTMLAudioElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef<number | null>(null);
  const phaseRef = useRef<VoicePhase>("intro");
  const lastIncoming = useRef<number | null>(incoming?.id ?? null);
  const awaitingReply = useRef(false);
  const speechToken = useRef(0);
  const emptyInARow = useRef(0);
  const alive = useRef(true);

  const go = (next: VoicePhase) => { phaseRef.current = next; setPhase(next); };

  const stopMeter = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    setLevel(0);
  };

  const releaseMic = () => {
    stopMeter();
    const rec = recorder.current;
    recorder.current = null;
    try { if (rec && rec.state !== "inactive") rec.stop(); } catch { /* déjà arrêté */ }
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  /** Coupe la voix de Gabriel, y compris une réponse encore en chargement. */
  const silence = () => {
    speechToken.current += 1;
    if (audio.current) latest.current.stopSpeaking(audio.current);
  };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      releaseMic();
      silence();
      void ctx.current?.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (phaseRef.current === "intro") setCaption(question); }, [question]);

  const fail = (message: string) => {
    releaseMic();
    setError(message);
    go("error");
  };

  const pause = (note?: string) => {
    releaseMic();
    silence();
    if (note) setCaption(note);
    go("paused");
  };

  const finishAnswer = () => {
    if (phaseRef.current !== "listening") return;
    go("transcribing");
    stopMeter();
    try { recorder.current?.stop(); } catch { /* déjà arrêté */ }
  };

  const listen = async () => {
    if (!alive.current) return;
    if (latest.current.ready) { releaseMic(); go("done"); return; }
    setError("");
    setHeard("");
    const mime = pickMime();
    if (!navigator.mediaDevices?.getUserMedia || !mime) {
      fail("Ce navigateur ne permet pas d’enregistrer la voix. Continuez par écrit.");
      return;
    }
    let media: MediaStream;
    try {
      media = stream.current ?? await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      fail("L’accès au micro a été refusé. Autorisez-le dans les réglages du navigateur, ou continuez par écrit.");
      return;
    }
    if (!alive.current) { media.getTracks().forEach((t) => t.stop()); return; }
    stream.current = media;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(media, { mimeType: mime });
    recorder.current = rec;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = async () => {
      if (!alive.current || phaseRef.current !== "transcribing") return;
      const blob = new Blob(chunks, { type: mime.split(";")[0] ?? mime });
      if (blob.size < 2000) { void listen(); return; }
      try {
        const text = await latest.current.transcribe(blob);
        if (!alive.current || phaseRef.current !== "transcribing") return;
        if (!text) {
          emptyInARow.current += 1;
          if (emptyInARow.current >= MAX_EMPTY_IN_A_ROW) { emptyInARow.current = 0; pause("Je n’entends rien. Touchez le micro quand vous êtes prêt."); return; }
          setCaption("Je n’ai rien entendu. Reprenez quand vous voulez.");
          void listen();
          return;
        }
        emptyInARow.current = 0;
        setHeard(text);
        awaitingReply.current = true;
        go("thinking");
        latest.current.onSend(text);
      } catch (cause) {
        fail(cause instanceof Error && cause.message ? cause.message : "La transcription a échoué. Réessayez.");
      }
    };

    // Détection automatique de la fin de phrase, seulement si l'analyse du son tourne vraiment
    // (sur certains téléphones elle reste suspendue : on passe alors en mode « touchez quand vous avez fini »).
    const ac = ctx.current;
    const auto = Boolean(ac && ac.state === "running");
    setManual(!auto);
    if (ac && auto) {
      const analyser = ac.createAnalyser();
      analyser.fftSize = 512;
      ac.createMediaStreamSource(media).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const startedAt = performance.now();
      let spoke = false;
      let lastVoice = startedAt;
      const tick = () => {
        if (!alive.current || recorder.current !== rec || phaseRef.current !== "listening") return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / data.length);
        setLevel(Math.min(1, rms * 6));
        const now = performance.now();
        if (rms > SPEECH_LEVEL) { spoke = true; lastVoice = now; }
        if ((spoke && now - lastVoice > END_SILENCE_MS) || now - startedAt > MAX_ANSWER_MS) { finishAnswer(); return; }
        if (!spoke && now - startedAt > NO_SPEECH_MS) { pause("Je n’entends rien. Touchez le micro quand vous êtes prêt."); return; }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    }
    rec.start(250);
    go("listening");
  };

  const say = async (text: string, display: string, pace?: string) => {
    if (!alive.current || !audio.current) return;
    releaseMic(); // jamais le micro ouvert pendant que Gabriel parle
    setCaption(display);
    go("speaking");
    const token = ++speechToken.current;
    try { await latest.current.speak(text, audio.current, pace, () => token !== speechToken.current || !alive.current); } catch { /* voix indisponible : le texte reste à l'écran */ }
    if (!alive.current || token !== speechToken.current || phaseRef.current !== "speaking") return;
    void listen();
  };

  // Nouvelle réponse du Stratège : on la lit, puis on réécoute (sauf si l'entretien est terminé).
  useEffect(() => {
    if (!incoming || incoming.id === lastIncoming.current) return;
    lastIncoming.current = incoming.id;
    awaitingReply.current = false;
    if (phaseRef.current === "intro" || phaseRef.current === "paused") { setCaption(incoming.display); return; }
    void say(incoming.text, incoming.display, incoming.pace);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  // Le Stratège a fini sans réponse lisible (erreur réseau…) : on le dit au lieu de rester bloqué.
  useEffect(() => {
    if (thinking || !awaitingReply.current || phaseRef.current !== "thinking") return;
    const timer = window.setTimeout(() => {
      if (awaitingReply.current && phaseRef.current === "thinking") {
        awaitingReply.current = false;
        fail("Le Stratège n’a pas pu répondre. Votre réponse est conservée dans la conversation : réessayez.");
      }
    }, 400);
    return () => window.clearTimeout(timer);
  });

  const start = () => {
    // Débloqués par ce geste : l'élément audio (sinon iOS refuse la lecture après un appel réseau)
    // et l'analyse du son (sinon elle reste suspendue et la fin de phrase n'est jamais détectée).
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.setAttribute("playsinline", "");
      audio.current.src = SILENT_WAV;
      void audio.current.play().catch(() => {});
    }
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx && !ctx.current) {
      try { ctx.current = new AudioCtx(); void ctx.current.resume().catch(() => {}); } catch { ctx.current = null; }
    }
    void say(question, question);
  };

  const onOrb = () => {
    const p = phaseRef.current;
    if (p === "intro") start();
    else if (p === "speaking") { silence(); void listen(); }
    else if (p === "listening") finishAnswer();
    else if (p === "paused" || p === "error") { if (ctx.current?.state === "suspended") void ctx.current.resume().catch(() => {}); void listen(); }
  };

  const scale = phase === "listening" ? 1 + level * 0.35 : 1;
  const status = phase === "listening" && manual ? "Je vous écoute · touchez la boule quand vous avez fini" : LABELS[phase];

  return (
    <div role="dialog" aria-modal="true" aria-label="Entretien vocal avec le Stratège" className="animate-fade fixed inset-0 z-50 flex flex-col bg-background px-6 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-muted px-3 py-1.5 text-[12px] tabular-nums text-muted-foreground">{count} / {total} compris</span>
        {voices && voices.length > 0 && onVoiceChange ? (
          <select aria-label="Voix de Gabriel" value={voiceId ?? ""} onChange={(e) => onVoiceChange(e.target.value)} className="h-8 max-w-[160px] rounded-full bg-muted px-3 text-[12px] text-muted-foreground outline-none">
            <option value="">Voix par défaut</option>
            {voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
        ) : costNote ? <span className="text-[11px] text-muted-foreground">{costNote}</span> : null}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <button
          type="button"
          onClick={onOrb}
          aria-label={phase === "intro" ? "Commencer l’entretien vocal" : phase === "speaking" ? "Interrompre le Stratège" : phase === "listening" ? "J’ai fini de parler" : "Reprendre l’écoute"}
          disabled={phase === "transcribing" || phase === "thinking" || phase === "done"}
          className="relative grid h-44 w-44 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden className={cn("absolute inset-0 rounded-full bg-leaf/25 blur-2xl transition-opacity duration-500", phase === "speaking" || phase === "listening" ? "opacity-100" : "opacity-40")} />
          <span
            aria-hidden
            style={{ transform: `scale(${scale})` }}
            className={cn(
              "relative h-36 w-36 rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.95_0.08_152),oklch(0.793_0.177_151.7)_55%,oklch(0.55_0.13_152))] shadow-[0_20px_60px_-20px_oklch(0.6_0.15_152/60%)] transition-transform duration-100",
              phase === "speaking" && "animate-[voice-breathe_1.6s_ease-in-out_infinite]",
              (phase === "thinking" || phase === "transcribing") && "animate-pulse",
              (phase === "paused" || phase === "intro" || phase === "error") && "opacity-80 saturate-50",
            )}
          />
        </button>

        <p role="status" className="mt-8 min-h-5 max-w-[320px] text-center text-[13px] text-muted-foreground">{phase === "error" ? "" : status}</p>
        <div className="mt-3 min-h-[96px] max-w-[340px] text-center">
          {phase === "error" ? (
            <p className="text-[15px] leading-relaxed text-destructive">{error}</p>
          ) : (
            <p className="line-clamp-5 text-[15px] leading-relaxed">{caption}</p>
          )}
          {heard && (phase === "thinking" || phase === "transcribing") && <p className="mt-3 line-clamp-2 text-[13px] text-muted-foreground">Vous : « {heard} »</p>}
        </div>

        {ready && (
          <button type="button" onClick={onGenerate} className="mt-4 flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground">
            Générer ma stratégie <ArrowUp size={15} className="rotate-45" />
          </button>
        )}
        {ready && costNote && voices && voices.length > 0 && <p className="mt-2 text-[11px] text-muted-foreground">{costNote}</p>}
      </div>

      <div className="flex items-center justify-center gap-6">
        <button
          type="button"
          onClick={phase === "paused" ? () => void listen() : () => pause()}
          disabled={phase === "intro" || phase === "done"}
          aria-label={phase === "paused" ? "Rallumer le micro" : "Couper le micro"}
          className="grid h-14 w-14 place-items-center rounded-full bg-muted transition-transform active:scale-95 disabled:opacity-40"
        >
          {phase === "paused" ? <MicOff size={21} strokeWidth={1.6} /> : <Mic size={21} strokeWidth={1.6} />}
        </button>
        <button type="button" onClick={() => { silence(); onClose(); }} aria-label="Quitter le mode vocal" className="grid h-14 w-14 place-items-center rounded-full bg-muted transition-transform active:scale-95">
          <X size={22} strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
