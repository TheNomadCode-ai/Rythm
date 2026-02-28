import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverImage } from "@/components/cover-image";
import { NavBar } from "@/components/nav-bar";
import { RatingStars } from "@/components/rating-stars";
import { getCurrentUser } from "@/lib/auth";
import { logListenAction, rateSongAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/format";

export default async function SongPage({
  params,
}: {
  params: Promise<{ songId: string }>;
}) {
  const { songId } = await params;
  const [song, user] = await Promise.all([
    prisma.song.findUnique({
      where: { id: songId },
      include: {
        artist: true,
        album: true,
        ratings: {
          orderBy: { createdAt: "desc" },
          include: { user: true },
        },
        _count: {
          select: {
            listens: true,
            ratings: true,
          },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!song) {
    notFound();
  }

  const yourRating =
    user ? song.ratings.find((item: (typeof song.ratings)[number]) => item.userId === user.id) : undefined;

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-black/10 bg-background p-5">
          <div className="flex flex-col gap-4 sm:flex-row">
            <CoverImage src={song.album?.imageUrl} alt={song.title} size={140} />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold">{song.title}</h1>
              <p className="mt-1 text-black/70">
                <span className="font-medium">{song.artist.name}</span>
                {song.album ? (
                  <>
                    {" · "}
                    <Link href={`/albums/${song.album.id}`} className="hover:underline">
                      {song.album.title}
                    </Link>
                  </>
                ) : null}
              </p>
              <p className="mt-3 text-sm text-black/70">
                {song._count.ratings} ratings · {song._count.listens} logged listens
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                {song.previewUrl ? (
                  <audio controls preload="none" src={song.previewUrl}>
                    <track kind="captions" />
                  </audio>
                ) : (
                  <p className="text-xs text-black/60">No preview snippet available for this track.</p>
                )}
                {song.externalUrl ? (
                  <Link href={song.externalUrl} target="_blank" className="text-sm font-medium hover:underline">
                    Open source link
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {user ? (
          <section className="mt-6 rounded-xl border border-black/10 bg-background p-5">
            <h2 className="text-lg font-semibold">Your activity</h2>
            <form action={rateSongAction} className="mt-3 space-y-3">
              <input type="hidden" name="songId" value={song.id} />
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Rating</span>
                <select
                  name="rating"
                  defaultValue={yourRating?.rating ?? ""}
                  required
                  className="w-full rounded-md border border-black/15 px-3 py-2 outline-none focus:border-black/40"
                >
                  <option value="" disabled>
                    Select a rating
                  </option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                    <option key={value} value={value}>
                      {value} / 10
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Note (optional)</span>
                <textarea
                  name="note"
                  defaultValue={yourRating?.note ?? ""}
                  rows={3}
                  maxLength={400}
                  className="w-full rounded-md border border-black/15 px-3 py-2 outline-none focus:border-black/40"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button type="submit" className="rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
                  Save rating
                </button>
              </div>
            </form>

            <form action={logListenAction} className="mt-3">
              <input type="hidden" name="songId" value={song.id} />
              <button type="submit" className="rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
                Log a listen
              </button>
            </form>
          </section>
        ) : (
          <section className="mt-6 rounded-xl border border-black/10 bg-background p-5 text-sm text-black/70">
            <Link href="/login" className="font-medium hover:underline">
              Log in
            </Link>{" "}
            to rate this song and log your listens.
          </section>
        )}

        <section className="mt-6 rounded-xl border border-black/10 bg-background p-5">
          <h2 className="text-lg font-semibold">Recent ratings</h2>
          <div className="mt-4 space-y-3">
            {song.ratings.map((rating: (typeof song.ratings)[number]) => (
              <article key={rating.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/u/${rating.user.username}`} className="text-sm font-semibold hover:underline">
                    @{rating.user.username}
                  </Link>
                  <span className="text-xs text-black/60">{timeAgo(rating.createdAt)}</span>
                </div>
                <div className="mt-2">
                  <RatingStars value={rating.rating} />
                </div>
                {rating.note ? <p className="mt-2 text-sm text-black/75">{rating.note}</p> : null}
              </article>
            ))}
            {song.ratings.length === 0 ? <p className="text-sm text-black/70">No ratings yet.</p> : null}
          </div>
        </section>
      </main>
    </div>
  );
}
