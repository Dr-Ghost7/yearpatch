import { NextRequest, NextResponse } from "next/server";

const TIMEOUT_MS = 4500;

function ensureHttps(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("http://")) return `https://${trimmed.slice(7)}`;
  return null;
}

function dedupeHttps(urls: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  for (const u of urls) {
    const clean = ensureHttps(u);
    if (clean) seen.add(clean);
  }
  return Array.from(seen).slice(0, 4);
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

async function fetchAnimeCovers(title: string): Promise<string[]> {
  const data = (await fetchJson("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query:
        "query ($s: String) { Page(page: 1, perPage: 4) { media(search: $s, type: ANIME, isAdult: false) { coverImage { large medium } } } }",
      variables: { s: title },
    }),
  })) as {
    data?: {
      Page?: {
        media?: Array<{ coverImage?: { large?: string; medium?: string } }>;
      };
    };
  } | null;

  const list = data?.data?.Page?.media ?? [];
  return dedupeHttps(
    list.map((m) => m.coverImage?.large ?? m.coverImage?.medium)
  );
}

async function fetchBookCovers(title: string): Promise<string[]> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://openlibrary.org/search.json?q=${q}&limit=4&fields=cover_i`
  )) as {
    docs?: Array<{ cover_i?: number }>;
  } | null;

  const docs = data?.docs ?? [];
  return dedupeHttps(
    docs.map((d) =>
      d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null
    )
  );
}

async function fetchSeriesCovers(title: string): Promise<string[]> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://api.tvmaze.com/search/shows?q=${q}`
  )) as Array<{ show?: { image?: { medium?: string; original?: string } } }> | null;

  if (!Array.isArray(data)) return [];
  return dedupeHttps(
    data.slice(0, 4).map((item) => item.show?.image?.medium ?? item.show?.image?.original)
  );
}

async function fetchImdbPosters(title: string): Promise<string[]> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://v3.sg.media-imdb.com/suggestion/x/${q}.json`
  )) as {
    d?: Array<{ i?: { imageUrl?: string } }>;
  } | null;

  const rows = data?.d ?? [];
  return dedupeHttps(
    rows
      .slice(0, 5)
      .map((r) => r.i?.imageUrl?.replace("._V1_.jpg", "._V1_UX360_.jpg"))
  );
}

async function fetchGameCovers(title: string): Promise<string[]> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://store.steampowered.com/api/storesearch/?term=${q}&l=english&cc=US`
  )) as {
    items?: Array<{ tiny_image?: string }>;
  } | null;

  const items = data?.items ?? [];
  return dedupeHttps(items.slice(0, 4).map((i) => i.tiny_image));
}

async function fetchPodcastArtwork(title: string): Promise<string[]> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://itunes.apple.com/search?term=${q}&media=podcast&explicit=No&limit=4`
  )) as {
    results?: Array<{ artworkUrl100?: string }>;
  } | null;

  const rows = data?.results ?? [];
  return dedupeHttps(
    rows.map((r) => r.artworkUrl100?.replace("100x100bb", "300x300bb"))
  );
}

async function fetchWikipediaThumbs(title: string): Promise<string[]> {
  const q = encodeURIComponent(title);
  const data = (await fetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${q}&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=320&format=json&origin=*`
  )) as {
    query?: { pages?: Record<string, { thumbnail?: { source?: string } }> };
  } | null;

  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  return dedupeHttps(pages.map((p) => p.thumbnail?.source));
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTitle = searchParams.get("title")?.trim() ?? "";
  const type = searchParams.get("type")?.trim() ?? "other";

  if (rawTitle.length < 2) {
    return NextResponse.json({ imageUrl: null, images: [] });
  }

  const title = rawTitle.slice(0, 120);
  let images: string[] = [];

  try {
    if (type === "anime") {
      images = await fetchAnimeCovers(title);
    } else if (type === "book") {
      images = await fetchBookCovers(title);
    } else if (type === "series") {
      images = await fetchSeriesCovers(title);
      if (images.length === 0) images = await fetchImdbPosters(title);
    } else if (type === "movie") {
      images = await fetchImdbPosters(title);
    } else if (type === "game") {
      images = await fetchGameCovers(title);
    } else if (type === "podcast") {
      images = await fetchPodcastArtwork(title);
    }

    if (images.length === 0) {
      images = await fetchWikipediaThumbs(title);
    }
  } catch {
    images = [];
  }

  const imageUrl = images[0] ?? null;

  return NextResponse.json(
    { imageUrl, images },
    {
      headers: {
        "Cache-Control": imageUrl ? "public, max-age=86400" : "no-store",
      },
    }
  );
}
