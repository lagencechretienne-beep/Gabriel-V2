import { useRef, useState } from "react";
import { Camera, Trash2, UserRound } from "lucide-react";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export function PersonalPhotoField() {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const choosePhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choisissez un fichier image.");
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setError("Choisissez une image de moins de 5 Mo.");
      return;
    }

    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPreview(reader.result);
    };
    reader.onerror = () => setError("Cette image n’a pas pu être ouverte. Essayez-en une autre.");
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPreview("");
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <section aria-labelledby="personal-photo-title" className="mt-4 flex items-center gap-3 rounded-[18px] bg-card p-3 shadow-[var(--shadow-soft)]">
      <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground">
        {preview ? <img src={preview} alt="Aperçu de votre photo personnelle" className="h-full w-full object-cover" /> : <UserRound size={20} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 id="personal-photo-title" className="text-sm font-medium">Votre photo</h2>
          <span className="text-xs text-muted-foreground">Facultatif</span>
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Pour personnaliser votre entretien. Elle reste dans cet onglet.</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
            <Camera size={15} />
            {preview ? "Changer la photo" : "Ajouter une photo"}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              aria-label="Choisir votre photo personnelle"
              className="sr-only"
              onChange={(event) => choosePhoto(event.target.files?.[0])}
            />
          </label>
          {preview && <button type="button" onClick={removePhoto} className="inline-flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground"><Trash2 size={14} />Retirer</button>}
        </div>
        {error && <p role="alert" className="mt-1 text-xs text-muted-foreground">{error}</p>}
      </div>
    </section>
  );
}
