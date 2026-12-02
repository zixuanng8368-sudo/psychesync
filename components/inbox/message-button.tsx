"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type MessageButtonProps = {
  practitionerId: string;
  clientId: string;
  navigatePrefix?: "/portal/inbox" | "/dashboard/inbox";
  buttonText?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
};

export function MessageButton({
  practitionerId,
  clientId,
  navigatePrefix = "/portal/inbox",
  buttonText = "Message",
  variant = "outline",
  size = "sm",
  className,
}: Readonly<MessageButtonProps>) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const handleStartConversation = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isPending) return;
    setIsPending(true);

    try {
      const response = await fetch("/api/inbox/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, practitionerId }),
      });
      const res = await response.json();

      if (!response.ok || !res.success || !res.conversationId) {
        toast.error(res.error ?? "Could not initiate clinical conversation.");
        setIsPending(false);
        return;
      }

      router.push(`${navigatePrefix}?id=${res.conversationId}`);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
      setIsPending(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={isPending}
      onClick={handleStartConversation}
      className={cn("gap-1.5 text-xs font-medium", className)}
    >
      {isPending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <MessageSquare className="h-3.5 w-3.5" />
      )}
      <span>{buttonText}</span>
    </Button>
  );
}
