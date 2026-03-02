"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { approveWithdrawal, rejectWithdrawal } from "@/actions/admin.actions";
import { toast } from "sonner";
import { Check, X } from "lucide-react";

export function WithdrawalActions({ requestId }: { requestId: string }) {
  const [isPending, startTransition] = useTransition();

  function handleApprove() {
    if (!confirm("Approve this withdrawal? Funds will be marked as paid out.")) return;
    startTransition(async () => {
      try {
        await approveWithdrawal(requestId);
        toast.success("Withdrawal approved");
      } catch {
        toast.error("Failed to approve");
      }
    });
  }

  function handleReject() {
    const note = prompt("Rejection reason (optional):");
    startTransition(async () => {
      try {
        await rejectWithdrawal(requestId, note || undefined);
        toast.success("Withdrawal rejected, balance refunded");
      } catch {
        toast.error("Failed to reject");
      }
    });
  }

  return (
    <div className="flex items-center gap-1">
      <Button size="sm" variant="outline" onClick={handleApprove} disabled={isPending}>
        <Check className="mr-1 h-3.5 w-3.5" />
        Approve
      </Button>
      <Button size="sm" variant="ghost" onClick={handleReject} disabled={isPending} className="text-destructive">
        <X className="mr-1 h-3.5 w-3.5" />
        Reject
      </Button>
    </div>
  );
}
