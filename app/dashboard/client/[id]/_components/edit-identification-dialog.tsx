"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Edit3, IdCard, Loader2 } from "lucide-react";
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

interface EditIdentificationDialogProps {
  clientId: string;
  initialIdentificationNumber?: string | null;
  trigger?: React.ReactNode;
}

export default function EditIdentificationDialog({
  clientId,
  initialIdentificationNumber,
  trigger,
}: Readonly<EditIdentificationDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  const [identificationNumber, setIdentificationNumber] = useState(
    initialIdentificationNumber ?? "",
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startSubmitting(async () => {
      const response = await fetch(`/api/clients/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "profile",
          input: {
            identificationNumber: identificationNumber || null,
          },
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to update identification number.");
        return;
      }

      toast.success("Identification number updated successfully.");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <button
            type="button"
            className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
          >
            <Edit3 className="h-3 w-3" />
            <span>Edit</span>
          </button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IdCard className="h-4 w-4 text-blue-500" />
            <span>Edit Identification Number</span>
          </DialogTitle>
          <DialogDescription>
            Update the client&apos;s National Registration Identity Card (NRIC) or Passport Number.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Identification / NRIC Number
            </label>
            <Input
              value={identificationNumber}
              onChange={(e) => setIdentificationNumber(e.target.value)}
              placeholder="e.g. 950101-14-1234 or A12345678"
              className="h-8 text-xs font-mono"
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
