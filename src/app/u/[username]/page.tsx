import Link from "next/link";
import { notFound } from "next/navigation";
import { NavBar } from "@/components/nav-bar";
import { CoverImage } from "@/components/cover-image";
import { RatingStars } from "@/components/rating-stars";
import { followAction } from "@/lib/actions";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/format";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [viewer, profile] = await Promise.all([
    getCurrentUser(),
    prisma.user.findUnique({
      where: { username },
      include: {
        _count: {
          select: {
            followers: true,
            following: true,
            songRatings: true,
            albumReviews: true,
          },
        },
        albumReviews: {
          orderBy: { createdAt: "desc" },
          take: 8,
          include: {
            album: {
              include: {
                artist: true,
              },
            },
          },
        },
        songRatings: {
          orderBy: { createdAt: "desc" },
          include: {
            song: {
              include: {
                artist: true,
                album: true,
              },
            },
          },
        },
      },
    }),
  ]);

  if (!profile) {
    notFound();
  }

  const isOwn = viewer?.id === profile.id;
  const isFollowing = viewer
    ? !!(await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: viewer.id,
            followingId: profile.id,
          },
        },
      }))
    : false;

  const artistStatsMap = new Map<string, { name: string; count: number }>();
  for (const rating of profile.songRatings) {
    const key = rating.song.artist.id;
    const current = artistStatsMap.get(key);
    if (!current) {
      artistStatsMap.set(key, { name: rating.song.artist.name, count: 1 });
    } else {
      artistStatsMap.set(key, { ...current, count: current.count + 1 });
    }
  }

  const favoriteArtists = [...artistStatsMap.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  const topAlbums = [...profile.albumReviews].sort((a, b) => b.rating - a.rating).slice(0, 5);

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-black/10 bg-background p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">@{profile.username}</h1>
              <p className="mt-1 text-sm text-black/70">{profile.bio ?? "Music lover building their taste map."}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-sm text-black/70">
                <span>{profile._count.followers} followers</span>
                <span>{profile._count.following} following</span>
                <span>{profile._count.songRatings} song ratings</span>
                <span>{profile._count.albumReviews} album reviews</span>
              </div>
            </div>

            {!isOwn && viewer ? (
              <form action={followAction}>
                <input type="hidden" name="userId" value={profile.id} />
                <button type="submit" className="rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
                  {isFollowing ? "Unfollow" : "Follow"}
                </button>
              </form>
            ) : null}
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-black/10 bg-background p-5">
            <h2 className="text-lg font-semibold">Top albums</h2>
            <div className="mt-4 space-y-3">
              {topAlbums.map((review) => (
                <article key={review.id} className="flex gap-3 rounded-lg border border-black/10 p-3">
                  <CoverImage src={review.album.imageUrl} alt={review.album.title} size={56} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/albums/${review.album.id}`} className="truncate text-sm font-semibold hover:underline">
                      {review.album.title}
                    </Link>
                    <p className="truncate text-xs text-black/70">{review.album.artist.name}</p>
                    <div className="mt-1">
                      <RatingStars value={review.rating} />
                    </div>
                  </div>
                </article>
              ))}
              {topAlbums.length === 0 ? <p className="text-sm text-black/70">No album reviews yet.</p> : null}
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-background p-5">
            <h2 className="text-lg font-semibold">Favorite artists</h2>
            <div className="mt-4 space-y-2">
              {favoriteArtists.map((artist) => (
                <div key={artist.name} className="flex items-center justify-between rounded-md border border-black/10 px-3 py-2 text-sm">
                  <span className="font-medium">{artist.name}</span>
                  <span className="text-black/60">{artist.count} ratings</span>
                </div>
              ))}
              {favoriteArtists.length === 0 ? <p className="text-sm text-black/70">No rated artists yet.</p> : null}
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-black/10 bg-background p-5">
          <h2 className="text-lg font-semibold">Recently reviewed</h2>
          <div className="mt-4 space-y-3">
            {profile.albumReviews.map((review: (typeof profile.albumReviews)[number]) => (
              <article key={review.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/albums/${review.album.id}`} className="text-sm font-semibold hover:underline">
                    {review.album.title} · {review.album.artist.name}
                  </Link>
                  <span className="text-xs text-black/60">{timeAgo(review.createdAt)}</span>
                </div>
                <div className="mt-2">
                  <RatingStars value={review.rating} />
                </div>
                <p className="mt-2 text-sm text-black/75">{review.body}</p>
              </article>
            ))}
            {profile.albumReviews.length === 0 ? <p className="text-sm text-black/70">No reviews posted yet.</p> : null}
          </div>
        </section>
      </main>
    </div>
  );
}
