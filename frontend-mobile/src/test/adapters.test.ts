import { describe, expect, it } from "vitest";
import fixture from "./fixtures/analysis-reelle.json";
import { emotionKeyFromText, pickPortrait } from "@/data/portraits";
import { adaptAnalysis, adaptAudience, adaptEmotions, adaptHistory, adaptTones, cleanText, formatWhen } from "@/lib/adapters";

// Réponse réelle de /history/{id}/load (analyse « Le Grand Débat », 150 commentaires).
const data = adaptAnalysis(fixture.analysis_id, fixture.full_result as Record<string, unknown>);

describe("Adaptateurs : réponse réelle du back-end vers les écrans", () => {
  it("construit l’en-tête : titre, miniature de la vidéo et volumes", () => {
    expect(data.analysis.title).toContain("Le Grand Débat");
    expect(data.analysis.thumbnail).toBe("https://i.ytimg.com/vi/omQ6RQwV_vo/hqdefault.jpg");
    expect(data.analysis.commentsRead).toBe(150);
    expect(data.analysis.commentsAnalysed).toBe(40);
    expect(data.analysis.reliability).toBe("Modérément fiable");
  });

  it("retire la mise en forme des textes sans les modifier", () => {
    expect(cleanText("Un **mot** et *deux*")).toBe("Un mot et deux");
    for (const line of [...data.brief, ...data.fears, ...data.aspirations, ...data.frustrations]) expect(line).not.toContain("*");
  });

  it("reprend le résumé, les peurs, les aspirations et les frustrations réels", () => {
    expect(data.brief).toHaveLength(3);
    expect(data.fears).toHaveLength(4);
    expect(data.aspirations).toHaveLength(5);
    expect(data.frustrations).toHaveLength(5);
    expect(data.worldview.vision).toMatch(/révolutionnaire/);
    expect(data.worldview.need).toMatch(/reconnaissance/);
  });

  it("garde les 10 commentaires les plus likés dans l’ordre", () => {
    expect(data.topComments).toHaveLength(10);
    expect(data.topComments[0]?.likes).toBe(4550);
    const likes = data.topComments.map((c) => c.likes);
    expect([...likes].sort((a, b) => b - a)).toEqual(likes);
  });

  it("trie les émotions par part décroissante, avec libellés accentués et couleurs", () => {
    expect(data.emotions[0]).toMatchObject({ id: "confusion", label: "Confusion", value: 58.7 });
    expect(data.emotions.find((e) => e.id === "colere")?.label).toBe("Colère");
    expect(data.emotions.find((e) => e.id === "mefiance")?.label).toBe("Méfiance");
    expect(data.emotions.every((e) => e.color.length > 0)).toBe(true);
  });

  it("lit la tonalité et les trois indicateurs", () => {
    expect(data.tones.map((t) => t.value)).toEqual([20.7, 74, 5.3]);
    expect(data.indicators.map((i) => [i.id, i.value])).toEqual([["alignement", 55], ["authenticite", 77], ["engagement", 100]]);
  });

  it("adapte les personas sans photo fictive", () => {
    expect(data.personas).toHaveLength(2);
    const first = data.personas[0]!;
    expect(first.name).toMatch(/Gardiens/);
    expect(first.audienceShare).toBe(45);
    expect(first.image).toBe("/static/images/portraits/portrait-11-frustration.webp"); // émotion dominante : frustration
    expect(first.fear).toBe(first.fears[0]);
    expect(first.desire).toBe(first.desires[0]);
    expect(first.weightEstimated).toBe(true); // cluster_grounded vaut false dans cette analyse
  });

  it("estime hommes / femmes et âge moyen à partir des personas", () => {
    expect(data.audience).toEqual({ men: expect.any(Number), women: expect.any(Number), averageAge: 42 });
    expect((data.audience?.men ?? 0) + (data.audience?.women ?? 0)).toBe(100);
  });
});

describe("Adaptateurs : données absentes", () => {
  it("ne fabrique rien quand l’analyse est vide", () => {
    const empty = adaptAnalysis("x", {});
    expect(empty.brief).toEqual([]);
    expect(empty.personas).toEqual([]);
    expect(empty.emotions).toEqual([]);
    expect(empty.tones).toEqual([]);
    expect(empty.indicators).toEqual([]);
    expect(empty.audience).toBeNull();
    expect(empty.analysis.thumbnail).toBeNull();
  });

  it("ignore une répartition sans valeur", () => {
    expect(adaptEmotions({ joie: 0 })).toEqual([]);
    expect(adaptTones({ positive: 0, neutral: 0, negative: 0 })).toEqual([]);
    expect(adaptAudience([{ genre: "non précisé" }], [])).toBeNull();
  });

  it("ajoute à la lecture guidée les blocs absents du mobile (problème 29)", () => {
    const d = adaptAnalysis("x", {
      interpretation: { psychologique: { main_insight: "Ils doutent.", fears: ["être trahis"] }, socio_culturelle: { main_insight: "Un camp se forme." } },
      recommandations: { message_central: "Montrer des preuves.", promesse_authentique: "Rendre des comptes." },
      marketing: { angles_de_contenu: ["Les coulisses"], hooks_performants: ["Et si on vérifiait ?"] },
      identitaire: { recit_dominant: "Le peuple contre les élites." },
      marches_caches: { angle_differentiant: "Les déçus silencieux", segments_detectes: [{ segment: "Retraités", description: "inquiets" }] },
      transformation: { le_pont: { message_de_passage: "Je suis électeur déçu qui cherche à croire." } },
    });
    expect(d.chapters.map((c) => c.title)).toEqual(["Lecture psychologique", "Lecture socio-culturelle", "Ce qu’il faut retenir",
      "Marketing", "Cohérence et identité", "Marchés cachés", "Trajectoire"]);
    expect(d.chapters.find((c) => c.id === "marches_caches")?.observation).toBe("Retraités : inquiets");
    expect(adaptAnalysis("x", {}).chapters).toEqual([]);
  });

  it("transmet les avertissements de mode dégradé (problème 4)", () => {
    expect(adaptAnalysis("x", {}).warnings).toEqual([]);
    const d = adaptAnalysis("x", { meta: { avertissements: ["Bibliothèque de connaissances indisponible."] } });
    expect(d.warnings).toEqual(["Bibliothèque de connaissances indisponible."]);
  });

  it("n’invente pas de miniature sans identifiant de vidéo valide", () => {
    const d = adaptAnalysis("x", { top_comments: [{ text: "a", video_id: "pas-valide" }] });
    expect(d.analysis.thumbnail).toBeNull();
  });
});

