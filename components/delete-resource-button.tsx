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
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

type DeleteResourceButtonProps = {
  resourceId: string;
  resourceTitle: string;
};

function getStoragePath(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/resource-files/";
    const index = parsed.pathname.indexOf(marker);

    if (index === -1) {
      return null;
    }

    const rawPath = parsed.pathname.slice(index + marker.length);

    return decodeURIComponent(rawPath).replace(/^\/+/, "");
  } catch {
    return null;
  }
}

export default function DeleteResourceButton({
  resourceId,
  resourceTitle,
}: Readonly<DeleteResourceButtonProps>) {
  const router = useRouter();
  const supabase = createClient();

  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);

  async function handleDelete() {
    try {
      setIsDeleting(true);

      const { data: resource, error: resourceError } = await supabase
        .from("resource")
        .select("image_url, file_url")
        .eq("id", resourceId)
        .single();

      if (resourceError) {
        throw resourceError;
      }

      // Convert public URLs to Storage paths
      const storagePaths = [
        getStoragePath(resource.image_url),
        getStoragePath(resource.file_url),
      ].filter((path): path is string => Boolean(path));

      // Delete files from Storage
      if (storagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("resource-files")
          .remove(storagePaths);

        if (storageError) {
          throw storageError;
        }
      }

      // Delete resource from database
      const { error: deleteError } = await supabase
        .from("resource")
        .delete()
        .eq("id", resourceId);

      if (deleteError) {
        throw deleteError;
      }

      setOpen(false);
      toast.success("Resource deleted successfully.");
      router.refresh();
    } catch (error) {
      console.error("Delete resource error:", error);

      toast.error(
        error instanceof Error ? error.message : "Failed to delete resource.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete</Button>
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
            <Button type="button" variant="outline" disabled={isDeleting}>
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
