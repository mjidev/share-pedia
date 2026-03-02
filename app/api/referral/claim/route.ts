import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { referralCode } = await request.json();

    if (!referralCode) {
      return NextResponse.json(
        { error: "Referral code required" },
        { status: 400 }
      );
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    // Don't allow if already referred
    if (currentUser?.referredById) {
      return NextResponse.json(
        { error: "Already referred" },
        { status: 400 }
      );
    }

    // Find referrer
    const referrer = await prisma.user.findUnique({
      where: { referralCode },
    });

    if (!referrer || referrer.id === session.user.id) {
      return NextResponse.json(
        { error: "Invalid referral code" },
        { status: 400 }
      );
    }

    // Apply referral in a transaction
    await prisma.$transaction([
      // Link the referral
      prisma.user.update({
        where: { id: session.user.id },
        data: { referredById: referrer.id },
      }),
      // Credit referrer $0.50
      prisma.user.update({
        where: { id: referrer.id },
        data: { walletBalance: { increment: 0.5 } },
      }),
      // Create transaction for referrer
      prisma.transaction.create({
        data: {
          userId: referrer.id,
          type: "REFERRAL_BONUS",
          amount: 0.5,
          description: `Referral bonus for inviting ${session.user.name}`,
          status: "COMPLETED",
        },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
