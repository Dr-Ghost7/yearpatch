import { NextRequest, NextResponse } from "next/server";

const TIMEOUT_MS = 4500;

function ensureHttps(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("http://")) return `https://${trimmed.slice(7)}`;
  return null;
}

async function fetchJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      "User-Agent": "YearPatch/1.0",
      ...(init?.headers ?? {}),
    },
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  return res.json();
}

async function fetchAnimeCover(title: string): Promise<string | null> {
  const data = (await fetchJson("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query:
        "query ($s: String) { Media(search: $s, type: ANIME) { coverImage { large medium } } }",
      variables: { s: title },
    }),
  })) as {
    data?: { Media?: { coverImage?: { large?: string; medium?: string } } };
  } | null;

  return ensureHttps(
    data?.data?.Media?.coverImage?.large ?? data?.data?.Media?.coverImage?.medium
  );
}

async function fetchBookCover(title: string): Promise<string | null> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://openlibrary.org/search.json?title=${q}&limit=1&fields=cover_i`
  )) as {
    docs?: Array<{ cover_i?: number }>;
  } | null;
  const coverId = data?.docs?.[0]?.cover_i;
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null;
}

async function fetchSeriesCover(title: string): Promise<string | null> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://api.tvmaze.com/singlesearch/shows?q=${q}`
  )) as {
    image?: { medium?: string; original?: string };
  } | null;
  return ensureHttps(data?.image?.medium ?? data?.image?.original);
}

async function fetchImdbPoster(title: string): Promise<string | null> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://v3.sg.media-imdb.com/suggestion/x/${q}.json`
  )) as {
    d?: Array<{ i?: { imageUrl?: string } }>;
  } | null;
  const raw = data?.d?.[0]?.i?.imageUrl;
  if (!raw) return null;
  return ensureHttps(raw.replace("._V1_.jpg", "._V1_UX360_.jpg"));
}

async function fetchGameCover(title: string): Promise<string | null> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://store.steampowered.com/api/storesearch/?term=${q}&l=english&cc=US`
  )) as {
    items?: Array<{ tiny_image?: string }>;
  } | null;
  return ensureHttps(data?.items?.[0]?.tiny_image);
}

async function fetchPodcastArtwork(title: string): Promise<string | null> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://itunes.apple.com/search?term=${q}&media=podcast&limit=1`
  )) as {
    results?: Array<{ artworkUrl100?: string }>;
  } | null;
  const art = data?.results?.[0]?.artworkUrl100;
  return art ? ensureHttps(art.replace("100x100bb", "300x300bb")) : null;
}

async function fetchWikipediaThumb(title: string): Promise<string | null> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${q}&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=320&format=json&origin=*`
  )) as {
    query?: { pages?: Record<string, { thumbnail?: { source?: string } }> };
  } | null;
  const pages = data?.query?.pages;
  if (!pages) return null;
  const firstPage = Object.values(pages)[0];
  return ensureHttps(firstPage?.thumbnail?.source);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTitle = searchParams.get("title")?.trim() ?? "";
  const type = searchParams.get("type")?.trim() ?? "other";

  if (rawTitle.length < 2) {
    return NextResponse.json({ imageUrl: null });
  }

  const title = rawTitle.slice(0, 120);
  let imageUrl: string | null = null;

  try {
    if (type === "anime") {
      imageUrl = await fetchAnimeCover(title);
    } else if (type === "book") {
      imageUrl = await fetchBookCover(title);
    } else if (type === "series") {
      imageUrl = (await fetchSeriesCover(title)) ?? (await fetchImdbPoster(title));
    } else if (type === "movie") {
      imageUrl = await fetchImdbPoster(title);
    } else if (type === "game") {
      imageUrl = await fetchGameCover(title);
    } else if (type === "podcast") {
      imageUrl = await fetchPodcastArtwork(title);
    }

    if (!imageUrl) {
      imageUrl = await fetchWikipediaThumb(title);
    }
  } catch {
    imageUrl = null;
  }

  return NextResponse.json(
    { imageUrl },
    {
      headers: {
        "Cache-Control": imageUrl ? "public, max-age=86400" : "no-store",
      },
    }
  );
}
