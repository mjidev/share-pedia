"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

export async function toggleLove(postId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");

  const userId = session.user.id;

  const existing = await prisma.love.findUnique({
    where: { postId_userId: { postId, userId } },
  });

  if (existing) {
    // Unlike
    await prisma.$transaction([
      prisma.love.delete({ where: { id: existing.id } }),
      prisma.post.update({
        where: { id: postId },
        data: { loveCount: { decrement: 1 } },
      }),
    ]);
  } else {
    // Love
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await prisma.$transaction(async (tx: any) => {
      await tx.love.create({ data: { postId, userId } });

      const post = await tx.post.update({
        where: { id: postId },
        data: { loveCount: { increment: 1 } },
      });

      // Check milestone earnings
      const currentMilestone = Math.floor(post.loveCount / 1000);
      if (currentMilestone > post.loveEarningsMilestone) {
        const milestonesToCredit = currentMilestone - post.loveEarningsMilestone;
        const earningAmount = milestonesToCredit * 1.0;

        await tx.post.update({
          where: { id: postId },
          data: { loveEarningsMilestone: currentMilestone },
        });

        await tx.user.update({
          where: { id: post.authorId },
          data: { walletBalance: { increment: earningAmount } },
        });

        await tx.transaction.create({
          data: {
            userId: post.authorId,
            type: "LOVE_EARNING",
            amount: earningAmount,
            description: `Earned $${earningAmount.toFixed(2)} for reaching ${currentMilestone * 1000} loves on "${post.title}"`,
            status: "COMPLETED",
          },
        });
      }
    });
  }

  revalidatePath("/");
  revalidatePath(`/post/${postId}`);
}

export async function checkIsLoved(postId: string): Promise<boolean> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return false;

    const love = await prisma.love.findUnique({
      where: { postId_userId: { postId, userId: session.user.id } },
    });

    return !!love;
  } catch {
    return false;
  }
}
