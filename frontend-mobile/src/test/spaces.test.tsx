import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App as Index } from "@/App";
import { toSpaces } from "@/components/dashboard/Spaces";

describe("Espaces et Plus", () => {
  it("fait un espace par analyse, avec le nom du dossier s'il en a un vrai", () => {
    const spaces = toSpaces(
      [
        { folder_id: "f1", title: "Nouvelle analyse", analysis_id: "a1", strategy_id: "s1" },
        { folder_id: "f2", title: "Lancement printemps", analysis_id: "a2" },
        { folder_id: "f3", title: "Nouvelle analyse" },
        { folder_id: "f4", title: "Vieux projet", analysis_id: "a3", status: "archived" },
      ],
      [
        { id: "a1", title: "Le Grand Débat", meta: "", when: "Hier", status: "" },
        { id: "a2", title: "Vidéo printemps", meta: "", when: "Hier", status: "" },
        { id: "a3", title: "Vieille vidéo", meta: "", when: "Avant", status: "" },
        { id: "a9", title: "Sans dossier", meta: "", when: "Avant", status: "Stratégie prête" },
      ],
    );
    expect(spaces.map((s) => s.title)).toEqual(["Le Grand Débat", "Lancement printemps", "Sans dossier"]);
    expect(spaces[0]!.stages).toEqual({ psychologue: true, stratege: true, createur: false });
    expect(spaces[2]!.folderId).toBeNull();
    expect(spaces[2]!.stages.stratege).toBe(true);
  });

  it("ouvre la page Espaces depuis la barre du bas, puis le détail d’un espace", () => {
    render(<Index />);
    fireEvent.click(screen.getByRole("button", { name: "Espaces" }));
    expect(screen.getByRole("heading", { name: "Espaces" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Rechercher un espace"), { target: { value: "introuvable" } });
    expect(screen.getByText("Aucun espace ne correspond.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Rechercher un espace"), { target: { value: "" } });

    fireEvent.click(screen.getAllByRole("button", { name: /Le Grand Débat/ })[0]!);
    expect(screen.getByText("Audience comprise")).toBeInTheDocument();
    expect(screen.getByText(/Prochaine étape|Projet complet/)).toBeInTheDocument();
  });

  it("ouvre la page Plus avec le compte et le Créateur, sans lien vers l’ancienne version", () => {
    render(<Index />);
    fireEvent.click(screen.getByRole("button", { name: "Plus" }));
    expect(screen.getByRole("heading", { name: "Plus" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Toutes mes analyses/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Le Créateur/ })).toBeEnabled();
    expect(screen.queryByText(/Cross Analyses|version ordinateur/)).not.toBeInTheDocument();
  });
});
