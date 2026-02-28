import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.listen.deleteMany();
  await prisma.songRating.deleteMany();
  await prisma.albumReview.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.song.deleteMany();
  await prisma.album.deleteMany();
  await prisma.artist.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  const [susha, maya, arjun] = await Promise.all([
    prisma.user.create({
      data: {
        email: "susha@example.com",
        username: "susha",
        passwordHash,
        bio: "I review songs every night.",
      },
    }),
    prisma.user.create({
      data: {
        email: "maya@example.com",
        username: "maya",
        passwordHash,
        bio: "Indie + alt R&B enthusiast.",
      },
    }),
    prisma.user.create({
      data: {
        email: "arjun@example.com",
        username: "arjun",
        passwordHash,
        bio: "Hip-hop deep cuts only.",
      },
    }),
  ]);

  await prisma.follow.createMany({
    data: [
      { followerId: susha.id, followingId: maya.id },
      { followerId: susha.id, followingId: arjun.id },
      { followerId: maya.id, followingId: arjun.id },
    ],
  });

  const frank = await prisma.artist.create({
    data: { name: "Frank Ocean" },
  });

  const kendrick = await prisma.artist.create({
    data: { name: "Kendrick Lamar" },
  });

  const blonde = await prisma.album.create({
    data: {
      title: "Blonde",
      artistId: frank.id,
      imageUrl:
        "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/06/b6/9e/06b69ee8-f2fb-f3bb-4e1b-15aaf35ce8b2/886446546372.jpg/300x300bb.jpg",
      releaseDate: new Date("2016-08-20"),
    },
  });

  const gkmc = await prisma.album.create({
    data: {
      title: "good kid, m.A.A.d city",
      artistId: kendrick.id,
      imageUrl:
        "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/39/ea/2f/39ea2f45-1dd8-6c85-2975-801f72796d14/12UMGIM52994.rgb.jpg/300x300bb.jpg",
      releaseDate: new Date("2012-10-22"),
    },
  });

  const nights = await prisma.song.create({
    data: {
      title: "Nights",
      artistId: frank.id,
      albumId: blonde.id,
      previewUrl:
        "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview122/v4/cd/df/94/cddf948f-912f-7900-f754-77215f5d5f5f/mzaf_1325291451485882929.plus.aac.p.m4a",
    },
  });

  const moneyTrees = await prisma.song.create({
    data: {
      title: "Money Trees",
      artistId: kendrick.id,
      albumId: gkmc.id,
      previewUrl:
        "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/25/6e/8b/256e8bc8-55d0-9985-3cc8-b7067f30f8bb/mzaf_13201248030566064849.plus.aac.p.m4a",
    },
  });

  await prisma.songRating.createMany({
    data: [
      { userId: susha.id, songId: nights.id, rating: 10, note: "Perfect late-night track." },
      { userId: maya.id, songId: nights.id, rating: 8, note: "Amazing switch-up halfway through." },
      { userId: arjun.id, songId: moneyTrees.id, rating: 10, note: "Timeless storytelling." },
    ],
  });

  await prisma.albumReview.createMany({
    data: [
      {
        userId: susha.id,
        albumId: blonde.id,
        rating: 10,
        body: "Every listen reveals a new detail. Strong emotional arc from start to finish.",
      },
      {
        userId: maya.id,
        albumId: gkmc.id,
        rating: 9,
        body: "A complete narrative album with zero skips. Still sounds urgent and cinematic.",
      },
    ],
  });

  await prisma.listen.createMany({
    data: [
      { userId: susha.id, songId: nights.id },
      { userId: susha.id, songId: moneyTrees.id },
      { userId: maya.id, songId: nights.id },
      { userId: arjun.id, songId: moneyTrees.id },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
