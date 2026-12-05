import { useCallback, useEffect, useRef, useState } from "react";
import { interviewScript, strategyDimensions } from "@/data/strategy";
import { fetchBusinessContext, sendContextMessage, type InterviewPayload } from "@/lib/api";

export type ChatMessage = { id: number; role: "assistant" | "user"; text: string; observation?: string };

export type InterviewEngine = {
  messages: ChatMessage[];
  understood: string[];
  remaining: string[];
  /** Nombre de dimensions documentées / total (affiché « n / 7 »). */
  count: number;
  total: number;
  ready: boolean;
  thinking: boolean;
  send: (text: string) => void;
  /** Contexte recueilli (pour /strategize). Toujours celui du serveur : l'interface n'en déduit rien. */
  context: () => Record<string, unknown> | null;
};

/** Réponse du Stratège : texte à dire (court, rythmé), débit, et texte affiché. */
type OnAssistant = (speech: string, pace?: string, display?: string) => void;

const initialMessage: ChatMessage = {
  id: 0,
  role: "assistant",
  text: "Décrivez votre projet en quelques mots : que proposez-vous, à qui, et quel objectif souhaitez-vous atteindre ?",
};

/** Démonstration et tests : scénario écrit à l'avance (aucune donnée réelle). */
export function useDemoInterview(enabled: boolean, onAssistant: OnAssistant): InterviewEngine {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [stepIndex, setStepIndex] = useState(0);
  const [thinking, setThinking] = useState(false);
  const messageId = useRef(1);
  const ready = stepIndex >= strategyDimensions.length;

  const addAssistant = (text: string, observation?: string) => {
    setMessages((current) => [...current, { id: messageId.current++, role: "assistant", text, ...(observation ? { observation } : {}) }]);
    onAssistant(text);
  };
  const respondAfterDelay = (text: string, observation?: string) => {
    setThinking(true);
    window.setTimeout(() => { addAssistant(text, observation); setThinking(false); }, 420);
  };
  const send = (text: string) => {
    if (!enabled || !text || thinking || ready) return;
    setMessages((current) => [...current, { id: messageId.current++, role: "user", text }]);
    if (text.length < 12) {
      respondAfterDelay("Votre réponse est encore trop vague. Donnez-moi un exemple concret, un chiffre ou une situation précise.");
      return;
    }
    const step = interviewScript[stepIndex];
    if (!step) return;
    setStepIndex(stepIndex + 1);
    respondAfterDelay(step.question, step.observation);
  };
  const understood = strategyDimensions.slice(0, stepIndex) as unknown as string[];
  return {
    messages, understood, remaining: strategyDimensions.filter((d) => !understood.includes(d)) as unknown as string[],
    count: stepIndex, total: strategyDimensions.length, ready, thinking, send, context: () => null,
  };
}

const replyText = (reply: InterviewPayload["reply"]) => (typeof reply === "string" ? reply : reply?.display_text ?? "");

/** Produit connecté : l'entretien vit sur le serveur (/business-context, /context-chat). */
export function useLiveInterview(enabled: boolean, onAssistant: OnAssistant, analysisId = ""): InterviewEngine {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [understood, setUnderstood] = useState<string[]>([]);
  const [remaining, setRemaining] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [thinking, setThinking] = useState(false);
  const contextRef = useRef<Record<string, unknown> | null>(null);
  const messageId = useRef(1);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const apply = useCallback((payload: InterviewPayload) => {
    setUnderstood(payload.context_progress?.understood ?? []);
    setRemaining(payload.context_progress?.remaining ?? []);
    setReady(Boolean(payload.is_ready));
    contextRef.current = payload.updated_context ?? contextRef.current;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    fetchBusinessContext(analysisId || undefined)
      .then((payload) => {
        if (!live || !alive.current) return;
        const opening = Array.isArray(payload.messages) ? payload.messages : [];
        setMessages(opening.length
          ? opening.map((m, i): ChatMessage => ({
              id: i, role: m.role === "user" ? "user" : "assistant", text: String(m.content ?? ""),
              ...((m.observation || m.strategic_observation) ? { observation: String(m.observation || m.strategic_observation) } : {}),
            }))
          : [initialMessage]);
        messageId.current = Math.max(opening.length, 1);
        apply(payload);
      })
      .catch(() => { if (live && alive.current) setMessages([{ ...initialMessage, text: "Parlez-moi de votre entreprise — je pose une question à la fois." }]); });
    return () => { live = false; };
  }, [enabled, apply, analysisId]);

  const send = (text: string) => {
    if (!enabled || !text || thinking || ready) return;
    setMessages((current) => [...current, { id: messageId.current++, role: "user", text }]);
    setThinking(true);
    sendContextMessage(text, analysisId || undefined)
      .then((payload) => {
        if (!alive.current) return;
        const answer = replyText(payload.reply);
        const reply = typeof payload.reply === "object" ? payload.reply : undefined;
        if (answer) {
          setMessages((current) => [...current, { id: messageId.current++, role: "assistant", text: answer, ...(reply?.strategic_observation ? { observation: reply.strategic_observation } : {}) }]);
          onAssistant(reply?.speech_text || answer, reply?.speech_profile?.pace, answer);
        }
        apply(payload);
      })
      .catch((cause: unknown) => {
        if (!alive.current) return;
        const message = cause instanceof Error && cause.message ? cause.message : "Erreur réseau — réessayez.";
        setMessages((current) => [...current, { id: messageId.current++, role: "assistant", text: message }]);
      })
      .finally(() => { if (alive.current) setThinking(false); });
  };

  const total = understood.length + remaining.length || 7;
  return { messages: messages.length ? messages : [initialMessage], understood, remaining, count: understood.length, total, ready, thinking, send, context: () => contextRef.current };
}
