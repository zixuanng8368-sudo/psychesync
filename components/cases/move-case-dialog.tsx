"use client";

import { useState, useTransition } from "react";
import { ArrowRightLeft, Folder, Loader2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CaseItem } from "@/type/case";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface MoveCaseDialogProps {
  appointmentId: string;
  currentCaseId: string | null;
  clientCases: CaseItem[];
  trigger?: React.ReactNode;
  onMoved?: () => void;
}

export function MoveCaseDialog({
  appointmentId,
  currentCaseId,
  clientCases,
  trigger,
  onMoved,
}: Readonly<MoveCaseDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    currentCaseId || "UNLINK",
  );
  const [isMoving, startMoving] = useTransition();

  const handleMove = () => {
    const target = selectedCaseId === "UNLINK" ? null : selectedCaseId;

    if (target === currentCaseId) {
      setOpen(false);
      return;
    }

    startMoving(async () => {
      const response = await fetch("/api/cases/move-appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId,
          targetCaseId: target,
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error || "Failed to reassign appointment.");
        return;
      }

      toast.success(
        target
          ? "Appointment successfully reassigned to case."
          : "Appointment decoupled as standalone session.",
      );
      setOpen(false);
      onMoved?.();
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <ArrowRightLeft className="h-3.5 w-3.5" />
            <span>Move to Case</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-primary" />
            <span>Reassign Appointment to Case</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Move this appointment and its associated clinical notes into a different clinical case for this client.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-3 text-sm">
          <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
            {clientCases.map((c) => {
              const isCurrent = c.id === currentCaseId;
              const isSelected = selectedCaseId === c.id;

              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedCaseId(c.id)}
                  className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <Folder className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-foreground">
                        {c.case_title}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-medium bg-muted px-1.5 py-0.2 rounded text-muted-foreground">
                          Current
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.2 rounded ${
                          c.case_status === "OPEN"
                            ? "bg-emerald-500/10 text-emerald-700"
                            : "bg-zinc-500/10 text-zinc-600"
                        }`}
                      >
                        {c.case_status}
                      </span>
                    </div>
                    {c.case_description && (
                      <p className="text-[11px] text-muted-foreground line-clamp-1">
                        {c.case_description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Option to unlink / standalone */}
            <div
              onClick={() => setSelectedCaseId("UNLINK")}
              className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                selectedCaseId === "UNLINK"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <Unlink className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-foreground">
                  Standalone / Unassigned
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Decouple this appointment from all cases (treat as standalone intake/screening).
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isMoving}
          >
            Cancel
          </Button>
          <Button onClick={handleMove} disabled={isMoving} className="gap-1.5">
            {isMoving && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirm Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
