"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser, createUserSession, clearUserSession, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  email: z.email().trim().toLowerCase(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(25)
    .regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8).max(100),
});

const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(100),
});

const ratingSchema = z.object({
  songId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(10),
  note: z.string().trim().max(400).optional(),
});

const reviewSchema = z.object({
  albumId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(10),
  body: z.string().trim().min(10).max(2000),
});

const followSchema = z.object({
  userId: z.string().min(1),
});

const listenSchema = z.object({
  songId: z.string().min(1),
});

const importTrackSchema = z.object({
  provider: z.enum(["spotify", "itunes"]),
  externalId: z.string().min(1),
  title: z.string().trim().min(1),
  artistName: z.string().trim().min(1),
  albumTitle: z.string().trim().optional(),
  artworkUrl: z.string().trim().url().optional().or(z.literal("")),
  previewUrl: z.string().trim().url().optional().or(z.literal("")),
  releaseDate: z.string().trim().optional(),
  durationMs: z.coerce.number().int().positive().optional(),
  externalUrl: z.string().trim().url().optional().or(z.literal("")),
});

const importAlbumSchema = z.object({
  provider: z.enum(["spotify", "itunes"]),
  externalId: z.string().min(1),
  title: z.string().trim().min(1),
  artistName: z.string().trim().min(1),
  artworkUrl: z.string().trim().url().optional().or(z.literal("")),
  releaseDate: z.string().trim().optional(),
  externalUrl: z.string().trim().url().optional().or(z.literal("")),
});

function toDate(value?: string) {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }

  return parsed;
}

function sanitizeOptional(value?: string) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

async function resolveArtist(artistName: string) {
  const existing = await prisma.artist.findUnique({
    where: { name: artistName },
  });

  if (existing) {
    return existing;
  }

  return prisma.artist.create({
    data: {
      name: artistName,
    },
  });
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    redirect("/register?error=invalid_input");
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: parsed.data.email }, { username: parsed.data.username }],
    },
  });

  if (existing) {
    redirect("/register?error=account_exists");
  }

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      username: parsed.data.username,
      passwordHash: await hashPassword(parsed.data.password),
    },
  });

  await createUserSession(user.id);
  redirect("/");
}

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    redirect("/login?error=invalid_input");
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!user) {
    redirect("/login?error=invalid_credentials");
  }

  const validPassword = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!validPassword) {
    redirect("/login?error=invalid_credentials");
  }

  await createUserSession(user.id);
  redirect("/");
}

export async function logoutAction() {
  await clearUserSession();
  redirect("/");
}

export async function importTrackAction(formData: FormData) {
  const parsed = importTrackSchema.safeParse({
    provider: formData.get("provider"),
    externalId: formData.get("externalId"),
    title: formData.get("title"),
    artistName: formData.get("artistName"),
    albumTitle: formData.get("albumTitle"),
    artworkUrl: formData.get("artworkUrl"),
    previewUrl: formData.get("previewUrl"),
    releaseDate: formData.get("releaseDate"),
    durationMs: formData.get("durationMs"),
    externalUrl: formData.get("externalUrl"),
  });

  if (!parsed.success) {
    redirect("/search?error=invalid_track_payload");
  }

  const payload = parsed.data;
  const artist = await resolveArtist(payload.artistName);

  let albumId: string | undefined;
  if (payload.albumTitle) {
    const album = await prisma.album.upsert({
      where: {
        artistId_title: {
          artistId: artist.id,
          title: payload.albumTitle,
        },
      },
      update: {
        imageUrl: sanitizeOptional(payload.artworkUrl),
        releaseDate: toDate(payload.releaseDate),
      },
      create: {
        title: payload.albumTitle,
        imageUrl: sanitizeOptional(payload.artworkUrl),
        releaseDate: toDate(payload.releaseDate),
        artistId: artist.id,
        spotifyId: payload.provider === "spotify" ? payload.externalId : undefined,
        appleId: payload.provider === "itunes" ? payload.externalId : undefined,
      },
    });

    albumId = album.id;
  }

  const existing = await prisma.song.findFirst({
    where: {
      OR: [
        payload.provider === "spotify" ? { spotifyId: payload.externalId } : { appleId: payload.externalId },
        { artistId: artist.id, title: payload.title },
      ],
    },
  });

  const song = existing
    ? await prisma.song.update({
        where: { id: existing.id },
        data: {
          previewUrl: sanitizeOptional(payload.previewUrl),
          externalUrl: sanitizeOptional(payload.externalUrl),
          durationMs: payload.durationMs,
          albumId,
          spotifyId: payload.provider === "spotify" ? payload.externalId : existing.spotifyId,
          appleId: payload.provider === "itunes" ? payload.externalId : existing.appleId,
        },
      })
    : await prisma.song.create({
        data: {
          title: payload.title,
          artistId: artist.id,
          albumId,
          previewUrl: sanitizeOptional(payload.previewUrl),
          externalUrl: sanitizeOptional(payload.externalUrl),
          durationMs: payload.durationMs,
          spotifyId: payload.provider === "spotify" ? payload.externalId : undefined,
          appleId: payload.provider === "itunes" ? payload.externalId : undefined,
        },
      });

  revalidatePath("/");
  redirect(`/songs/${song.id}`);
}

