import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App as Index } from "@/App";


function renderResults() {
  const utils = render(<Index />);
  fireEvent.change(utils.getByLabelText("Lien de la vidéo à analyser"), { target: { value: "https://www.youtube.com/watch?v=omQ6RQwV_vo" } });
  fireEvent.click(utils.getByRole("button", { name: "Lancer l’analyse" }));
  return utils;
}

describe("Parcours de la synthèse d’audience", () => {
  it("affiche la page de garde avant les résultats", () => {
    const { getByRole, queryByRole } = render(<Index />);

    expect(getByRole("heading", { name: /Quelle audience on comprend/ })).toBeInTheDocument();
    expect(queryByRole("button", { name: "Détail" })).not.toBeInTheDocument();
  });

  it("révèle la synthèse après le lancement d’un lien YouTube valide", () => {
    const { getByRole, getByText } = renderResults();

    expect(getByRole("tab", { name: "Synthèse" })).toHaveAttribute("aria-selected", "true");
    expect(getByText("À faire maintenant")).toBeInTheDocument();
    expect(getByText("Courant de pensée dominant")).toBeInTheDocument();
    expect(getByRole("button", { name: /Voir les chiffres/ })).toBeInTheDocument();
  });

  it("refuse un lien qui ne vient pas de YouTube", () => {
    const { getByLabelText, getByRole } = render(<Index />);

    fireEvent.change(getByLabelText("Lien de la vidéo à analyser"), { target: { value: "https://example.com/video" } });
    fireEvent.click(getByRole("button", { name: "Lancer l’analyse" }));

    expect(getByRole("alert")).toHaveTextContent("Ce lien n’est pas reconnu");
  });

  it("ouvre sur mobile un déroulant limité aux trois agents", () => {
    const { getAllByRole, getByRole, queryByRole } = render(<Index />);

    fireEvent.click(getAllByRole("button", { name: "Choisir un agent" })[0]!);
    const agentList = getByRole("group", { name: "Agents disponibles sur mobile" });

    expect(within(agentList).getAllByRole("button")).toHaveLength(3);
    expect(within(agentList).getByRole("button", { name: "Psychologue" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(agentList).getByRole("button", { name: "Stratège" }));

    expect(getByRole("heading", { name: /Une analyse est disponible/ })).toBeInTheDocument();
    expect(queryByRole("group", { name: "Agents disponibles sur mobile" })).not.toBeInTheDocument();
  });

  it("propose un export PDF comprenant la synthèse et les personas", async () => {
    const { getByRole, getByText } = renderResults();

    fireEvent.click(getByRole("button", { name: "Exporter l’analyse en PDF" }));

    expect(getByRole("dialog", { name: "Exporter l’analyse" })).toBeInTheDocument();
    expect(getByText(/Un PDF complet avec la synthèse, les commentaires, les indicateurs et les personas/)).toBeInTheDocument();
    await waitFor(() => expect(getByRole("alert")).toBeInTheDocument());
  });

  it("lit le détail chapitre par chapitre, puis sur une seule page", () => {
    const { getByRole, getByText } = renderResults();

    fireEvent.click(getByRole("tab", { name: "Détail" }));
    fireEvent.click(getByRole("button", { name: /Ce qu’ils ressentent/ }));
    expect(getByRole("dialog", { name: "Ce qu’ils ressentent" })).toBeInTheDocument();
    expect(getByText("Chapitre 1 sur 3")).toBeInTheDocument();
    fireEvent.click(getByRole("button", { name: /Ce qui les bloque/ }));
    expect(getByText("Chapitre 2 sur 3")).toBeInTheDocument();
    fireEvent.click(getByRole("button", { name: "Fermer la lecture" }));

    fireEvent.click(getByRole("button", { name: "Tout lire sur une seule page" }));
    expect(getByRole("button", { name: "Analyses" })).toHaveAttribute("aria-current", "page");
  });

  it("montre les chiffres : émotions, positions et âges estimés", () => {
    const { getByRole, getByText } = renderResults();

    fireEvent.click(getByRole("button", { name: /Voir les chiffres/ }));
    expect(getByRole("tab", { name: "Chiffres" })).toHaveAttribute("aria-selected", "true");
    expect(getByRole("img", { name: "Positions de l’audience" })).toBeInTheDocument();
    expect(getByRole("list", { name: "Tranches d’âge" })).toBeInTheDocument();
    expect(getByText("estimation de l’IA")).toBeInTheDocument();
    expect(getByRole("img", { name: "Répartition des courants de pensée" })).toBeInTheDocument();
    expect(getByText("La gauche de rupture")).toBeInTheDocument();
    expect(getByText("France")).toBeInTheDocument();
  });

  it("fait passer par les personas avant le Stratège, qui a sa propre page", () => {
    const { getByRole, getAllByRole, getByText, queryByRole } = renderResults();

    expect(queryByRole("button", { name: /passer au stratège/i })).not.toBeInTheDocument();
    fireEvent.click(getByRole("button", { name: /voir les chiffres/i }));
    fireEvent.click(getByRole("button", { name: /voir les personas/i }));
    expect(getByRole("tab", { name: "Personas" })).toHaveAttribute("aria-selected", "true");
    expect(getByText(/la synthèse et les personas seront conservés/)).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /passer au stratège/i }));
    expect(getByRole("heading", { name: /Une analyse est disponible/ })).toBeInTheDocument();
    expect(getByText("Analyse Psychologue", { exact: true })).toBeInTheDocument();
    // Page du Stratège seule : ni frise Synthèse/Personas, ni bouton retour. On revient par le choix d’agent.
    expect(queryByRole("list", { name: "Parcours de l’analyse" })).not.toBeInTheDocument();
    expect(queryByRole("button", { name: /retour aux personas/i })).not.toBeInTheDocument();
    fireEvent.click(getAllByRole("button", { name: "Choisir un agent" })[0]!);
    fireEvent.click(getAllByRole("button", { name: "Psychologue" })[0]!);

    expect(getByRole("tab", { name: "Personas" })).toHaveAttribute("aria-selected", "true");
  });

  it("affiche les deux personas fournis et ouvre une fiche complète", () => {
    const { getByRole, getAllByText, queryByText } = renderResults();

    fireEvent.click(getByRole("tab", { name: "Personas" }));

    expect(getByRole("tab", { name: "Personas" })).toHaveAttribute("aria-selected", "true");
    expect(getByRole("heading", { name: "Les Gardiens de l'Espoir Radical" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "Les Gardiens de l'Urgence Sociale" })).toBeInTheDocument();
    expect(getAllByText(/% · poids estimé/)).toHaveLength(2);
    expect(queryByText(/% de l’audience/)).not.toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: "Voir la fiche de Les Gardiens de l'Espoir Radical" }));
    expect(getByRole("dialog")).toBeInTheDocument();
  });

  it("ajoute un lien YouTube valide à l’historique après la première analyse", () => {
    const { getByLabelText, getByRole, getAllByRole } = renderResults();

    fireEvent.click(getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.click(getAllByRole("button", { name: "Nouvelle analyse" }).at(-1)!);
    fireEvent.change(getByLabelText("Lien de la vidéo YouTube"), { target: { value: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" } });
    fireEvent.click(getByRole("button", { name: /ajouter les vidéos/i }));

    expect(getByRole("button", { name: "Historique" })).toHaveAttribute("aria-current", "page");
  });

  it("enregistre chaque vidéo d’un lancement avec plusieurs liens", () => {
    const { getByLabelText, getByRole, getAllByRole } = render(<Index />);

    fireEvent.change(getByLabelText("Lien de la vidéo à analyser"), {
      target: { value: "https://youtu.be/dQw4w9WgXcQ https://www.youtube.com/shorts/omQ6RQwV_vo" },
    });
    fireEvent.click(getByRole("button", { name: "Lancer l’analyse" }));
    fireEvent.click(getByRole("button", { name: "Ouvrir le menu" }));

    expect(getAllByRole("button", { name: /Nouvelle vidéo YouTube/ })).toHaveLength(2);
  });

  it("recherche une analyse dans le menu et affiche un état vide", () => {
    const { getByLabelText, getByRole, queryByRole } = render(<Index />);

    fireEvent.click(getByRole("button", { name: "Ouvrir le menu" }));
    expect(getByRole("heading", { name: "Analyses récentes" })).toBeInTheDocument();
    fireEvent.click(getByRole("button", { name: "Rechercher" }));

    fireEvent.change(getByLabelText("Rechercher une analyse"), { target: { value: "direct" } });
    expect(getByRole("button", { name: /Le direct de la semaine/ })).toBeInTheDocument();
    expect(queryByRole("button", { name: /Le Grand Débat avec/ })).not.toBeInTheDocument();

    fireEvent.change(getByLabelText("Rechercher une analyse"), { target: { value: "introuvable" } });
    expect(getByRole("button", { name: "Effacer la recherche" })).toBeInTheDocument();
  });

  it("ouvre un nouvel espace avec le raccourci clavier affiché", () => {
    const { getByRole } = render(<Index />);

    fireEvent.click(getByRole("button", { name: "Ouvrir le menu" }));
    fireEvent.keyDown(window, { key: "k", metaKey: true });

    expect(getByRole("dialog", { name: "Nouvelle analyse" })).toBeInTheDocument();
  });

  it("ouvre une nouvelle analyse avec le plus de l’en-tête", () => {
    const { getAllByRole, getByRole } = render(<Index />);

    fireEvent.click(getAllByRole("button", { name: "Nouvelle analyse" })[0]!);

    expect(getByRole("dialog", { name: "Nouvelle analyse" })).toBeInTheDocument();
  });
});
