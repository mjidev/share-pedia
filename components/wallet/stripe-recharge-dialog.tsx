"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CreditCard, Loader2 } from "lucide-react";
import { createStripeCheckoutSession } from "@/actions/wallet.actions";
import { toast } from "sonner";

export function StripeRechargeDialog() {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [isPending, startTransition] = useTransition();

  const presetAmounts = [5, 10, 20, 50];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 1) {
      toast.error("Minimum recharge is $1.00");
      return;
    }

    startTransition(async () => {
      try {
        const { clientSecret } = await createStripeCheckoutSession(numAmount);
        if (clientSecret) {
          // In a full implementation, this would open Stripe Elements
          // For now, show a success message indicating the intent was created
          toast.success(
            "Payment intent created. Stripe Elements integration will handle the rest."
          );
          setOpen(false);
          setAmount("");
        }
      } catch {
        toast.error("Failed to create payment session");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <CreditCard className="mr-1 h-4 w-4" />
          Add Funds
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Funds via Stripe</DialogTitle>
            <DialogDescription>
              Securely add funds to your wallet using a credit or debit card.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex flex-wrap gap-2">
              {presetAmounts.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant={amount === String(preset) ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAmount(String(preset))}
                >
                  ${preset}
                </Button>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Custom Amount ($)</Label>
              <Input
                type="number"
                step="0.01"
                min="1"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Pay ${amount || "0.00"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
