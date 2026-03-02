import { getRechargeRequests } from "@/actions/admin.actions";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDistanceToNow } from "date-fns";
import { RechargeActions } from "@/components/admin/recharge-actions";
import Link from "next/link";

export default async function AdminRechargesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const params = await searchParams;
  const { requests, total } = await getRechargeRequests({
    status: params.status || "PENDING",
    page: parseInt(params.page || "1"),
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Recharge Requests ({total})</h1>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Proof</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No recharge requests found
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{req.user.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {req.user.email}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(req.amount)}
                    </TableCell>
                    <TableCell className="text-sm">{req.paymentMethod}</TableCell>
                    <TableCell>
                      {req.proofImageUrl ? (
                        <Link
                          href={req.proofImageUrl}
                          target="_blank"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          View Proof
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          req.status === "APPROVED"
                            ? "default"
                            : req.status === "PENDING"
                              ? "outline"
                              : "destructive"
                        }
                      >
                        {req.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(req.createdAt), {
                        addSuffix: true,
                      })}
                    </TableCell>
                    <TableCell>
                      {req.status === "PENDING" && (
                        <RechargeActions requestId={req.id} />
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
