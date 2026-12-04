import { describe, expect, it } from "vitest";

import { getMorphFrame, MORPH_DURATION_MS, MORPH_HOLD_MS } from "@/components/dashboard/DigitalMorph";

const step = MORPH_HOLD_MS + MORPH_DURATION_MS;

describe("Animation numérique de la page de garde", () => {
  it("commence par le cerveau puis enchaîne le visage d’homme", () => {
    expect(getMorphFrame(0)).toEqual({ from: "brain", to: "man", progress: 0 });
    expect(getMorphFrame(step).from).toBe("man");
    expect(getMorphFrame(step).to).toBe("woman");
  });

  it("fait suivre le visage de femme puis revient au cerveau", () => {
    expect(getMorphFrame(step * 2).from).toBe("woman");
    expect(getMorphFrame(step * 2).to).toBe("brain");
    expect(getMorphFrame(step * 3)).toEqual({ from: "brain", to: "man", progress: 0 });
  });

  it("termine chaque transformation avant de changer d’étape", () => {
    expect(getMorphFrame(MORPH_HOLD_MS + MORPH_DURATION_MS / 2).progress).toBe(0.5);
    expect(getMorphFrame(step - 1).progress).toBeGreaterThan(0.99);
  });
});
