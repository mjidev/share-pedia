import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getReferralData } from "@/actions/referral.actions";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, Link as LinkIcon } from "lucide-react";
import { CopyReferralLink } from "@/components/referral/copy-referral-link";
import { formatDistanceToNow } from "date-fns";

export default async function ReferralsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const data = await getReferralData();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 flex items-center gap-2">
        <Users className="h-5 w-5" />
        <h1 className="text-2xl font-bold">Referrals</h1>
      </div>

      <div className="mb-6">
        <Card>
          <CardContent className="p-6">
            <p className="mb-2 text-sm text-muted-foreground">
              Your Referral Link
            </p>
            <CopyReferralLink link={data.referralLink} code={data.referralCode} />
            <p className="mt-3 text-sm text-muted-foreground">
              Share this link with friends. You earn <strong>$0.50</strong> for
              every person who signs up using your link!
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-300" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Referrals</p>
                <p className="text-2xl font-bold">{data.totalReferrals}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
                <DollarSign className="h-5 w-5 text-green-600 dark:text-green-300" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Earned</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(data.totalEarned)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Referred Users</CardTitle>
        </CardHeader>
        <CardContent>
          {data.referrals.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              No referrals yet. Share your link to start earning!
            </p>
          ) : (
            <div className="space-y-3">
              {data.referrals.map((ref) => (
                <div
                  key={ref.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{ref.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Joined{" "}
                      {formatDistanceToNow(new Date(ref.joinedAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-green-600">
                    +$0.50
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
