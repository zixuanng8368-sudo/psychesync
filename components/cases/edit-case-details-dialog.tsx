"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Folder, Loader2 } from "lucide-react";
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

interface EditCaseDetailsDialogProps {
  caseId: string;
  initialTitle: string;
  initialDescription?: string | null;
  isClosed?: boolean;
  onCaseUpdated?: () => void;
  trigger?: React.ReactNode;
}

export function EditCaseDetailsDialog({
  caseId,
  initialTitle,
  initialDescription,
  isClosed = false,
  onCaseUpdated,
  trigger,
}: Readonly<EditCaseDetailsDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isClosed) {
      toast.error("This case is closed and locked as read-only.");
      return;
    }

    if (!title.trim()) {
      toast.error("Case title is required.");
      return;
    }

    startSubmitting(async () => {
      const response = await fetch(`/api/cases/${caseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseTitle: title.trim(),
          caseDescription: description.trim() || undefined,
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to update case details.");
        return;
      }

      toast.success("Case details updated successfully.");
      setOpen(false);
      if (onCaseUpdated) {
        onCaseUpdated();
      } else {
        router.refresh();
      }
    });
  };

  if (isClosed) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Edit3 className="h-3 w-3" />
            <span>Edit Case</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-primary" />
            <span>Edit Case Information</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Update the formal clinical episode title and intake / presenting description.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Case Title <span className="text-destructive">*</span>
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cognitive Behavioral Therapy for Generalized Anxiety"
              className="h-8 text-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Case Description & Presenting Issues
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline initial presenting concerns, symptoms, or replace automated description..."
              rows={4}
              className="text-xs resize-none"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                  <span>Saving...</span>
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
