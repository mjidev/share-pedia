"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { approveRecharge, rejectRecharge } from "@/actions/admin.actions";
import { toast } from "sonner";
import { Check, X } from "lucide-react";

export function RechargeActions({ requestId }: { requestId: string }) {
  const [isPending, startTransition] = useTransition();

  function handleApprove() {
    if (!confirm("Approve this recharge? Funds will be credited to the user.")) return;
    startTransition(async () => {
      try {
        await approveRecharge(requestId);
        toast.success("Recharge approved, balance credited");
      } catch {
        toast.error("Failed to approve");
      }
    });
  }

  function handleReject() {
    const note = prompt("Rejection reason (optional):");
    startTransition(async () => {
      try {
        await rejectRecharge(requestId, note || undefined);
        toast.success("Recharge rejected");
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
