// Helpers shared by the browser and the /api/youtube route.

export interface YouTubeVideo {
  youtubeId: string;
  title: string;
  durationSec: number | null;
}

export interface YouTubeImport {
  kind: "playlist" | "video";
  title: string;
  channel: string;
  videos: YouTubeVideo[];
}

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function parseYouTubeUrl(input: string): { videoId?: string; playlistId?: string; startSec?: number } | null {
  const raw = input.trim();
  if (!raw) return null;
  if (ID_RE.test(raw)) return { videoId: raw };
  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, "");
  if (!["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) return null;

  const playlistId = url.searchParams.get("list") ?? undefined;
  let videoId: string | undefined;
  if (host === "youtu.be") videoId = url.pathname.slice(1, 12);
  else if (url.searchParams.get("v")) videoId = url.searchParams.get("v")!;
  else {
    const m = url.pathname.match(/\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/);
    if (m) videoId = m[1];
  }
  if (videoId && !ID_RE.test(videoId)) videoId = undefined;
  const t = url.searchParams.get("t") ?? url.searchParams.get("start");
  const startSec = t ? parseTime(t) : undefined;
  if (!videoId && !playlistId) return null;
  // A watch URL inside a playlist: prefer the whole playlist.
  if (playlistId && url.pathname.startsWith("/playlist")) return { playlistId };
  return { videoId, playlistId, startSec };
}

function parseTime(t: string): number | undefined {
  if (/^\d+$/.test(t)) return Number(t);
  const m = t.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/);
  if (!m) return undefined;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/** ISO-8601 duration (PT1H2M3S) to seconds */
export function isoDurationToSec(iso: string | undefined): number | null {
  if (!iso) return null;
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return null;
  return Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0);
}

export function thumbUrl(id: string, quality: "mq" | "hq" = "mq") {
  return `https://i.ytimg.com/vi/${id}/${quality}default.jpg`;
}

export function formatDuration(sec: number | null | undefined): string {
  if (!sec) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  return `${m || 1}m`;
}
