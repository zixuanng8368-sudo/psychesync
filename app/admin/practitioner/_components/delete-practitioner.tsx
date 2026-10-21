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

import { deletePractitioner } from "@/actions/practitioner"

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
      /*
       * Delete the practitioner through the server action.
       *
       * The server action is required because deleting a
       * Supabase Auth user requires the Admin API.
       */
      const result = await deletePractitioner(practitionerId);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success("Practitioner deleted successfully.");

      setOpen(false);

      // Refresh the practitioner table.
      router.refresh();
    } catch (error) {
      console.error("Unexpected delete practitioner error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="destructive">
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Practitioner</DialogTitle>

          <DialogDescription>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              {practitionerName}
            </span>
            ? This will permanently remove the practitioner account
            and profile. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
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
            {loading ? "Deleting..." : "Delete Practitioner"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}