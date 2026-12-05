import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { emotionPortrait } from "@/data/portraits";
import { ArcGauge, FineRings } from "@/components/immersive/Immersive";

describe("Direction immersive", () => {
  it("donne le visage de l’émotion dominante, jamais celui d’un persona déjà affiché, jamais au hasard", () => {
    expect(emotionPortrait("Espoir", [])).toBe("/static/images/portraits/portrait-04-espoir.webp");
    const other = emotionPortrait("Espoir", ["/static/images/portraits/portrait-04-espoir.webp"]);
    expect(other).not.toContain("espoir");
    expect(other).toMatch(/portrait-0\d-/);
    expect(emotionPortrait("Émotion inconnue", [])).toBeNull();
  });

  it("annonce les chiffres des cercles et de la jauge aux lecteurs d’écran", () => {
    render(<><ArcGauge value={90} label="Confiance" /><FineRings label="Émotions" items={[{ label: "Espoir", value: 42, ink: "red" }, { label: "Peur", value: 20, ink: "blue" }]} /></>);
    expect(screen.getByRole("img", { name: "Confiance : 90 %" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Émotions" })).toBeInTheDocument();
  });
});
