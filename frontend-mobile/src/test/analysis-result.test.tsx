import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TopCommentsCard } from "@/components/dashboard/PsychologistResults";
import { App as Index } from "@/App";


function renderResults() {
  const utils = render(<Index />);
  fireEvent.change(utils.getByLabelText("Lien de la vidéo à analyser"), { target: { value: "https://www.youtube.com/watch?v=omQ6RQwV_vo" } });
  fireEvent.click(utils.getByRole("button", { name: "Lancer l’analyse" }));
  return utils;
}

describe("Résultats réels du Psychologue", () => {
  it("affiche la miniature de la vidéo fournie", () => {
    const { getByRole } = renderResults();

    expect(getByRole("img", { name: "Miniature de la vidéo analysée" })).toHaveAttribute("src", "https://i.ytimg.com/vi/omQ6RQwV_vo/hqdefault.jpg");
  });

  it("rend les dix commentaires visibles dans l’ordre fourni", () => {
    const { getAllByRole, getByText } = render(<TopCommentsCard />);

    expect(getAllByRole("listitem")).toHaveLength(10);
    expect(getByText("@ClaudeFacultati")).toBeInTheDocument();
  });

  it("reprend les trois indicateurs et leurs scores exacts", () => {
    const { getByRole } = renderResults();
    fireEvent.click(getByRole("tab", { name: "Chiffres" }));

    expect(getByRole("meter", { name: "Alignement" })).toHaveAttribute("aria-valuenow", "55");
    expect(getByRole("meter", { name: "Authenticité" })).toHaveAttribute("aria-valuenow", "77");
    expect(getByRole("meter", { name: "Engagement" })).toHaveAttribute("aria-valuenow", "100");
  });
});
