import { getAdminStats } from "@/actions/admin.actions";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Users, FileText, Heart, ArrowUpRight, ArrowDownLeft, DollarSign } from "lucide-react";

export default async function AdminOverviewPage() {
  const stats = await getAdminStats();

  const cards = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "text-blue-600 bg-blue-100 dark:bg-blue-950 dark:text-blue-300",
    },
    {
      label: "Total Posts",
      value: stats.totalPosts,
      icon: FileText,
      color: "text-green-600 bg-green-100 dark:bg-green-950 dark:text-green-300",
    },
    {
      label: "Total Loves",
      value: stats.totalLoves,
      icon: Heart,
      color: "text-pink-600 bg-pink-100 dark:bg-pink-950 dark:text-pink-300",
    },
    {
      label: "Pending Withdrawals",
      value: stats.pendingWithdrawals,
      icon: ArrowUpRight,
      color: "text-orange-600 bg-orange-100 dark:bg-orange-950 dark:text-orange-300",
    },
    {
      label: "Pending Recharges",
      value: stats.pendingRecharges,
      icon: ArrowDownLeft,
      color: "text-purple-600 bg-purple-100 dark:bg-purple-950 dark:text-purple-300",
    },
    {
      label: "Total Payouts",
      value: formatCurrency(stats.totalPayouts),
      icon: DollarSign,
      color: "text-red-600 bg-red-100 dark:bg-red-950 dark:text-red-300",
    },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Admin Overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${card.color}`}>
                  <card.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{card.label}</p>
                  <p className="text-2xl font-bold">{card.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
