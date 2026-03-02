import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { nanoid } from "nanoid";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Create admin user (password: admin123)
  // Note: In production, use better-auth to create users
  const admin = await prisma.user.upsert({
    where: { email: "admin@sharepedia.com" },
    update: {},
    create: {
      email: "admin@sharepedia.com",
      name: "Admin",
      emailVerified: true,
      role: "ADMIN",
      referralCode: nanoid(8),
      walletBalance: 100,
    },
  });

  console.log("Admin user created:", admin.email);

  // Create signup bonus transaction for admin
  await prisma.transaction.upsert({
    where: { id: "seed-admin-bonus" },
    update: {},
    create: {
      id: "seed-admin-bonus",
      userId: admin.id,
      type: "SIGNUP_BONUS",
      amount: 5,
      description: "Welcome bonus",
      status: "COMPLETED",
    },
  });

  // Create demo user
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@sharepedia.com" },
    update: {},
    create: {
      email: "demo@sharepedia.com",
      name: "Demo User",
      emailVerified: true,
      role: "USER",
      referralCode: nanoid(8),
      walletBalance: 5,
    },
  });

  console.log("Demo user created:", demoUser.email);

  await prisma.transaction.upsert({
    where: { id: "seed-demo-bonus" },
    update: {},
    create: {
      id: "seed-demo-bonus",
      userId: demoUser.id,
      type: "SIGNUP_BONUS",
      amount: 5,
      description: "Welcome bonus",
      status: "COMPLETED",
    },
  });

  // Create sample posts
  const samplePosts = [
    {
      authorId: demoUser.id,
      type: "LINK" as const,
      title: "Next.js Documentation",
      description: "The official Next.js documentation - a great resource for learning the framework.",
      url: "https://nextjs.org/docs",
      visibility: "PUBLIC" as const,
    },
    {
      authorId: demoUser.id,
      type: "LINK" as const,
      title: "Tailwind CSS v4",
      description: "Check out the new features in Tailwind CSS v4.",
      url: "https://tailwindcss.com",
      visibility: "PUBLIC" as const,
    },
    {
      authorId: admin.id,
      type: "LINK" as const,
      title: "Prisma ORM Guide",
      description: "Comprehensive guide on using Prisma with PostgreSQL.",
      url: "https://www.prisma.io/docs",
      visibility: "PUBLIC" as const,
    },
    {
      authorId: admin.id,
      type: "LINK" as const,
      title: "shadcn/ui Components",
      description: "Beautiful, accessible UI components built with Radix and Tailwind.",
      url: "https://ui.shadcn.com",
      visibility: "PUBLIC" as const,
    },
  ];

  for (const post of samplePosts) {
    await prisma.post.create({ data: post });
  }

  console.log(`Created ${samplePosts.length} sample posts`);
  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
