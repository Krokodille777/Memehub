import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '../src/generated/prisma/client.js';
import argon2 from 'argon2';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await argon2.hash('password123');
  const categories = [
    { slug: 'it', name: 'IT' },
    { slug: 'games', name: 'Games' },
    { slug: 'life', name: 'Life' },
    { slug: 'cats', name: 'Cats' },
    { slug: 'anime', name: 'Anime' },
    { slug: 'politics', name: 'Politics' },
    { slug: 'school', name: 'School' },
    { slug: 'science', name: 'Science' },
    { slug: 'movies', name: 'Movies' },
    { slug: 'other', name: 'Other' },
  ];

  const users = [
    { username: 'admin', email: 'admin@example.com', passwordHash: passwordHash, role: Role.ADMIN },
    {
      username: 'user1',
      email: 'user1@example.com',
      passwordHash: passwordHash,
      role: Role.MODERATOR,
    },
    { username: 'user2', email: 'user2@example.com', passwordHash: passwordHash, role: Role.USER },
  ];
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: { slug: category.slug, name: category.name },
    });
  }
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        username: user.username,
        email: user.email,
        passwordHash: user.passwordHash,
        role: user.role,
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
