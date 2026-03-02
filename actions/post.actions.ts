"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const createLinkPostSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  url: z.string().url(),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
});

const createImagePostSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  imageUrl: z.string().min(1),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
});

async function getSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function createLinkPost(data: z.infer<typeof createLinkPostSchema>) {
  const session = await getSession();
  const parsed = createLinkPostSchema.parse(data);

  const post = await prisma.post.create({
    data: {
      authorId: session.user.id,
      type: "LINK",
      title: parsed.title,
      description: parsed.description || null,
      url: parsed.url,
      visibility: parsed.visibility,
    },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  return post;
}

export async function createImagePost(data: z.infer<typeof createImagePostSchema>) {
  const session = await getSession();
  const parsed = createImagePostSchema.parse(data);

  const post = await prisma.post.create({
    data: {
      authorId: session.user.id,
      type: "IMAGE",
      title: parsed.title,
      description: parsed.description || null,
      imageUrl: parsed.imageUrl,
      visibility: parsed.visibility,
    },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  return post;
}

export async function deletePost(postId: string) {
  const session = await getSession();

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post || (post.authorId !== session.user.id && (session.user as Record<string, unknown>).role !== "ADMIN")) {
    throw new Error("Not authorized");
  }

  await prisma.post.delete({ where: { id: postId } });
  revalidatePath("/");
  revalidatePath("/dashboard");
}

export async function toggleVisibility(postId: string) {
  const session = await getSession();

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post || post.authorId !== session.user.id) {
    throw new Error("Not authorized");
  }

  const updated = await prisma.post.update({
    where: { id: postId },
    data: {
      visibility: post.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC",
    },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  return updated;
}

export async function getPosts(params: {
  page?: number;
  limit?: number;
  type?: "LINK" | "IMAGE" | "ALL";
  search?: string;
  authorId?: string;
  visibility?: "PUBLIC" | "PRIVATE" | "ALL";
}) {
  const {
    page = 1,
    limit = 12,
    type = "ALL",
    search,
    authorId,
    visibility = "PUBLIC",
  } = params;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};

  if (type !== "ALL") where.type = type;
  if (visibility !== "ALL") where.visibility = visibility;
  if (authorId) where.authorId = authorId;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ];
  }

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
        _count: { select: { loves: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  return {
    posts,
    total,
    pages: Math.ceil(total / limit),
    page,
  };
}

export async function getPostById(postId: string) {
  let userId: string | null = null;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    userId = session?.user?.id || null;
  } catch {
    // Not logged in
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      author: {
        select: { id: true, name: true, image: true },
      },
      _count: { select: { loves: true } },
    },
  });

  if (!post) return null;

  let isLoved = false;
  if (userId) {
    const love = await prisma.love.findUnique({
      where: { postId_userId: { postId, userId } },
    });
    isLoved = !!love;
  }

  return { ...post, isLoved };
}
