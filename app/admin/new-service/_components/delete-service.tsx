"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";

interface DeleteServiceDialogProps {
  serviceId: string;
  serviceName: string;
}

export default function DeleteServiceDialog({
  serviceId,
  serviceName,
}: Readonly<DeleteServiceDialogProps>) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);

    const supabase = createClient();

    try {
      const { error } = await supabase
        .from("service")
        .delete()
        .eq("id", serviceId);

      if (error) {
        console.error("Delete service error:", error);

        toast.error("Failed to delete service.");
        return;
      }

      toast.success(
        `Service "${serviceName}" deleted successfully.`,
      );

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error("Unexpected error:", error);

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
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Delete ${serviceName}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete service?</DialogTitle>

          <DialogDescription>
            Are you sure you want to permanently delete{" "}
            <span className="font-medium text-foreground">
              {serviceName}
            </span>
            ?
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-sm text-muted-foreground">
            This action cannot be undone. The associated service
            modes and practitioner assignments will also be
            deleted.
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? (
              "Deleting..."
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Service
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}