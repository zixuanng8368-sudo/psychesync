"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Trash } from "lucide-react";

type DeleteResourceButtonProps = {
  resourceId: string;
  resourceTitle: string;
};

export default function DeleteResourceButton({
  resourceId,
  resourceTitle,
}: Readonly<DeleteResourceButtonProps>) {
  const router = useRouter();

  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);

  async function handleDelete() {
    try {
      setIsDeleting(true);

      const response = await fetch(`/api/resources/${resourceId}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        toast.error(result.error);
        return;
      }

      setOpen(false);
      toast.success("Resource deleted successfully.");
      router.refresh();
    } catch (error) {
      console.error("Delete resource error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete resource.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">
          <Trash />
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete resource?</DialogTitle>

          <DialogDescription>
            Are you sure you want to delete{" "}
            <span className="text-md font-extrabold text-primary">
              {resourceTitle}
            </span>
            ? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
            >
              Cancel
            </Button>
          </DialogClose>

          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