describe("Historique", () => {
  const now = new Date("2026-11-23T10:00:00Z");
  it("formate la date en français (aujourd’hui, hier, date)", () => {
    expect(formatWhen("2026-11-23T08:30:00Z", now)).toMatch(/^Aujourd’hui, /);
    expect(formatWhen("2026-11-22T08:30:00Z", now)).toMatch(/^Hier, /);
    expect(formatWhen("2026-11-10T08:30:00Z", now)).toMatch(/nov/);
    expect(formatWhen(undefined, now)).toBe("");
  });

  it("transforme la liste du serveur", () => {
    const entries = adaptHistory(
      [{ analysis_id: "a1", title: "Vidéo A", source: "YouTube", nb_commentaires: 150, created_at: "2026-11-23T08:30:00Z", has_strategy: true },
       { analysis_id: "a2", nb_commentaires: 10 }],
      now,
    );
    expect(entries[0]).toMatchObject({ id: "a1", title: "Vidéo A", meta: "YouTube · 150 commentaires", status: "Stratégie prête" });
    expect(entries[1]).toMatchObject({ id: "a2", title: "Analyse sans titre", status: "Synthèse prête" });
  });
});

describe("Portraits des personas", () => {
  it("reconnaît l’émotion dominante dans le texte de l’analyse", () => {
    expect(emotionKeyFromText("Frustration (58%) teintée d’espoir (9%), un mélange de rage")).toBe("frustration");
    expect(emotionKeyFromText("Une profonde méfiance envers les médias")).toBe("mefiance");
    expect(emotionKeyFromText("Colère contenue")).toBe("colere");
    expect(emotionKeyFromText("")).toBeNull();
    expect(emotionKeyFromText("Aucune émotion nommée ici")).toBeNull();
  });

  it("ne donne jamais le même visage à deux personas d’une même analyse", () => {
    const taken = new Set<string>();
    const a = pickPortrait("Frustration forte", taken);
    const b = pickPortrait("Frustration diffuse", taken);
    expect(a).toBe("/static/images/portraits/portrait-11-frustration.webp");
    expect(b).not.toBe(a);
    expect(b).toMatch(/portrait-/);
  });

  it("ne choisit pas de visage au hasard quand l’émotion est inconnue", () => {
    expect(pickPortrait("Sans émotion identifiée", new Set())).toBeNull();
  });
});

describe("Courants de pensée et profil estimé", () => {
  it("reprend les courants mesurés par le serveur, triés, sans inventer de pourcentage", async () => {
    const { adaptCurrents, adaptProfile } = await import("@/lib/adapters");
    const currents = adaptCurrents({ courants: [
      { nom: "B", these: "t", philosophie: "p", orientation: "", pct: 12.5, nb_commentaires: 5, exemples: ["« vrai »"] },
      { nom: "A", pct: 40, nb_commentaires: 16 },
      { nom: "Sans pourcentage" },
    ] });
    expect(currents.map((c) => [c.name, c.pct])).toEqual([["A", 40], ["B", 12.5]]);
    expect(adaptCurrents(undefined)).toEqual([]);
    const profile = adaptProfile({ genre: { femmes: 70, hommes: 30 }, localisation: { pays: ["France"], villes_regions: ["Lyon"] }, metiers_probables: ["Cadres"], niveau_social_probable: "Moyen" });
    expect(profile).toMatchObject({ women: 70, men: 30, countries: ["France"], regions: ["Lyon"], jobs: ["Cadres"] });
    expect(adaptProfile({})).toBeNull();
  });

  it("donne une photo d’émotion au persona via son groupe mesuré, sans afficher une émotion inventée", async () => {
    const { adaptPersonas } = await import("@/lib/adapters");
    const [p, q] = adaptPersonas(
      [{ nom: "Avec groupe", cluster_source: "groupe 3" }, { nom: "Sans rien" }],
      [{ id: 3, emotion_dominante: "frustration" }],
      "admiration",
    );
    expect(p?.dominantEmotion).toBe("frustration");
    expect(p?.image).toContain("frustration");
    expect(q?.dominantEmotion).toBe("");
    expect(q?.image).toContain("admiration");
  });
});
