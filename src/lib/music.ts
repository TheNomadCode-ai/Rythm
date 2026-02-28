export type SearchTrack = {
  provider: "spotify" | "itunes";
  externalId: string;
  title: string;
  artistName: string;
  albumTitle?: string;
  artworkUrl?: string;
  previewUrl?: string;
  releaseDate?: string;
  durationMs?: number;
  externalUrl?: string;
};

export type SearchAlbum = {
  provider: "spotify" | "itunes";
  externalId: string;
  title: string;
  artistName: string;
  artworkUrl?: string;
  releaseDate?: string;
  externalUrl?: string;
};

export type SearchCatalogResult = {
  tracks: SearchTrack[];
  albums: SearchAlbum[];
};

type SpotifyToken = {
  access_token: string;
  expires_in: number;
};

type SpotifyImage = {
  url: string;
};

type SpotifyArtist = {
  name: string;
};

type SpotifyTrackItem = {
  id: string;
  name: string;
  duration_ms?: number;
  preview_url?: string | null;
  external_urls?: { spotify?: string };
  artists?: SpotifyArtist[];
  album?: {
    name?: string;
    release_date?: string;
    images?: SpotifyImage[];
  };
};

type SpotifyAlbumItem = {
  id: string;
  name: string;
  release_date?: string;
  external_urls?: { spotify?: string };
  artists?: SpotifyArtist[];
  images?: SpotifyImage[];
};

type SpotifySearchResponse = {
  tracks?: { items?: SpotifyTrackItem[] };
  albums?: { items?: SpotifyAlbumItem[] };
};

type ITunesTrackItem = {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  trackViewUrl?: string;
};

type ITunesAlbumItem = {
  collectionId: number;
  collectionName: string;
  artistName: string;
  artworkUrl100?: string;
  releaseDate?: string;
  collectionViewUrl?: string;
};

type ITunesTrackResponse = {
  results?: ITunesTrackItem[];
};

type ITunesAlbumResponse = {
  results?: ITunesAlbumItem[];
};

let spotifyTokenCache: { token: string; expiresAt: number } | null = null;

async function getSpotifyToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return null;
  }

  if (spotifyTokenCache && spotifyTokenCache.expiresAt > Date.now() + 60_000) {
    return spotifyTokenCache.token;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as SpotifyToken;
  spotifyTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return data.access_token;
}

async function searchSpotify(query: string): Promise<SearchCatalogResult> {
  const token = await getSpotifyToken();
  if (!token) {
    return { tracks: [], albums: [] };
  }

  const url = new URL("https://api.spotify.com/v1/search");
  url.searchParams.set("q", query);
  url.searchParams.set("type", "track,album");
  url.searchParams.set("limit", "8");

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return { tracks: [], albums: [] };
  }

  const data = (await response.json()) as SpotifySearchResponse;

  const tracks: SearchTrack[] = (data.tracks?.items ?? []).map((track) => ({
    provider: "spotify",
    externalId: track.id,
    title: track.name,
    artistName: track.artists?.[0]?.name ?? "Unknown Artist",
    albumTitle: track.album?.name,
    artworkUrl: track.album?.images?.[1]?.url ?? track.album?.images?.[0]?.url,
    previewUrl: track.preview_url ?? undefined,
    releaseDate: track.album?.release_date,
    durationMs: track.duration_ms ?? undefined,
    externalUrl: track.external_urls?.spotify,
  }));

  const albums: SearchAlbum[] = (data.albums?.items ?? []).map((album) => ({
    provider: "spotify",
    externalId: album.id,
    title: album.name,
    artistName: album.artists?.[0]?.name ?? "Unknown Artist",
    artworkUrl: album.images?.[1]?.url ?? album.images?.[0]?.url,
    releaseDate: album.release_date,
    externalUrl: album.external_urls?.spotify,
  }));

  return { tracks, albums };
}

async function searchITunes(query: string): Promise<SearchCatalogResult> {
  const tracksUrl = new URL("https://itunes.apple.com/search");
  tracksUrl.searchParams.set("term", query);
  tracksUrl.searchParams.set("entity", "song");
  tracksUrl.searchParams.set("limit", "12");

  const albumsUrl = new URL("https://itunes.apple.com/search");
  albumsUrl.searchParams.set("term", query);
  albumsUrl.searchParams.set("entity", "album");
  albumsUrl.searchParams.set("limit", "8");

  const [tracksResponse, albumsResponse] = await Promise.all([
    fetch(tracksUrl.toString(), { cache: "no-store" }),
    fetch(albumsUrl.toString(), { cache: "no-store" }),
  ]);

  if (!tracksResponse.ok || !albumsResponse.ok) {
    return { tracks: [], albums: [] };
  }

  const tracksJson = (await tracksResponse.json()) as ITunesTrackResponse;
  const albumsJson = (await albumsResponse.json()) as ITunesAlbumResponse;

  const tracks: SearchTrack[] = (tracksJson.results ?? []).map((track) => ({
    provider: "itunes",
    externalId: String(track.trackId),
    title: track.trackName,
    artistName: track.artistName,
    albumTitle: track.collectionName,
    artworkUrl: track.artworkUrl100,
    previewUrl: track.previewUrl,
    releaseDate: track.releaseDate,
    durationMs: track.trackTimeMillis,
    externalUrl: track.trackViewUrl,
  }));

  const albums: SearchAlbum[] = (albumsJson.results ?? []).map((album) => ({
    provider: "itunes",
    externalId: String(album.collectionId),
    title: album.collectionName,
    artistName: album.artistName,
    artworkUrl: album.artworkUrl100,
    releaseDate: album.releaseDate,
    externalUrl: album.collectionViewUrl,
  }));

  return { tracks, albums };
}

function dedupeTracks(items: SearchTrack[]) {
  const map = new Map<string, SearchTrack>();
  for (const item of items) {
    const key = `${item.title.toLowerCase()}::${item.artistName.toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, item);
    }
  }

  return [...map.values()];
}

function dedupeAlbums(items: SearchAlbum[]) {
  const map = new Map<string, SearchAlbum>();
  for (const item of items) {
    const key = `${item.title.toLowerCase()}::${item.artistName.toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, item);
    }
  }

  return [...map.values()];
}

export async function searchCatalog(query: string): Promise<SearchCatalogResult> {
  const sanitized = query.trim();
  if (!sanitized) {
    return { tracks: [], albums: [] };
  }

  const [spotify, itunes] = await Promise.all([searchSpotify(sanitized), searchITunes(sanitized)]);

  return {
    tracks: dedupeTracks([...spotify.tracks, ...itunes.tracks]),
    albums: dedupeAlbums([...spotify.albums, ...itunes.albums]),
  };
}
