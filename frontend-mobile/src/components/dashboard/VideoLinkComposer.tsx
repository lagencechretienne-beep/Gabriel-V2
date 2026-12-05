import { useState, type FormEvent } from "react";
import { ArrowRight, ArrowUp, Plus, X, Youtube } from "lucide-react";
import { parseYouTubeUrls } from "@/lib/youtube";

function videoId(url: string) {
  return new URL(url).searchParams.get("v") ?? "YouTube";
}

export function VideoLinkComposer({
  mode,
  onSubmit,
}: {
  mode: "welcome" | "dialog";
  onSubmit: (urls: string[]) => void;
}) {
  const [value, setValue] = useState("");
  const [links, setLinks] = useState<string[]>([]);
  const [error, setError] = useState("");
  const inputId = mode === "welcome" ? "welcome-video-url" : "youtube-url";
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const collectLinks = () => {
    const parsed = parseYouTubeUrls(value);
    const nextLinks = [...links];
    const seen = new Set(links);

    for (const url of parsed.urls) {
      if (!seen.has(url)) {
        seen.add(url);
        nextLinks.push(url);
      }
    }

    setLinks(nextLinks);
    setValue(parsed.invalid.join(" "));

    if (parsed.invalid.length > 0) {
      setError(`${parsed.invalid.length === 1 ? "Ce lien n’est" : "Ces liens ne sont"} pas reconnu${parsed.invalid.length === 1 ? "" : "s"}. Utilisez l’adresse HTTPS d’une vidéo YouTube.`);
      return null;
    }

    setError("");
    return nextLinks;
  };

  const addLinks = () => {
    if (value.trim()) collectLinks();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextLinks = collectLinks();
    if (!nextLinks) return;
    if (nextLinks.length === 0) {
      setError("Collez au moins un lien de vidéo YouTube.");
      return;
    }

    onSubmit(nextLinks);
    setLinks([]);
    setValue("");
    setError("");
  };

  const input = (
    <input
      id={inputId}
      aria-label={mode === "welcome" ? "Lien de la vidéo à analyser" : "Lien de la vidéo YouTube"}
      type="text"
      inputMode="url"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        setError("");
      }}
      placeholder={mode === "welcome" ? "Collez un lien YouTube" :"https://www.youtube.com/watch?v=…"}
      aria-describedby={`${hintId}${error ? ` ${errorId}` : ""}`}
      aria-invalid={Boolean(error)}
      className={mode === "welcome" ? "h-9 min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-muted-foreground" : "h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"}
    />
  );

  const addedLinks = links.length > 0 && (
    <ul aria-label="Vidéos ajoutées" className="flex flex-wrap gap-1.5 px-1.5 pb-1.5">
      {links.map((link) => {
        const id = videoId(link);
        return (
          <li key={link} className="flex h-11 max-w-full items-center gap-1 rounded-full bg-muted pl-3 text-xs">
            <Youtube size={14} className="shrink-0 text-leaf" aria-hidden="true" />
            <span className="truncate">{id}</span>
            <button
              type="button"
              onClick={() => {
                setLinks((current) => current.filter((item) => item !== link));
                setError("");
              }}
              aria-label={`Retirer la vidéo ${id}`}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              <X size={14} strokeWidth={1.6} />
            </button>
          </li>
        );
      })}
    </ul>
  );

  const feedback = (
    <>
      <p id={hintId} className="mt-2 px-4 text-[11px] leading-relaxed text-muted-foreground">
        Plusieurs liens : séparez-les par un espace ou une virgule.
      </p>
      {error && <p id={errorId} role="alert" className="mt-1.5 px-4 text-xs leading-relaxed text-destructive">{error}</p>}
    </>
  );

  if (mode === "dialog") {
    return (
      <form onSubmit={submit} className="mt-2">
        <label htmlFor={inputId} className="text-xs font-medium">Liens des vidéos YouTube</label>
        <div className="mt-2 rounded-[20px] border border-input bg-card p-[3px] focus-within:ring-2 focus-within:ring-ring">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={addLinks} disabled={!value.trim()} aria-label="Ajouter le lien à la liste" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors enabled:hover:bg-muted disabled:opacity-35">
              <Plus size={19} strokeWidth={1.5} />
            </button>
            {input}
          </div>
          {addedLinks}
        </div>
        {feedback}
        <button type="submit" className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-transform active:scale-[0.99]">
          Ajouter les vidéos <ArrowRight size={16} />
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor={inputId} className="sr-only">Lien de la vidéo à analyser</label>
      <div className="rounded-[22px] bg-muted p-[3px] transition-shadow focus-within:shadow-[0_0_0_1px_var(--border)]">
        <div className="flex items-center gap-1">
          <button type="button" onClick={addLinks} disabled={!value.trim()} aria-label="Ajouter le lien à la liste" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-foreground transition-opacity disabled:text-muted-foreground">
            <Plus size={18} strokeWidth={1.6} />
          </button>
          {input}
          <button type="submit" aria-label="Lancer l’analyse" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[transform,opacity] active:scale-95 ${!value.trim() && links.length === 0 ? "opacity-25" : ""}`}>
            <ArrowUp size={16} strokeWidth={2} />
          </button>
        </div>
        {addedLinks}
      </div>
      <p id={hintId} className="sr-only">Plusieurs liens : séparez-les par un espace ou une virgule.</p>
      {error && <p id={errorId} role="alert" className="mt-1.5 px-4 text-xs leading-relaxed text-destructive">{error}</p>}
    </form>
  );
}
