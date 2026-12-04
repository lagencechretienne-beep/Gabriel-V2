const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function parseYouTubeUrl(value: string) {
  try {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "https:") return null;

    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    const pathParts = parsed.pathname.split("/").filter(Boolean);
    let videoId: string | null | undefined;

    if (hostname === "youtu.be") {
      videoId = pathParts[0];
    } else if (hostname === "youtube.com" || hostname.endsWith(".youtube.com")) {
      const section = pathParts[0]?.toLowerCase();
      if (section === "watch" && pathParts.length === 1) {
        videoId = parsed.searchParams.get("v");
      } else if (section === "shorts" || section === "embed" || section === "live") {
        videoId = pathParts[1];
      }
    } else {
      return null;
    }

    if (!videoId || !YOUTUBE_VIDEO_ID.test(videoId)) return null;
    return new URL(`https://www.youtube.com/watch?v=${videoId}`);
  } catch {
    return null;
  }
}

export function parseYouTubeUrls(value: string) {
  const urls: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const candidate of value.split(/[\s,;]+/).filter(Boolean)) {
    const parsed = parseYouTubeUrl(candidate);
    if (!parsed) {
      invalid.push(candidate);
      continue;
    }

    const normalized = parsed.toString();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      urls.push(normalized);
    }
  }

  return { urls, invalid };
}
