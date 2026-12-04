import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WelcomeScreen } from "@/components/dashboard/WelcomeScreen";

describe("Zone de liens de la page de garde", () => {
  it("ajoute plusieurs vidéos puis transmet tous leurs liens au lancement", () => {
    const onAnalyze = vi.fn();
    const { getByLabelText, getByRole, getAllByRole } = render(<WelcomeScreen onAnalyze={onAnalyze} />);

    fireEvent.change(getByLabelText("Lien de la vidéo à analyser"), {
      target: { value: "https://youtu.be/dQw4w9WgXcQ, https://www.youtube.com/shorts/omQ6RQwV_vo" },
    });
    fireEvent.click(getByRole("button", { name: "Ajouter le lien à la liste" }));

    expect(getAllByRole("button", { name: /Retirer la vidéo/ })).toHaveLength(2);
    fireEvent.click(getByRole("button", { name: "Lancer l’analyse" }));

    expect(onAnalyze).toHaveBeenCalledWith([
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=omQ6RQwV_vo",
    ]);
  });

  it("conserve les liens valides mais bloque le lancement si un lien est invalide", () => {
    const onAnalyze = vi.fn();
    const { getByLabelText, getByRole } = render(<WelcomeScreen onAnalyze={onAnalyze} />);

    fireEvent.change(getByLabelText("Lien de la vidéo à analyser"), {
      target: { value: "https://youtu.be/dQw4w9WgXcQ https://example.com/video" },
    });
    fireEvent.click(getByRole("button", { name: "Lancer l’analyse" }));

    expect(getByRole("button", { name: "Retirer la vidéo dQw4w9WgXcQ" })).toBeInTheDocument();
    expect(getByRole("alert")).toHaveTextContent("Ce lien n’est pas reconnu");
    expect(onAnalyze).not.toHaveBeenCalled();
  });

  it("permet de retirer une vidéo avant le lancement", () => {
    const onAnalyze = vi.fn();
    const { getByLabelText, getByRole, queryByRole } = render(<WelcomeScreen onAnalyze={onAnalyze} />);

    fireEvent.change(getByLabelText("Lien de la vidéo à analyser"), { target: { value: "https://youtu.be/dQw4w9WgXcQ" } });
    fireEvent.click(getByRole("button", { name: "Ajouter le lien à la liste" }));
    fireEvent.click(getByRole("button", { name: "Retirer la vidéo dQw4w9WgXcQ" }));

    expect(queryByRole("button", { name: "Retirer la vidéo dQw4w9WgXcQ" })).not.toBeInTheDocument();
  });
});
