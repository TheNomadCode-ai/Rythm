import Link from "next/link";
import { NavBar } from "@/components/nav-bar";
import { searchCatalog } from "@/lib/music";
import { importAlbumAction, importTrackAction } from "@/lib/actions";
import { CoverImage } from "@/components/cover-image";
import { prisma } from "@/lib/prisma";
import { LiveSearchInput } from "@/components/live-search-input";

const errorMap: Record<string, string> = {
  invalid_track_payload: "Could not import that track. Try another result.",
  invalid_album_payload: "Could not import that album. Try another result.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const errorMessage = params.error ? errorMap[params.error] : undefined;
  const result = query ? await searchCatalog(query) : { tracks: [], albums: [] };
  const [communitySongs, communityAlbums] = await Promise.all([
    prisma.song.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        artist: true,
        album: true,
        _count: {
          select: {
            ratings: true,
          },
        },
      },
    }),
    prisma.album.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        artist: true,
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    }),
  ]);

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold">Search music</h1>
        <p className="mt-2 text-sm text-black/70">Import tracks and albums into the community catalog, then rate and review them.</p>

        <LiveSearchInput initialQuery={query} />

        {errorMessage ? <p className="mt-3 text-sm text-red-600">{errorMessage}</p> : null}

        {query ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-black/10 bg-background p-4">
              <h2 className="text-lg font-semibold">Tracks ({result.tracks.length})</h2>
              <div className="mt-4 space-y-4">
                {result.tracks.map((track) => (
                  <article key={`${track.provider}-${track.externalId}`} className="rounded-lg border border-black/10 p-3">
                    <div className="flex gap-3">
                      <CoverImage src={track.artworkUrl} alt={track.title} size={72} />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold">{track.title}</h3>
                        <p className="truncate text-sm text-black/70">{track.artistName}</p>
                        {track.albumTitle ? <p className="truncate text-xs text-black/60">{track.albumTitle}</p> : null}
                        <p className="mt-1 text-xs text-black/60">Source: {track.provider}</p>
                      </div>
                    </div>

                    <form action={importTrackAction} className="mt-3 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="provider" value={track.provider} />
                      <input type="hidden" name="externalId" value={track.externalId} />
                      <input type="hidden" name="title" value={track.title} />
                      <input type="hidden" name="artistName" value={track.artistName} />
                      <input type="hidden" name="albumTitle" value={track.albumTitle ?? ""} />
                      <input type="hidden" name="artworkUrl" value={track.artworkUrl ?? ""} />
                      <input type="hidden" name="previewUrl" value={track.previewUrl ?? ""} />
                      <input type="hidden" name="releaseDate" value={track.releaseDate ?? ""} />
                      <input type="hidden" name="durationMs" value={track.durationMs ?? ""} />
                      <input type="hidden" name="externalUrl" value={track.externalUrl ?? ""} />
                      <button type="submit" className="rounded-md border border-black/10 px-3 py-1.5 text-xs font-medium hover:bg-black/5">
                        Import track
                      </button>
                      {track.previewUrl ? (
                        <audio controls preload="none" src={track.previewUrl} className="h-8 w-full max-w-[220px]">
                          <track kind="captions" />
                        </audio>
                      ) : null}
                    </form>
                  </article>
                ))}

                {result.tracks.length === 0 ? <p className="text-sm text-black/70">No tracks found.</p> : null}
              </div>
            </section>

            <section className="rounded-xl border border-black/10 bg-background p-4">
              <h2 className="text-lg font-semibold">Albums ({result.albums.length})</h2>
              <div className="mt-4 space-y-4">
                {result.albums.map((album) => (
                  <article key={`${album.provider}-${album.externalId}`} className="rounded-lg border border-black/10 p-3">
                    <div className="flex gap-3">
                      <CoverImage src={album.artworkUrl} alt={album.title} size={72} />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold">{album.title}</h3>
                        <p className="truncate text-sm text-black/70">{album.artistName}</p>
                        <p className="mt-1 text-xs text-black/60">Source: {album.provider}</p>
                      </div>
                    </div>

                    <form action={importAlbumAction} className="mt-3 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="provider" value={album.provider} />
                      <input type="hidden" name="externalId" value={album.externalId} />
                      <input type="hidden" name="title" value={album.title} />
                      <input type="hidden" name="artistName" value={album.artistName} />
                      <input type="hidden" name="artworkUrl" value={album.artworkUrl ?? ""} />
                      <input type="hidden" name="releaseDate" value={album.releaseDate ?? ""} />
                      <input type="hidden" name="externalUrl" value={album.externalUrl ?? ""} />
                      <button type="submit" className="rounded-md border border-black/10 px-3 py-1.5 text-xs font-medium hover:bg-black/5">
                        Import album
                      </button>
                      {album.externalUrl ? (
                        <Link href={album.externalUrl} target="_blank" className="text-xs font-medium text-black/70 hover:underline">
                          Open source
                        </Link>
                      ) : null}
                    </form>
                  </article>
                ))}

                {result.albums.length === 0 ? <p className="text-sm text-black/70">No albums found.</p> : null}
              </div>
            </section>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-black/10 bg-background p-6">
              <h2 className="text-lg font-semibold">Popular tracks in the community</h2>
              <p className="mt-1 text-sm text-black/70">Results also appear live while you type above.</p>
              <div className="mt-4 space-y-3">
                {communitySongs.map((song) => (
                  <Link
                    key={song.id}
                    href={`/songs/${song.id}`}
                    className="flex items-center justify-between border border-black/10 px-3 py-2 hover:bg-black/5"
                  >
                    <span className="truncate text-sm">
                      {song.title} · {song.artist.name}
                    </span>
                    <span className="text-xs text-black/60">{song._count.ratings} ratings</span>
                  </Link>
                ))}
                {communitySongs.length === 0 ? <p className="text-sm text-black/70">No tracks imported yet.</p> : null}
              </div>
            </section>

            <section className="rounded-xl border border-black/10 bg-background p-6">
              <h2 className="text-lg font-semibold">Popular albums in the community</h2>
              <p className="mt-1 text-sm text-black/70">Start typing to instantly filter by any artist, album, or song.</p>
              <div className="mt-4 space-y-3">
                {communityAlbums.map((album) => (
                  <Link
                    key={album.id}
                    href={`/albums/${album.id}`}
                    className="flex items-center justify-between border border-black/10 px-3 py-2 hover:bg-black/5"
                  >
                    <span className="truncate text-sm">
                      {album.title} · {album.artist.name}
                    </span>
                    <span className="text-xs text-black/60">{album._count.reviews} reviews</span>
                  </Link>
                ))}
                {communityAlbums.length === 0 ? <p className="text-sm text-black/70">No albums imported yet.</p> : null}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
