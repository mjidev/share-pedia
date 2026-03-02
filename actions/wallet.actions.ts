"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

async function getSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function getWalletData() {
  const session = await getSession();

  const [user, transactions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { walletBalance: true },
    }),
    prisma.transaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return {
    balance: user?.walletBalance?.toString() || "0",
    transactions: transactions.map((t) => ({
      ...t,
      amount: t.amount.toString(),
    })),
  };
}

const withdrawSchema = z.object({
  amount: z.number().min(1, "Minimum withdrawal is $1.00"),
  paymentDetails: z.string().min(1, "Payment details are required"),
});

export async function requestWithdrawal(data: z.infer<typeof withdrawSchema>) {
  const session = await getSession();
  const parsed = withdrawSchema.parse(data);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { walletBalance: true },
  });

  if (!user || Number(user.walletBalance) < parsed.amount) {
    throw new Error("Insufficient balance");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: session.user.id },
      data: { walletBalance: { decrement: parsed.amount } },
    }),
    prisma.withdrawalRequest.create({
      data: {
        userId: session.user.id,
        amount: parsed.amount,
        paymentDetails: parsed.paymentDetails,
        status: "PENDING",
      },
    }),
    prisma.transaction.create({
      data: {
        userId: session.user.id,
        type: "WITHDRAWAL",
        amount: -parsed.amount,
        description: `Withdrawal request of $${parsed.amount.toFixed(2)}`,
        status: "PENDING",
      },
    }),
  ]);

  revalidatePath("/wallet");
}

const manualRechargeSchema = z.object({
  amount: z.number().min(1, "Minimum recharge is $1.00"),
  paymentMethod: z.string().min(1),
  proofImageUrl: z.string().optional(),
});

export async function submitManualRecharge(
  data: z.infer<typeof manualRechargeSchema>
) {
  const session = await getSession();
  const parsed = manualRechargeSchema.parse(data);

  await prisma.rechargeRequest.create({
    data: {
      userId: session.user.id,
      amount: parsed.amount,
      paymentMethod: parsed.paymentMethod,
      proofImageUrl: parsed.proofImageUrl || null,
      status: "PENDING",
    },
  });

  revalidatePath("/wallet");
}

export async function createStripeCheckoutSession(amount: number) {
  const session = await getSession();

  if (amount < 1) throw new Error("Minimum recharge is $1.00");

  // Dynamic import to avoid loading stripe on every server action
  const { stripe } = await import("@/lib/stripe");

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100),
    currency: "usd",
    metadata: {
      userId: session.user.id,
    },
  });

  // Create pending transaction
  await prisma.transaction.create({
    data: {
      userId: session.user.id,
      type: "STRIPE_RECHARGE",
      amount: amount,
      description: `Stripe recharge of $${amount.toFixed(2)}`,
      status: "PENDING",
      stripePaymentIntentId: paymentIntent.id,
    },
  });

  return { clientSecret: paymentIntent.client_secret };
}
