import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverImage } from "@/components/cover-image";
import { NavBar } from "@/components/nav-bar";
import { RatingStars } from "@/components/rating-stars";
import { getCurrentUser } from "@/lib/auth";
import { reviewAlbumAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/format";

export default async function AlbumPage({
  params,
}: {
  params: Promise<{ albumId: string }>;
}) {
  const { albumId } = await params;
  const [album, user] = await Promise.all([
    prisma.album.findUnique({
      where: { id: albumId },
      include: {
        artist: true,
        songs: {
          orderBy: { createdAt: "asc" },
        },
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { user: true },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!album) {
    notFound();
  }

  const yourReview =
    user ? album.reviews.find((item: (typeof album.reviews)[number]) => item.userId === user.id) : undefined;

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-black/10 bg-background p-5">
          <div className="flex flex-col gap-4 sm:flex-row">
            <CoverImage src={album.imageUrl} alt={album.title} size={160} />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold">{album.title}</h1>
              <p className="mt-1 text-black/70">{album.artist.name}</p>
              {album.releaseDate ? (
                <p className="mt-1 text-sm text-black/60">Released {new Date(album.releaseDate).toLocaleDateString()}</p>
              ) : null}
              <p className="mt-3 text-sm text-black/70">
                {album.reviews.length} reviews · {album.songs.length} tracks imported
              </p>
            </div>
          </div>
        </section>

        {user ? (
          <section className="mt-6 rounded-xl border border-black/10 bg-background p-5">
            <h2 className="text-lg font-semibold">Your review</h2>
            <form action={reviewAlbumAction} className="mt-3 space-y-3">
              <input type="hidden" name="albumId" value={album.id} />

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Rating</span>
                <select
                  name="rating"
                  required
                  defaultValue={yourReview?.rating ?? ""}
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
                <span className="mb-1 block font-medium">Review</span>
                <textarea
                  name="body"
                  rows={5}
                  minLength={10}
                  maxLength={2000}
                  required
                  defaultValue={yourReview?.body ?? ""}
                  className="w-full rounded-md border border-black/15 px-3 py-2 outline-none focus:border-black/40"
                />
              </label>

              <button type="submit" className="rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
                Save review
              </button>
            </form>
          </section>
        ) : (
          <section className="mt-6 rounded-xl border border-black/10 bg-background p-5 text-sm text-black/70">
            <Link href="/login" className="font-medium hover:underline">
              Log in
            </Link>{" "}
            to write a review for this album.
          </section>
        )}

        <section className="mt-6 rounded-xl border border-black/10 bg-background p-5">
          <h2 className="text-lg font-semibold">Tracks</h2>
          <div className="mt-3 space-y-2">
            {album.songs.map((song: (typeof album.songs)[number]) => (
              <Link
                key={song.id}
                href={`/songs/${song.id}`}
                className="flex items-center justify-between rounded-md border border-black/10 px-3 py-2 text-sm hover:bg-black/5"
              >
                <span>{song.title}</span>
                <span className="text-black/60">Open</span>
              </Link>
            ))}
            {album.songs.length === 0 ? <p className="text-sm text-black/70">No tracks imported for this album yet.</p> : null}
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-black/10 bg-background p-5">
          <h2 className="text-lg font-semibold">Recent reviews</h2>
          <div className="mt-4 space-y-3">
            {album.reviews.map((review: (typeof album.reviews)[number]) => (
              <article key={review.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/u/${review.user.username}`} className="text-sm font-semibold hover:underline">
                    @{review.user.username}
                  </Link>
                  <span className="text-xs text-black/60">{timeAgo(review.createdAt)}</span>
                </div>
                <div className="mt-2">
                  <RatingStars value={review.rating} />
                </div>
                <p className="mt-2 text-sm text-black/75">{review.body}</p>
              </article>
            ))}
            {album.reviews.length === 0 ? <p className="text-sm text-black/70">No reviews yet.</p> : null}
          </div>
        </section>
      </main>
    </div>
  );
}
