"use client";

import { useState, useTransition } from "react";
import { XCircle, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface CancelAssessmentDialogProps {
  assignmentId: string;
  assessmentTitle: string;
  clientName: string;
  trigger?: React.ReactNode;
  onCancelled?: () => void;
}

export function CancelAssessmentDialog({
  assignmentId,
  assessmentTitle,
  clientName,
  trigger,
  onCancelled,
}: Readonly<CancelAssessmentDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [reason, setReason] = useState("");

  const handleConfirmCancel = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const response = await fetch(
        `/api/assessments/assignments/${assignmentId}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reason.trim() || null,
          }),
        },
      );
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error || "Failed to cancel assessment assignment.");
        return;
      }

      toast.success(
        `Cancelled "${assessmentTitle}" assignment for ${clientName}.`
      );
      setOpen(false);
      setReason("");
      onCancelled?.();
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive mb-1">
            <div className="p-2 rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-semibold">
              Cancel Assessment Assignment
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
            Are you sure you want to cancel the{" "}
            <span className="font-semibold text-foreground">
              &quot;{assessmentTitle}&quot;
            </span>{" "}
            assigned to{" "}
            <span className="font-semibold text-foreground">{clientName}</span>?
            This questionnaire will be immediately removed from the client&apos;s
            pending to-do list.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirmCancel} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label
              htmlFor="cancel-reason"
              className="text-xs font-medium text-foreground"
            >
              Cancellation Reason (Optional)
            </label>
            <Input
              id="cancel-reason"
              placeholder="e.g. Assigned by mistake, scheduled for later date"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isPending}
              className="text-xs h-9"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={isPending}
              className="text-xs"
            >
              Keep Assessment
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={isPending}
              className="text-xs gap-1.5"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Cancel Assignment</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
