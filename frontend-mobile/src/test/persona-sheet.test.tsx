import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PersonaSheet } from "@/components/dashboard/PsychologistResults";
import type { Persona } from "@/data/demo";

const persona: Persona = {
  id: "test-persona",
  name: "Alex",
  age: 38,
  job: "Artisan",
  image: null,
  audienceShare: 45,
  dominantEmotion: "Confusion",
  fear: "Ne pas être entendu",
  desire: "Retrouver de la clarté",
  fears: ["Ne pas être entendu"],
  desires: ["Retrouver de la clarté"],
  frustrations: ["Les réponses restent abstraites"],
  buyingTriggers: ["Une preuve concrète"],
  turnOffs: ["Une promesse sans preuve"],
  objection: "Comment vérifier que cela fonctionne ?",
  message: "Voici les faits, les étapes et la preuve attendue.",
};

describe("Fiche persona", () => {
  it("ouvre la lecture complète et peut être fermée", () => {
    const onClose = vi.fn();
    const { getByRole, getByText } = render(<PersonaSheet persona={persona} onClose={onClose} />);

    expect(getByRole("dialog")).toBeInTheDocument();
    expect(getByText("Voici les faits, les étapes et la preuve attendue.")).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: "Fermer" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
