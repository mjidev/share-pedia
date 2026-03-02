"use client";

import { useState, useOptimistic, useTransition } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleLove } from "@/actions/love.actions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface LoveButtonProps {
  postId: string;
  initialCount: number;
  initialIsLoved: boolean;
  isLoggedIn: boolean;
}

export function LoveButton({
  postId,
  initialCount,
  initialIsLoved,
  isLoggedIn,
}: LoveButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [optimisticState, setOptimisticState] = useOptimistic(
    { count: initialCount, isLoved: initialIsLoved },
    (_current, newState: { count: number; isLoved: boolean }) => newState
  );

  function handleClick() {
    if (!isLoggedIn) {
      toast.error("Please sign in to love posts");
      return;
    }

    const newState = {
      count: optimisticState.isLoved
        ? optimisticState.count - 1
        : optimisticState.count + 1,
      isLoved: !optimisticState.isLoved,
    };

    startTransition(async () => {
      setOptimisticState(newState);
      try {
        await toggleLove(postId);
      } catch {
        toast.error("Failed to update love");
      }
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      className={cn(
        "gap-1.5 text-muted-foreground hover:text-love",
        optimisticState.isLoved && "text-love"
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4 transition-all",
          optimisticState.isLoved && "fill-current scale-110"
        )}
      />
      <span className="text-sm tabular-nums">{optimisticState.count}</span>
    </Button>
  );
}
