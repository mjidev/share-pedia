import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";
import { nanoid } from "nanoid";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // 5 minutes
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "USER",
        input: false,
      },
      referralCode: {
        type: "string",
        defaultValue: "",
        input: false,
      },
      referredById: {
        type: "string",
        required: false,
        input: false,
      },
      walletBalance: {
        type: "number",
        defaultValue: 0,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          return {
            data: {
              ...user,
              referralCode: nanoid(8),
              walletBalance: 0,
              role: "USER",
            },
          };
        },
        after: async (user) => {
          // Credit $5 signup bonus
          await prisma.transaction.create({
            data: {
              userId: user.id,
              type: "SIGNUP_BONUS",
              amount: 5.0,
              description: "Welcome bonus for joining SharePedia",
              status: "COMPLETED",
            },
          });

          // Update wallet balance
          await prisma.user.update({
            where: { id: user.id },
            data: { walletBalance: 5.0 },
          });
        },
      },
    },
  },
  trustedOrigins: [process.env.BETTER_AUTH_URL || "http://localhost:3000"],
});

export type Session = typeof auth.$Infer.Session;
