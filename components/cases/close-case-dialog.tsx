"use client";

import { useState, useTransition } from "react";
import { Lock, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface CloseCaseDialogProps {
  caseId: string;
  caseTitle: string;
  trigger?: React.ReactNode;
  onClosed?: () => void;
}

const DISCHARGE_REASONS = [
  "Treatment Goals Met (Successful Completion)",
  "Client Discontinued / Self-Discharge",
  "Referred to Outside Specialist / Medical Evaluation",
  "Prolonged Inactivity / Unreachable",
  "Relocation / Service Termination",
  "Other Clinical Rationale",
];

export function CloseCaseDialog({
  caseId,
  caseTitle,
  trigger,
  onClosed,
}: Readonly<CloseCaseDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isClosing, startClosing] = useTransition();

  const [reason, setReason] = useState(DISCHARGE_REASONS[0]);
  const [summary, setSummary] = useState("");

  const handleClose = (e: React.FormEvent) => {
    e.preventDefault();

    if (!summary.trim() || summary.trim().length < 5) {
      toast.error("Please provide a discharge summary of at least 5 characters.");
      return;
    }

    startClosing(async () => {
      const response = await fetch(`/api/cases/${caseId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "close",
          closureReason: reason,
          dischargeSummary: summary.trim(),
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error || "Failed to discharge case.");
        return;
      }

      toast.success("Case successfully closed and permanently archived.");
      setOpen(false);
      onClosed?.();
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:bg-destructive/10 border-destructive/20">
            <Lock className="h-3.5 w-3.5" />
            <span>Close Case (Discharge)</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={handleClose}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <span>Discharge & Close Case?</span>
            </DialogTitle>
            <DialogDescription className="space-y-2 pt-2 text-xs">
              <span className="block text-foreground font-medium">
                Closing &quot;{caseTitle}&quot; will terminate this episode of care.
              </span>
              <span className="block text-amber-700 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
                🔒 <strong>Irreversible Case Lock:</strong> Once closed, this case is permanently archived as read-only to preserve legal integrity. If the client resumes therapy later, a brand new case must be opened.
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-4 text-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Primary Reason for Discharge *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary"
              >
                {DISCHARGE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Discharge Summary & Future Recommendations *
              </label>
              <Textarea
                placeholder="Document client response to treatment, therapeutic milestones achieved, relapse prevention plan, and follow-up guidance..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={4}
                required
                className="text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isClosing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isClosing}
              className="gap-1.5"
            >
              {isClosing && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Discharge & Lock Case
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
