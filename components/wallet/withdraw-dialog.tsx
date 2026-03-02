"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { requestWithdrawal } from "@/actions/wallet.actions";
import { toast } from "sonner";

export function WithdrawDialog({ currentBalance }: { currentBalance: string }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [paymentDetails, setPaymentDetails] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 1) {
      toast.error("Minimum withdrawal is $1.00");
      return;
    }
    if (numAmount > parseFloat(currentBalance)) {
      toast.error("Insufficient balance");
      return;
    }

    startTransition(async () => {
      try {
        await requestWithdrawal({
          amount: numAmount,
          paymentDetails,
        });
        toast.success("Withdrawal request submitted for admin review");
        setOpen(false);
        setAmount("");
        setPaymentDetails("");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to submit");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ArrowUpRight className="mr-1 h-4 w-4" />
          Withdraw
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Request Withdrawal</DialogTitle>
            <DialogDescription>
              Your withdrawal will be reviewed by an admin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Amount ($)</Label>
              <Input
                type="number"
                step="0.01"
                min="1"
                placeholder="10.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Payment Details</Label>
              <Textarea
                placeholder="PayPal email, bank account details, etc."
                value={paymentDetails}
                onChange={(e) => setPaymentDetails(e.target.value)}
                required
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
