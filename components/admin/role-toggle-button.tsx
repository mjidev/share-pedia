"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { updateUserRole } from "@/actions/admin.actions";
import { toast } from "sonner";
import { ShieldCheck, ShieldOff } from "lucide-react";

export function RoleToggleButton({
  userId,
  currentRole,
}: {
  userId: string;
  currentRole: string;
}) {
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    const newRole = currentRole === "ADMIN" ? "USER" : "ADMIN";
    if (
      !confirm(
        `Are you sure you want to ${newRole === "ADMIN" ? "promote" : "demote"} this user?`
      )
    )
      return;

    startTransition(async () => {
      try {
        await updateUserRole(userId, newRole);
        toast.success(`User ${newRole === "ADMIN" ? "promoted to admin" : "demoted to user"}`);
      } catch {
        toast.error("Failed to update role");
      }
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleToggle}
      disabled={isPending}
    >
      {currentRole === "ADMIN" ? (
        <>
          <ShieldOff className="mr-1 h-4 w-4" />
          Demote
        </>
      ) : (
        <>
          <ShieldCheck className="mr-1 h-4 w-4" />
          Promote
        </>
      )}
    </Button>
  );
}
