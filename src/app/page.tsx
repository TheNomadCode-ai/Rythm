import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NavBar } from "@/components/nav-bar";
import { followAction } from "@/lib/actions";
import { RatingStars } from "@/components/rating-stars";
import { timeAgo } from "@/lib/format";

type FeedItem =
  | {
      type: "song-rating";
      id: string;
      createdAt: Date;
      username: string;
      songTitle: string;
      songId: string;
      artistName: string;
      rating: number;
      note?: string | null;
    }
  | {
      type: "album-review";
      id: string;
      createdAt: Date;
      username: string;
      albumTitle: string;
      albumId: string;
      artistName: string;
      rating: number;
      body: string;
    }
  | {
      type: "listen";
      id: string;
      createdAt: Date;
      username: string;
      songTitle: string;
      songId: string;
      artistName: string;
    };

function EmptyFeed() {
  return (
    <div className="rounded-xl border border-black/10 bg-background p-6">
      <h3 className="text-lg font-semibold">Your feed is empty</h3>
      <p className="mt-2 text-sm text-black/70">
        Follow people, search tracks, and start rating songs to bring your diary to life.
      </p>
      <Link href="/search" className="mt-4 inline-flex rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
        Search music
      </Link>
    </div>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    const recentReviews = await prisma.albumReview.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: true,
        album: {
          include: {
            artist: true,
          },
        },
      },
    });

    return (
      <div className="min-h-screen">
        <NavBar />
        <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
          <section className="rounded-2xl border border-black/10 bg-background p-8">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">A social diary for music lovers.</h1>
            <p className="mt-3 max-w-2xl text-sm text-black/70 sm:text-base">
              Rate songs, review albums, follow friends, and shape your public taste identity.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-md border border-black/10 px-4 py-2 text-sm font-semibold hover:bg-black/5">
                Create account
              </Link>
              <Link href="/login" className="rounded-md px-4 py-2 text-sm font-medium hover:bg-black/5">
                Log in
              </Link>
              <Link href="/search" className="rounded-md px-4 py-2 text-sm font-medium hover:bg-black/5">
                Explore catalog
              </Link>
            </div>
          </section>

          <section className="mt-8 rounded-xl border border-black/10 bg-background p-6">
            <h2 className="text-xl font-semibold">Recent community album reviews</h2>
            <div className="mt-4 space-y-4">
              {recentReviews.map((review) => (
                <article key={review.id} className="rounded-lg border border-black/10 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-black/80">
                      <Link href={`/u/${review.user.username}`} className="font-semibold hover:underline">
                        @{review.user.username}
                      </Link>{" "}
                      reviewed{" "}
                      <Link href={`/albums/${review.albumId}`} className="font-semibold hover:underline">
                        {review.album.title}
                      </Link>{" "}
                      by {review.album.artist.name}
                    </p>
                    <span className="text-xs text-black/60">{timeAgo(review.createdAt)}</span>
                  </div>
                  <div className="mt-2">
                    <RatingStars value={review.rating} />
                  </div>
                  <p className="mt-2 text-sm text-black/75">{review.body}</p>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  const follows = await prisma.follow.findMany({
    where: { followerId: user.id },
    select: { followingId: true },
  });
  const followingIds = follows.map((item) => item.followingId);
  const feedUserIds = [user.id, ...followingIds];

  const [songRatings, albumReviews, listens, suggestions] = await Promise.all([
    prisma.songRating.findMany({
      where: { userId: { in: feedUserIds } },
      take: 20,
      orderBy: { createdAt: "desc" },
      include: {
        user: true,
        song: {
          include: {
            artist: true,
          },
        },
      },
    }),
    prisma.albumReview.findMany({
      where: { userId: { in: feedUserIds } },
      take: 20,
      orderBy: { createdAt: "desc" },
      include: {
        user: true,
        album: {
          include: {
            artist: true,
          },
        },
      },
    }),
    prisma.listen.findMany({
      where: { userId: { in: feedUserIds } },
      take: 20,
      orderBy: { playedAt: "desc" },
      include: {
        user: true,
        song: {
          include: {
            artist: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        id: {
          notIn: [user.id, ...followingIds],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        _count: {
          select: {
            followers: true,
            songRatings: true,
            albumReviews: true,
          },
        },
      },
    }),
  ]);

  const feed: FeedItem[] = [
    ...songRatings.map((item) => ({
      type: "song-rating" as const,
      id: item.id,
      createdAt: item.createdAt,
      username: item.user.username,
      songTitle: item.song.title,
      songId: item.song.id,
      artistName: item.song.artist.name,
      rating: item.rating,
      note: item.note,
    })),
    ...albumReviews.map((item) => ({
      type: "album-review" as const,
      id: item.id,
      createdAt: item.createdAt,
      username: item.user.username,
      albumTitle: item.album.title,
      albumId: item.album.id,
      artistName: item.album.artist.name,
      rating: item.rating,
      body: item.body,
    })),
    ...listens.map((item) => ({
      type: "listen" as const,
      id: item.id,
      createdAt: item.playedAt,
      username: item.user.username,
      songTitle: item.song.title,
      songId: item.song.id,
      artistName: item.song.artist.name,
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 30);

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold">Your feed</h1>
            <Link href="/search" className="rounded-md border border-black/10 px-3 py-2 text-sm font-medium hover:bg-black/5">
              Import music
            </Link>
          </div>

          {feed.length === 0 ? (
            <EmptyFeed />
          ) : (
            <div className="space-y-4">
              {feed.map((item) => (
                <article key={`${item.type}-${item.id}`} className="rounded-xl border border-black/10 bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-black/80">
                      <Link href={`/u/${item.username}`} className="font-semibold hover:underline">
                        @{item.username}
                      </Link>{" "}
                      {item.type === "song-rating" && (
                        <>
                          rated{" "}
                          <Link href={`/songs/${item.songId}`} className="font-semibold hover:underline">
                            {item.songTitle}
                          </Link>{" "}
                          by {item.artistName}
                        </>
                      )}
                      {item.type === "album-review" && (
                        <>
                          reviewed{" "}
                          <Link href={`/albums/${item.albumId}`} className="font-semibold hover:underline">
                            {item.albumTitle}
                          </Link>{" "}
                          by {item.artistName}
                        </>
                      )}
                      {item.type === "listen" && (
                        <>
                          listened to{" "}
                          <Link href={`/songs/${item.songId}`} className="font-semibold hover:underline">
                            {item.songTitle}
                          </Link>{" "}
                          by {item.artistName}
                        </>
                      )}
                    </p>
                    <span className="text-xs text-black/60">{timeAgo(item.createdAt)}</span>
                  </div>

                  {item.type === "song-rating" && (
                    <div className="mt-2 space-y-2">
                      <RatingStars value={item.rating} />
                      {item.note ? <p className="text-sm text-black/75">{item.note}</p> : null}
                    </div>
                  )}

                  {item.type === "album-review" && (
                    <div className="mt-2 space-y-2">
                      <RatingStars value={item.rating} />
                      <p className="text-sm text-black/75">{item.body}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-black/10 bg-background p-4">
            <h2 className="text-sm font-semibold text-black/80">Your Sphere</h2>
            <p className="mt-2 text-base font-semibold">@{user.username}</p>
            <p className="mt-1 text-sm text-black/70">{user.bio ?? "Add a bio to your Sphere soon."}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-md border border-black/10 p-2">
                <p className="text-black/60">Followers</p>
                <p className="font-semibold">{user._count.followers}</p>
              </div>
              <div className="rounded-md border border-black/10 p-2">
                <p className="text-black/60">Following</p>
                <p className="font-semibold">{user._count.following}</p>
              </div>
            </div>
            <Link href={`/u/${user.username}`} className="mt-3 inline-flex rounded-md border border-black/10 px-3 py-2 text-sm font-medium hover:bg-black/5">
              View public Sphere
            </Link>
          </section>

          <section className="rounded-xl border border-black/10 bg-background p-4">
            <h2 className="text-sm font-semibold text-black/80">Suggested people</h2>
            <div className="mt-3 space-y-3">
              {suggestions.map((suggestion) => (
                <div key={suggestion.id} className="rounded-md border border-black/10 p-3">
                  <Link href={`/u/${suggestion.username}`} className="text-sm font-semibold hover:underline">
                    @{suggestion.username}
                  </Link>
                  <p className="mt-1 text-xs text-black/70">
                    {suggestion._count.followers} followers · {suggestion._count.songRatings + suggestion._count.albumReviews} posts
                  </p>
                  <form action={followAction} className="mt-2">
                    <input type="hidden" name="userId" value={suggestion.id} />
                    <button type="submit" className="rounded-md border border-black/10 px-3 py-1.5 text-xs font-medium hover:bg-black/5">
                      Follow
                    </button>
                  </form>
                </div>
              ))}
              {suggestions.length === 0 ? <p className="text-sm text-black/70">You follow everyone here already.</p> : null}
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}
