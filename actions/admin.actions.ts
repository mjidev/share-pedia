"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.role !== "ADMIN") throw new Error("Forbidden");
  return session;
}

export async function getAdminStats() {
  await requireAdmin();

  const [
    totalUsers,
    totalPosts,
    totalLoves,
    pendingWithdrawals,
    pendingRecharges,
    totalPayouts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.post.count(),
    prisma.love.count(),
    prisma.withdrawalRequest.count({ where: { status: "PENDING" } }),
    prisma.rechargeRequest.count({ where: { status: "PENDING" } }),
    prisma.withdrawalRequest.aggregate({
      where: { status: "APPROVED" },
      _sum: { amount: true },
    }),
  ]);

  return {
    totalUsers,
    totalPosts,
    totalLoves,
    pendingWithdrawals,
    pendingRecharges,
    totalPayouts: totalPayouts._sum.amount?.toString() || "0",
  };
}

export async function getAllUsers(params: { page?: number; search?: string }) {
  await requireAdmin();
  const { page = 1, search } = params;
  const limit = 20;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        walletBalance: true,
        createdAt: true,
        _count: { select: { posts: true, loves: true, referrals: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users: users.map((u: typeof users[number]) => ({
      ...u,
      walletBalance: u.walletBalance.toString(),
    })),
    total,
    pages: Math.ceil(total / limit),
  };
}

export async function updateUserRole(userId: string, role: "USER" | "ADMIN") {
  await requireAdmin();
  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/users");
}

export async function getWithdrawalRequests(params: { status?: string; page?: number }) {
  await requireAdmin();
  const { status, page = 1 } = params;
  const limit = 20;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (status && status !== "ALL") where.status = status;

  const [requests, total] = await Promise.all([
    prisma.withdrawalRequest.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.withdrawalRequest.count({ where }),
  ]);

  return {
    requests: requests.map((r: typeof requests[number]) => ({ ...r, amount: r.amount.toString() })),
    total,
    pages: Math.ceil(total / limit),
  };
}

export async function approveWithdrawal(requestId: string) {
  const session = await requireAdmin();

  const request = await prisma.withdrawalRequest.findUnique({
    where: { id: requestId },
  });
  if (!request || request.status !== "PENDING") {
    throw new Error("Invalid request");
  }

  await prisma.$transaction([
    prisma.withdrawalRequest.update({
      where: { id: requestId },
      data: {
        status: "APPROVED",
        reviewedAt: new Date(),
        reviewedById: session.user.id,
      },
    }),
    prisma.transaction.updateMany({
      where: {
        userId: request.userId,
        type: "WITHDRAWAL",
        amount: { equals: -Number(request.amount) },
        status: "PENDING",
      },
      data: { status: "COMPLETED" },
    }),
  ]);

  revalidatePath("/admin/withdrawals");
}

export async function rejectWithdrawal(requestId: string, note?: string) {
  const session = await requireAdmin();

  const request = await prisma.withdrawalRequest.findUnique({
    where: { id: requestId },
  });
  if (!request || request.status !== "PENDING") {
    throw new Error("Invalid request");
  }

  await prisma.$transaction([
    prisma.withdrawalRequest.update({
      where: { id: requestId },
      data: {
        status: "REJECTED",
        adminNote: note || null,
        reviewedAt: new Date(),
        reviewedById: session.user.id,
      },
    }),
    // Refund balance
    prisma.user.update({
      where: { id: request.userId },
      data: { walletBalance: { increment: Number(request.amount) } },
    }),
    prisma.transaction.updateMany({
      where: {
        userId: request.userId,
        type: "WITHDRAWAL",
        amount: { equals: -Number(request.amount) },
        status: "PENDING",
      },
      data: { status: "FAILED" },
    }),
  ]);

  revalidatePath("/admin/withdrawals");
}

export async function getRechargeRequests(params: { status?: string; page?: number }) {
  await requireAdmin();
  const { status, page = 1 } = params;
  const limit = 20;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (status && status !== "ALL") where.status = status;

  const [requests, total] = await Promise.all([
    prisma.rechargeRequest.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.rechargeRequest.count({ where }),
  ]);

  return {
    requests: requests.map((r: typeof requests[number]) => ({ ...r, amount: r.amount.toString() })),
    total,
    pages: Math.ceil(total / limit),
  };
}

export async function approveRecharge(requestId: string) {
  const session = await requireAdmin();

  const request = await prisma.rechargeRequest.findUnique({
    where: { id: requestId },
  });
  if (!request || request.status !== "PENDING") {
    throw new Error("Invalid request");
  }

  await prisma.$transaction([
    prisma.rechargeRequest.update({
      where: { id: requestId },
      data: {
        status: "APPROVED",
        reviewedAt: new Date(),
        reviewedById: session.user.id,
      },
    }),
    prisma.user.update({
      where: { id: request.userId },
      data: { walletBalance: { increment: Number(request.amount) } },
    }),
    prisma.transaction.create({
      data: {
        userId: request.userId,
        type: "MANUAL_RECHARGE",
        amount: Number(request.amount),
        description: `Manual recharge of $${Number(request.amount).toFixed(2)} approved`,
        status: "COMPLETED",
      },
    }),
  ]);

  revalidatePath("/admin/recharges");
}

export async function rejectRecharge(requestId: string, note?: string) {
  const session = await requireAdmin();

  const request = await prisma.rechargeRequest.findUnique({
    where: { id: requestId },
  });
  if (!request || request.status !== "PENDING") {
    throw new Error("Invalid request");
  }

  await prisma.rechargeRequest.update({
    where: { id: requestId },
    data: {
      status: "REJECTED",
      adminNote: note || null,
      reviewedAt: new Date(),
      reviewedById: session.user.id,
    },
  });

  revalidatePath("/admin/recharges");
}

export async function getAdminPosts(params: { page?: number; search?: string }) {
  await requireAdmin();
  const { page = 1, search } = params;
  const limit = 20;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
    ];
  }

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  return { posts, total, pages: Math.ceil(total / limit) };
}
