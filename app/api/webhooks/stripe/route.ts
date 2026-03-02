import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const { stripe } = await import("@/lib/stripe");

    const body = await request.text();
    const sig = request.headers.get("stripe-signature");

    if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    const event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      const userId = paymentIntent.metadata?.userId;

      if (!userId) {
        return NextResponse.json({ error: "Missing userId" }, { status: 400 });
      }

      // Check if already processed (idempotency)
      const existingTx = await prisma.transaction.findFirst({
        where: {
          stripePaymentIntentId: paymentIntent.id,
          status: "COMPLETED",
        },
      });

      if (existingTx) {
        return NextResponse.json({ received: true });
      }

      const amount = paymentIntent.amount / 100;

      await prisma.$transaction([
        prisma.transaction.updateMany({
          where: {
            stripePaymentIntentId: paymentIntent.id,
            status: "PENDING",
          },
          data: { status: "COMPLETED" },
        }),
        prisma.user.update({
          where: { id: userId },
          data: { walletBalance: { increment: amount } },
        }),
      ]);
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
