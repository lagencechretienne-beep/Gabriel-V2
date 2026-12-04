import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BentoCard } from "@/components/dashboard/BentoCard";
import { App as Index } from "@/App";


function renderResults() {
  const utils = render(<Index />);
  fireEvent.change(utils.getByLabelText("Lien de la vidéo à analyser"), { target: { value: "https://www.youtube.com/watch?v=omQ6RQwV_vo" } });
  fireEvent.click(utils.getByRole("button", { name: "Lancer l’analyse" }));
  return utils;
}

describe("Arrondis des cartes et des contrôles", () => {
  it("donne aux cartes des angles arrondis de 22 px", () => {
    const { container } = render(<BentoCard>Contenu de carte</BentoCard>);
    const card = container.firstElementChild as HTMLElement;

    expect(card.className).toContain("rounded-[22px]");
    expect(card.className).not.toContain("rounded-none");
  });

  it("garde les actions fixes de la synthèse en pilules", () => {
    const { getByRole } = renderResults();

    expect(getByRole("button", { name: /Voir les chiffres/ }).className).toContain("rounded-full");
    fireEvent.click(getByRole("button", { name: /Voir les chiffres/ }));
    expect(getByRole("button", { name: /Voir les personas/ }).className).toContain("rounded-full");
    fireEvent.click(getByRole("button", { name: /Voir les personas/ }));
    expect(getByRole("button", { name: /Passer au Stratège/ }).className).toContain("rounded-full");
  });

  it("garde l’onglet Synthèse arrondi", () => {
    const { getByRole } = renderResults();

    expect(getByRole("tab", { name: "Synthèse" }).className).toContain("rounded-full");
  });
});
