/**
 * Passerelle vers la version actuelle de Gabriel pour les écrans que la version mobile ne redessine pas
 * (Créateur, Conversation, Cross Analyses, Stratégies, Bibliothèque).
 * `vue=ordinateur` demande au serveur de ne pas renvoyer le téléphone vers cette version mobile (étape de redirection).
 */
export type BridgeTarget = { agent?: "createur" | "conversation" | "stratege" | "psychologue"; section?: "cross" | "strategies" | "library" | "workspaces" | "analyses"; folderId?: string | null };

export function desktopUrl({ agent, section, folderId }: BridgeTarget): string {
  const params = new URLSearchParams();
  if (agent) params.set("agent", agent);
  if (section) params.set("section", section);
  if (folderId) params.set("folder_id", folderId);
  params.set("vue", "ordinateur");
  return `/orchestrateur?${params.toString()}`;
}

export function openDesktop(target: BridgeTarget) {
  window.location.assign(desktopUrl(target));
}
