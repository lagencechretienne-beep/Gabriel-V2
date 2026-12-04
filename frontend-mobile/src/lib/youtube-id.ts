/** Identifiant d'une vidéo à partir d'une adresse YouTube normalisée (watch?v=ID). */
export function videoIdFromUrl(url: string): string {
  try {
    const id = new URL(url).searchParams.get("v") ?? "";
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}
