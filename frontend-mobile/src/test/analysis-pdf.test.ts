import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { createAnalysisPdf } from "@/lib/analysis-pdf";
import { personas, topComments } from "@/data/demo";
import { demoAnalysis } from "@/data/analysis-data";

describe("Export PDF de l’analyse", () => {
  const polices = async () => {
    const [regular, bold] = await Promise.all([
      readFile(resolve("public/fonts/DejaVuSans.ttf")),
      readFile(resolve("public/fonts/DejaVuSans-Bold.ttf")),
    ]);
    return { regular: Uint8Array.from(regular), bold: Uint8Array.from(bold) };
  };

  it("génère un rapport français de 8 pages avec la synthèse et les deux personas", async () => {
    const result = await createAnalysisPdf(await polices(), { ...demoAnalysis, currents: [], chapters: [] });
    const document = await PDFDocument.load(result.bytes);

    expect(result.pageCount).toBe(8);
    expect(document.getPageCount()).toBe(8);
    expect(document.getTitle()).toBe("Gabriel — Analyse du Psychologue");
    expect(document.getSubject()).toBe("Synthèse d’audience et personas");
    expect(result.bytes.length).toBeGreaterThan(10_000);
    expect(personas).toHaveLength(2);
    expect(topComments).toHaveLength(10);
  });

  it("ajoute les courants de pensée et la lecture guidée (problème 30)", async () => {
    const result = await createAnalysisPdf(await polices(), demoAnalysis);
    expect(demoAnalysis.currents.length).toBeGreaterThan(0);
    expect(demoAnalysis.chapters.length).toBeGreaterThan(0);
    expect(result.pageCount).toBeGreaterThanOrEqual(10);
  });
});
