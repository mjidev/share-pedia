"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleVisibility } from "@/actions/post.actions";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface VisibilityToggleProps {
  postId: string;
  visibility: string;
}

export function VisibilityToggle({ postId, visibility }: VisibilityToggleProps) {
  const [isPending, startTransition] = useTransition();
  const [currentVisibility, setCurrentVisibility] = useState(visibility);

  function handleToggle() {
    startTransition(async () => {
      try {
        const updated = await toggleVisibility(postId);
        setCurrentVisibility(updated.visibility);
      } catch {
        toast.error("Failed to toggle visibility");
      }
    });
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={handleToggle}
            disabled={isPending}
          >
            {currentVisibility === "PUBLIC" ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {currentVisibility === "PUBLIC" ? "Make Private" : "Make Public"}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
