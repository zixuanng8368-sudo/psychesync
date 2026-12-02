"use client";

import { useState, useTransition } from "react";
import { Plus, FolderPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface NewCaseDialogProps {
  clientId: string;
  clientName?: string;
  trigger?: React.ReactNode;
  onCreated?: (caseId: string) => void;
}

export function NewCaseDialog({
  clientId,
  clientName,
  trigger,
  onCreated,
}: Readonly<NewCaseDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  const [title, setTitle] = useState(
    clientName ? `Counselling Case - ${clientName}` : "",
  );
  const [description, setDescription] = useState("");
  const [openedDate, setOpenedDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || title.trim().length < 3) {
      toast.error("Case title must be at least 3 characters.");
      return;
    }

    startSubmitting(async () => {
      const response = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          caseTitle: title.trim(),
          caseDescription: description.trim() || null,
          openedDate,
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success || !res.data) {
        toast.error(res.error || "Failed to create case.");
        return;
      }

      toast.success("Clinical case created successfully.");
      setOpen(false);
      onCreated?.(res.data.id);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>New Case</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderPlus className="h-5 w-5 text-primary" />
              <span>Create New Clinical Case</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Establish a new formal episode of care. The case will be created with status OPEN.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-4 text-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Case Title *
              </label>
              <Input
                placeholder="e.g. Major Depressive Episode & Sleep Hygiene"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Initiation Date *
              </label>
              <Input
                type="date"
                value={openedDate}
                onChange={(e) => setOpenedDate(e.target.value)}
                required
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Presenting Problem / Intake Summary
              </label>
              <Textarea
                placeholder="Document chief complaint, referral context, primary symptoms, and initial clinical impressions..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Case
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
