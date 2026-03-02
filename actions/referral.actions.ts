"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function getReferralData() {
  const session = await getSession();

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { referralCode: true },
  });

  const referrals = await prisma.user.findMany({
    where: { referredById: session.user.id },
    select: { id: true, name: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  const totalEarned = await prisma.transaction.aggregate({
    where: {
      userId: session.user.id,
      type: "REFERRAL_BONUS",
      status: "COMPLETED",
    },
    _sum: { amount: true },
  });

  return {
    referralCode: user?.referralCode || "",
    referralLink: `${process.env.NEXT_PUBLIC_APP_URL}/signup?ref=${user?.referralCode}`,
    totalReferrals: referrals.length,
    totalEarned: totalEarned._sum.amount?.toString() || "0",
    referrals: referrals.map((r) => ({
      id: r.id,
      name: r.name,
      joinedAt: r.createdAt,
    })),
  };
}
