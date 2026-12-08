import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFPage, rgb, type Color } from "pdf-lib";
import type { AnalysisData } from "@/data/analysis-data";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 44;
const BOTTOM = 58;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

// Déclinaison RVB des jetons Gabriel pour le moteur PDF.
const COLORS = {
  ink: rgb(0.09, 0.1, 0.09),
  muted: rgb(0.43, 0.45, 0.43),
  mint: rgb(0.263, 0.851, 0.541),
  mintSoft: rgb(0.925, 0.975, 0.94),
  surface: rgb(0.955, 0.958, 0.948),
  line: rgb(0.885, 0.89, 0.875),
  white: rgb(1, 1, 1),
};

type FontAssets = { regular: Uint8Array; bold: Uint8Array };
type TextOptions = { x?: number; width?: number; size?: number; font?: PDFFont; color?: Color; lineHeight?: number };

function clean(value: string) {
  return value.replace(/\*/g, "").trim();
}

function drawRoundedRect(page: PDFPage, x: number, y: number, width: number, height: number, radius: number, color: Color) {
  const r = Math.min(radius, width / 2, height / 2);
  page.drawRectangle({ x: x + r, y, width: width - 2 * r, height, color });
  page.drawRectangle({ x, y: y + r, width, height: height - 2 * r, color });
  page.drawEllipse({ x: x + r, y: y + r, xScale: r, yScale: r, color });
  page.drawEllipse({ x: x + width - r, y: y + r, xScale: r, yScale: r, color });
  page.drawEllipse({ x: x + r, y: y + height - r, xScale: r, yScale: r, color });
  page.drawEllipse({ x: x + width - r, y: y + height - r, xScale: r, yScale: r, color });
}

function wrapText(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  for (const paragraph of clean(text).split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(candidate, size) > width) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
  }
  return lines.length > 0 ? lines : [""];
}

class ReportBuilder {
  private page: PDFPage | null = null;
  private y = PAGE_HEIGHT;
  private section = "Analyse d’audience";

  constructor(private readonly doc: PDFDocument, private readonly regular: PDFFont, private readonly bold: PDFFont) {}

  private currentPage() {
    if (!this.page) throw new Error("Une page PDF doit être créée avant le contenu.");
    return this.page;
  }

