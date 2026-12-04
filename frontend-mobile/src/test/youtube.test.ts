import { describe, expect, it } from "vitest";
import { parseYouTubeUrl, parseYouTubeUrls } from "@/lib/youtube";

describe("Liens de vidéos YouTube", () => {
  it("reconnaît les formats watch, Shorts et youtu.be et les normalise", () => {
    expect(parseYouTubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.toString()).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(parseYouTubeUrl("https://www.youtube.com/shorts/omQ6RQwV_vo")?.toString()).toBe("https://www.youtube.com/watch?v=omQ6RQwV_vo");
    expect(parseYouTubeUrl("https://youtu.be/dQw4w9WgXcQ?t=42")?.toString()).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  });

  it("accepte une adresse YouTube sans protocole saisi", () => {
    expect(parseYouTubeUrl("www.youtube.com/watch?v=dQw4w9WgXcQ")?.toString()).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  });

  it("refuse une chaîne YouTube qui ne désigne pas une vidéo", () => {
    expect(parseYouTubeUrl("https://www.youtube.com/@Gabriel")).toBeNull();
  });

  it("refuse un domaine différent même s’il contient le mot youtube", () => {
    expect(parseYouTubeUrl("https://youtube.com.example.org/watch?v=dQw4w9WgXcQ")).toBeNull();
  });

  it("sépare plusieurs liens et supprime les doublons", () => {
    expect(parseYouTubeUrls("youtu.be/dQw4w9WgXcQ, https://www.youtube.com/watch?v=dQw4w9WgXcQ https://www.youtube.com/shorts/omQ6RQwV_vo")).toEqual({
      urls: ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=omQ6RQwV_vo"],
      invalid: [],
    });
  });
});
