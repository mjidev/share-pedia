import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getWalletData } from "@/actions/wallet.actions";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, ArrowUpRight, ArrowDownLeft, TrendingUp } from "lucide-react";
import { WithdrawDialog } from "@/components/wallet/withdraw-dialog";
import { ManualRechargeDialog } from "@/components/wallet/manual-recharge-dialog";
import { StripeRechargeDialog } from "@/components/wallet/stripe-recharge-dialog";

export default async function WalletPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const { balance, transactions } = await getWalletData();

  const typeLabels: Record<string, string> = {
    SIGNUP_BONUS: "Signup Bonus",
    LOVE_EARNING: "Love Earning",
    REFERRAL_BONUS: "Referral Bonus",
    STRIPE_RECHARGE: "Stripe Recharge",
    MANUAL_RECHARGE: "Manual Recharge",
    WITHDRAWAL: "Withdrawal",
  };

  const typeColors: Record<string, string> = {
    SIGNUP_BONUS: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    LOVE_EARNING: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
    REFERRAL_BONUS: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    STRIPE_RECHARGE: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
    MANUAL_RECHARGE: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
    WITHDRAWAL: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 flex items-center gap-2">
        <Wallet className="h-5 w-5" />
        <h1 className="text-2xl font-bold">Wallet</h1>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Current Balance</p>
            <p className="mt-1 text-3xl font-bold">{formatCurrency(balance)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 p-6">
            <StripeRechargeDialog />
            <ManualRechargeDialog />
            <WithdrawDialog currentBalance={balance} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              No transactions yet
            </p>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
                      {Number(tx.amount) >= 0 ? (
                        <ArrowDownLeft className="h-4 w-4 text-green-600" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-red-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {tx.description || typeLabels[tx.type] || tx.type}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${typeColors[tx.type] || ""}`}>
                          {typeLabels[tx.type] || tx.type}
                        </span>
                        <Badge variant={tx.status === "COMPLETED" ? "secondary" : tx.status === "PENDING" ? "outline" : "destructive"} className="text-[10px]">
                          {tx.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <p className={`font-semibold tabular-nums ${Number(tx.amount) >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {Number(tx.amount) >= 0 ? "+" : ""}
                    {formatCurrency(tx.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