export async function importAlbumAction(formData: FormData) {
  const parsed = importAlbumSchema.safeParse({
    provider: formData.get("provider"),
    externalId: formData.get("externalId"),
    title: formData.get("title"),
    artistName: formData.get("artistName"),
    artworkUrl: formData.get("artworkUrl"),
    releaseDate: formData.get("releaseDate"),
    externalUrl: formData.get("externalUrl"),
  });

  if (!parsed.success) {
    redirect("/search?error=invalid_album_payload");
  }

  const payload = parsed.data;
  const artist = await resolveArtist(payload.artistName);

  const album = await prisma.album.upsert({
    where: {
      artistId_title: {
        artistId: artist.id,
        title: payload.title,
      },
    },
    update: {
      imageUrl: sanitizeOptional(payload.artworkUrl),
      releaseDate: toDate(payload.releaseDate),
      spotifyId: payload.provider === "spotify" ? payload.externalId : undefined,
      appleId: payload.provider === "itunes" ? payload.externalId : undefined,
    },
    create: {
      title: payload.title,
      imageUrl: sanitizeOptional(payload.artworkUrl),
      releaseDate: toDate(payload.releaseDate),
      artistId: artist.id,
      spotifyId: payload.provider === "spotify" ? payload.externalId : undefined,
      appleId: payload.provider === "itunes" ? payload.externalId : undefined,
    },
  });

  revalidatePath("/");
  redirect(`/albums/${album.id}`);
}

export async function rateSongAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = ratingSchema.safeParse({
    songId: formData.get("songId"),
    rating: formData.get("rating"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    redirect("/search?error=invalid_rating");
  }

  await prisma.songRating.upsert({
    where: {
      userId_songId: {
        userId: user.id,
        songId: parsed.data.songId,
      },
    },
    update: {
      rating: parsed.data.rating,
      note: sanitizeOptional(parsed.data.note),
    },
    create: {
      userId: user.id,
      songId: parsed.data.songId,
      rating: parsed.data.rating,
      note: sanitizeOptional(parsed.data.note),
    },
  });

  await prisma.listen.create({
    data: {
      userId: user.id,
      songId: parsed.data.songId,
    },
  });

  revalidatePath(`/songs/${parsed.data.songId}`);
  revalidatePath(`/u/${user.username}`);
  revalidatePath("/");
}

export async function reviewAlbumAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = reviewSchema.safeParse({
    albumId: formData.get("albumId"),
    rating: formData.get("rating"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    redirect("/search?error=invalid_review");
  }

  await prisma.albumReview.upsert({
    where: {
      userId_albumId: {
        userId: user.id,
        albumId: parsed.data.albumId,
      },
    },
    update: {
      rating: parsed.data.rating,
      body: parsed.data.body,
    },
    create: {
      userId: user.id,
      albumId: parsed.data.albumId,
      rating: parsed.data.rating,
      body: parsed.data.body,
    },
  });

  revalidatePath(`/albums/${parsed.data.albumId}`);
  revalidatePath(`/u/${user.username}`);
  revalidatePath("/");
}

export async function followAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = followSchema.safeParse({
    userId: formData.get("userId"),
  });

  if (!parsed.success || parsed.data.userId === user.id) {
    return;
  }

  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: user.id,
        followingId: parsed.data.userId,
      },
    },
  });

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
  } else {
    await prisma.follow.create({
      data: {
        followerId: user.id,
        followingId: parsed.data.userId,
      },
    });
  }

  revalidatePath("/");
  revalidatePath(`/u/${user.username}`);
}

export async function logListenAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = listenSchema.safeParse({
    songId: formData.get("songId"),
  });

  if (!parsed.success) {
    return;
  }

  await prisma.listen.create({
    data: {
      userId: user.id,
      songId: parsed.data.songId,
    },
  });

  revalidatePath("/");
  revalidatePath(`/songs/${parsed.data.songId}`);
  revalidatePath(`/u/${user.username}`);
}
