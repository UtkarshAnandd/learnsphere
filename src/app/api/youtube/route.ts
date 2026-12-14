import { NextResponse, type NextRequest } from "next/server";
import { isoDurationToSec, parseYouTubeUrl, type YouTubeImport, type YouTubeVideo } from "@/lib/youtube";

// Server-side YouTube lookup, so the API key never reaches the browser.
// Quota cost: 1 unit per 50 playlist items + 1 unit per 50 videos (default quota is 10,000/day).

const API = "https://www.googleapis.com/youtube/v3";
const MAX_PAGES = 4; // up to 200 videos per playlist

async function yt<T>(path: string, params: Record<string, string>, key: string): Promise<T> {
  const qs = new URLSearchParams({ ...params, key });
  const res = await fetch(`${API}/${path}?${qs}`, { cache: "no-store" });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message ?? `YouTube API error ${res.status}`);
  return json as T;
}

interface ItemsResponse<T> {
  items: T[];
  nextPageToken?: string;
}

async function videoDetails(ids: string[], key: string) {
  const out = new Map<string, { title: string; durationSec: number | null; channel: string }>();
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const data = await yt<ItemsResponse<{ id: string; snippet: { title: string; channelTitle: string }; contentDetails: { duration: string } }>>(
      "videos",
      { part: "snippet,contentDetails", id: batch.join(","), maxResults: "50" },
      key,
    );
    for (const v of data.items) out.set(v.id, { title: v.snippet.title, channel: v.snippet.channelTitle, durationSec: isoDurationToSec(v.contentDetails.duration) });
  }
  return out;
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url") ?? "";
  const parsed = parseYouTubeUrl(url);
  if (!parsed) return NextResponse.json({ error: "Not a YouTube video or playlist link." }, { status: 400 });
  const key = process.env.YOUTUBE_API_KEY;

  try {
    // ----- Playlist -----
    // A watch link inside a playlist imports the whole playlist when we have a key,
    // otherwise it falls back to just that one video.
    if (parsed.playlistId && (key || !parsed.videoId)) {
      if (!key) throw new Error("Add YOUTUBE_API_KEY to .env.local to import playlists. Single video links work without it.");
      const meta = await yt<ItemsResponse<{ snippet: { title: string; channelTitle: string } }>>("playlists", { part: "snippet", id: parsed.playlistId }, key);
      if (!meta.items.length) throw new Error("Playlist not found. Is it public or unlisted?");

      const ids: string[] = [];
      let pageToken: string | undefined;
      for (let page = 0; page < MAX_PAGES; page++) {
        const data = await yt<ItemsResponse<{ contentDetails: { videoId: string } }>>(
          "playlistItems",
          { part: "contentDetails", playlistId: parsed.playlistId, maxResults: "50", ...(pageToken ? { pageToken } : {}) },
          key,
        );
        ids.push(...data.items.map((i) => i.contentDetails.videoId));
        pageToken = data.nextPageToken;
        if (!pageToken) break;
      }
      // videos.list only returns public/unlisted videos, which drops private & deleted ones for us.
      const details = await videoDetails(ids, key);
      const videos: YouTubeVideo[] = ids.filter((id) => details.has(id)).map((id) => ({ youtubeId: id, ...details.get(id)! }));
      const body: YouTubeImport = { kind: "playlist", title: meta.items[0].snippet.title, channel: meta.items[0].snippet.channelTitle, videos };
      return NextResponse.json(body, { headers: { "Cache-Control": "private, max-age=300" } });
    }

    // ----- Single video -----
    const id = parsed.videoId!;
    if (key) {
      const d = (await videoDetails([id], key)).get(id);
      if (!d) throw new Error("Video not found, or it's private.");
      return NextResponse.json({ kind: "video", title: d.title, channel: d.channel, videos: [{ youtubeId: id, title: d.title, durationSec: d.durationSec }], startSec: parsed.startSec ?? null });
    }
    // No API key: oEmbed gives title + channel (no duration), and needs no key.
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Video not found, or embedding is turned off for it.");
    const o = (await res.json()) as { title: string; author_name: string };
    return NextResponse.json({ kind: "video", title: o.title, channel: o.author_name, videos: [{ youtubeId: id, title: o.title, durationSec: null }], startSec: parsed.startSec ?? null });
  } catch (e) {
    const msg = (e as Error).message;
    const offline = /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/i.test(msg);
    return NextResponse.json({ error: offline ? "Couldn't reach YouTube. Check the server's internet connection." : msg }, { status: offline ? 502 : 422 });
  }
}
