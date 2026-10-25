"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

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

interface DeletePractitionerProps {
  practitionerId: string;
  practitionerName: string;
}

export default function DeletePractitionerDialog({
  practitionerId,
  practitionerName,
}: Readonly<DeletePractitionerProps>) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleDelete() {
    setLoading(true);

    try {
      const response = await fetch(`/api/admin/practitioner/${practitionerId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        toast.error(
          result.error || "Cannot delete practitioner with active clinical commitments.",
        );
        return;
      }

      toast.success("Practitioner deleted successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error("Unexpected delete practitioner error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong deleting practitioner.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="destructive" className="h-8 gap-1.5 shadow-2xs">
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Practitioner Account</DialogTitle>

          <DialogDescription className="space-y-2 pt-1 text-sm text-muted-foreground">
            <span>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                {practitionerName}
              </span>
              ?
            </span>
            <span className="block text-xs text-destructive">
              This action will permanently delete their account, credentials, and schedule. It cannot be undone.
            </span>
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="destructive"
            disabled={loading}
            onClick={handleDelete}
          >
            {loading ? "Deleting..." : "Permanently Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