  addPage(section = this.section) {
    this.section = section;
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: COLORS.white });
    this.page.drawText("Gabriel", { x: MARGIN, y: PAGE_HEIGHT - 45, size: 13, font: this.bold, color: COLORS.ink });
    const sectionWidth = this.regular.widthOfTextAtSize(section, 8.5);
    this.page.drawText(section, { x: PAGE_WIDTH - MARGIN - sectionWidth, y: PAGE_HEIGHT - 43, size: 8.5, font: this.regular, color: COLORS.muted });
    this.page.drawRectangle({ x: MARGIN, y: PAGE_HEIGHT - 61, width: 28, height: 3, color: COLORS.mint });
    this.page.drawRectangle({ x: MARGIN + 32, y: PAGE_HEIGHT - 60, width: CONTENT_WIDTH - 32, height: 1, color: COLORS.line });
    this.y = PAGE_HEIGHT - 88;
  }

  private ensure(height: number) {
    if (this.y - height < BOTTOM) this.addPage();
  }

  space(height: number) {
    this.y -= height;
  }

  title(text: string, size = 24) {
    const lines = wrapText(text, this.bold, size, CONTENT_WIDTH);
    this.ensure(lines.length * size * 1.2 + 16);
    for (const line of lines) {
      this.currentPage().drawText(line, { x: MARGIN, y: this.y - size, size, font: this.bold, color: COLORS.ink });
      this.y -= size * 1.18;
    }
    this.y -= 14;
  }

  heading(text: string) {
    this.ensure(40);
    this.currentPage().drawText(text, { x: MARGIN, y: this.y - 15, size: 15, font: this.bold, color: COLORS.ink });
    this.y -= 30;
  }

  subheading(text: string) {
    this.ensure(28);
    this.currentPage().drawText(text, { x: MARGIN, y: this.y - 11, size: 10.5, font: this.bold, color: COLORS.ink });
    this.y -= 22;
  }

  paragraph(text: string, options: TextOptions = {}) {
    const x = options.x ?? MARGIN;
    const width = options.width ?? CONTENT_WIDTH;
    const size = options.size ?? 10;
    const font = options.font ?? this.regular;
    const color = options.color ?? COLORS.muted;
    const lineHeight = options.lineHeight ?? size * 1.45;
    const lines = wrapText(text, font, size, width);
    for (const line of lines) {
      this.ensure(lineHeight);
      this.currentPage().drawText(line, { x, y: this.y - size, size, font, color });
      this.y -= lineHeight;
    }
  }

  callout(label: string, text: string, mint = false) {
    const lines = wrapText(text, this.regular, 10, CONTENT_WIDTH - 30);
    const height = lines.length * 14.5 + 45;
    this.ensure(height + 14);
    const bottom = this.y - height;
    drawRoundedRect(this.currentPage(), MARGIN, bottom, CONTENT_WIDTH, height, 13, mint ? COLORS.mintSoft : COLORS.surface);
    this.currentPage().drawText(label, { x: MARGIN + 15, y: this.y - 20, size: 9.5, font: this.bold, color: COLORS.ink });
    lines.forEach((line, index) => {
      this.currentPage().drawText(line, { x: MARGIN + 15, y: this.y - 39 - index * 14.5, size: 10, font: this.regular, color: COLORS.muted });
    });
    this.y = bottom - 13;
  }

  bullet(text: string) {
    this.ensure(18);
    this.currentPage().drawEllipse({ x: MARGIN + 3, y: this.y - 8, xScale: 2.5, yScale: 2.5, color: COLORS.mint });
    this.paragraph(text, { x: MARGIN + 15, width: CONTENT_WIDTH - 15 });
    this.y -= 5;
  }

  metricBar(label: string, value: number, display = `${value.toLocaleString("fr-FR")} %`, mint = false) {
    this.ensure(36);
    this.currentPage().drawText(label, { x: MARGIN, y: this.y - 10, size: 10, font: this.regular, color: COLORS.ink });
    const valueWidth = this.bold.widthOfTextAtSize(display, 10);
    this.currentPage().drawText(display, { x: PAGE_WIDTH - MARGIN - valueWidth, y: this.y - 10, size: 10, font: this.bold, color: COLORS.ink });
    drawRoundedRect(this.currentPage(), MARGIN, this.y - 27, CONTENT_WIDTH, 6, 3, COLORS.surface);
    const fillWidth = Math.max(6, CONTENT_WIDTH * Math.max(0, Math.min(100, value)) / 100);
    drawRoundedRect(this.currentPage(), MARGIN, this.y - 27, fillWidth, 6, 3, mint ? COLORS.mint : COLORS.ink);
    this.y -= 35;
  }

  comment(index: number, text: string, author: string, likes: number) {
    const lines = wrapText(text, this.regular, 10, CONTENT_WIDTH - 58);
    const height = lines.length * 14.5 + 43;
    this.ensure(height + 10);
    const bottom = this.y - height;
    drawRoundedRect(this.currentPage(), MARGIN, bottom, CONTENT_WIDTH, height, 12, COLORS.surface);
    this.currentPage().drawText(String(index + 1).padStart(2, "0"), { x: MARGIN + 14, y: this.y - 21, size: 10, font: this.bold, color: COLORS.mint });
    lines.forEach((line, lineIndex) => {
      this.currentPage().drawText(line, { x: MARGIN + 46, y: this.y - 21 - lineIndex * 14.5, size: 10, font: this.regular, color: COLORS.ink });
    });
    this.currentPage().drawText(`${author} · ${likes.toLocaleString("fr-FR")} j’aime`, { x: MARGIN + 46, y: bottom + 12, size: 8.5, font: this.regular, color: COLORS.muted });
    this.y = bottom - 9;
  }

  divider() {
    this.ensure(22);
    this.currentPage().drawRectangle({ x: MARGIN, y: this.y - 8, width: CONTENT_WIDTH, height: 1, color: COLORS.line });
    this.y -= 22;
  }
}

function addList(builder: ReportBuilder, title: string, items: readonly string[]) {
  builder.subheading(title);
  if (items.length === 0) {
    builder.paragraph("Non précisé dans l’analyse.");
    builder.space(10);
    return;
  }
  items.forEach((item) => builder.bullet(item));
  builder.space(5);
}

export async function createAnalysisPdf(fonts: FontAssets, data: AnalysisData) {
  const { analysis, aspirations, audience, brief, chapters, currents, emotions, fears, frustrations, indicators, personas, tones, topComments, warnings, worldview } = data;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle("Gabriel — Analyse du Psychologue");
  doc.setSubject("Synthèse d’audience et personas");
  doc.setCreator("Gabriel");
  doc.setProducer("Gabriel");
  doc.setLanguage("fr-FR");
  doc.setCreationDate(new Date());
  doc.setModificationDate(new Date());

  const [regular, bold] = await Promise.all([
    doc.embedFont(fonts.regular, { subset: true }),
    doc.embedFont(fonts.bold, { subset: true }),
  ]);
  const builder = new ReportBuilder(doc, regular, bold);

  builder.addPage("Synthèse de l’audience");
  builder.paragraph("Rapport du Psychologue", { size: 10, font: bold, color: COLORS.mint });
  builder.space(10);
  builder.title(analysis.title, 22);
  builder.paragraph(`Synthèse et personas · ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date())}`, { size: 9 });
  builder.space(24);
  // Problème 4/30 : une analyse en mode dégradé le dit aussi dans le PDF.
  if (warnings.length) builder.callout("Analyse faite en mode dégradé", warnings.join(" "));
  brief.forEach((insight, index) => {
    builder.callout(["Qui sont-ils", "Insight principal", "Action recommandée"][index] ?? "Enseignement", insight, index === 2);
  });
  builder.space(8);
  builder.heading("Indicateurs d’analyse");
  indicators.forEach((indicator, index) => builder.metricBar(`${indicator.label} · ${indicator.detail}`, indicator.value, undefined, index === 0));

  builder.addPage("Émotions et tonalité");
  builder.title("Comprendre les réactions");
  builder.heading("Émotions dominantes");
  emotions.forEach((emotion, index) => builder.metricBar(emotion.label, emotion.value, undefined, index === 0));
  builder.space(8);
  builder.heading("Tonalité des commentaires");
  tones.forEach((tone, index) => builder.metricBar(tone.label, tone.value, undefined, index === 0));
  builder.space(8);
  builder.heading("Audience");
  if (audience) {
    builder.metricBar("Hommes", audience.men);
    builder.metricBar("Femmes", audience.women);
    if (audience.averageAge !== null) builder.metricBar("Âge moyen", audience.averageAge, `${audience.averageAge} ans`, true);
  } else {
    builder.paragraph("La répartition hommes et femmes n’est pas disponible pour cette analyse.");
  }

  builder.addPage("Motivations de l’audience");
  builder.title("Peurs, aspirations et besoins");
  addList(builder, "Leurs peurs", fears);
  addList(builder, "Leurs aspirations", aspirations);
  addList(builder, "Leurs frustrations", frustrations);
  builder.divider();
  builder.subheading("Leur vision du monde");
  builder.paragraph(worldview.vision);
  builder.space(18);
  builder.subheading("Leur besoin profond");
  builder.paragraph(worldview.need);

  // Problème 30 : courants de pensée et lecture guidée manquaient au PDF.
  if (currents.length) {
    builder.addPage("Courants de pensée");
    builder.title("Courants de pensée");
    builder.paragraph("Part des commentaires rattachés à chaque courant.", { size: 9 });
    builder.space(12);
    currents.forEach((current, index) => {
      builder.metricBar(current.name, current.pct, undefined, index === 0);
      if (current.thesis) builder.paragraph(current.thesis, { size: 9 });
      builder.space(6);
    });
  }

  chapters.forEach((chapter, index) => {
    if (index === 0) {
      builder.addPage("Lecture guidée");
      builder.title("Lecture guidée");
    }
    builder.subheading(chapter.title);
    if (chapter.interpretation) builder.paragraph(chapter.interpretation);
    if (chapter.observation) builder.paragraph(`Ce qu’on observe : ${chapter.observation}`, { size: 9 });
    if (chapter.implication) builder.callout("Ce que vous pouvez en faire", chapter.implication, true);
    builder.space(8);
  });

  [topComments.slice(0, 5), topComments.slice(5, 10)].forEach((comments, pageIndex) => {
    builder.addPage("Commentaires les plus aimés");
    builder.title(pageIndex === 0 ? "La voix de l’audience" : "Commentaires 6 à 10");
    comments.forEach((comment, index) => builder.comment(index + pageIndex * 5, comment.text, comment.author, comment.likes));
  });

  personas.forEach((persona) => {
    builder.addPage("Persona");
    builder.paragraph(`${persona.audienceShare} % · poids estimé`, { size: 10, font: bold, color: COLORS.mint });
    builder.space(10);
    builder.title(persona.name, 24);
    builder.paragraph(`${persona.age} ans · ${clean(persona.job)}`, { size: 10 });
    builder.space(16);
    builder.callout("Émotion dominante", clean(persona.dominantEmotion) || "Non précisée dans l’analyse.", true);
    addList(builder, "Peurs profondes", persona.fears);
    addList(builder, "Désirs cachés", persona.desires);
    addList(builder, "Frustrations", persona.frustrations);
    if (persona.buyingTriggers.length + persona.turnOffs.length > 3) {
      builder.addPage("Persona · suite");
      builder.title(persona.name, 20);
      builder.paragraph("Suite de la fiche persona", { size: 9 });
      builder.space(16);
    }
    addList(builder, "Ce qui le ferait adhérer ou acheter", persona.buyingTriggers);
    addList(builder, "Ce qui le ferait fuir", persona.turnOffs);
    builder.callout("Objection principale", clean(persona.objection) || "Non précisée dans l’analyse.");
    if (clean(persona.message)) builder.callout("Message à lui dire", clean(persona.message), true);
  });

  const pages = doc.getPages();
  pages.forEach((page, index) => {
    page.drawRectangle({ x: MARGIN, y: 39, width: CONTENT_WIDTH, height: 1, color: COLORS.line });
    page.drawText("Gabriel · Analyse du Psychologue", { x: MARGIN, y: 24, size: 8, font: regular, color: COLORS.muted });
    const pageLabel = `${index + 1} / ${pages.length}`;
    const labelWidth = regular.widthOfTextAtSize(pageLabel, 8);
    page.drawText(pageLabel, { x: PAGE_WIDTH - MARGIN - labelWidth, y: 24, size: 8, font: regular, color: COLORS.muted });
  });

  const bytes = await doc.save();
  return { bytes, pageCount: pages.length };
}
