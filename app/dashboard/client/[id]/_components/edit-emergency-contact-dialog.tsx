"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Loader2, ShieldCheck } from "lucide-react";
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

interface EditEmergencyContactDialogProps {
  clientId: string;
  initialName?: string | null;
  initialRelationship?: string | null;
  initialPhone?: string | null;
  trigger?: React.ReactNode;
}

export default function EditEmergencyContactDialog({
  clientId,
  initialName,
  initialRelationship,
  initialPhone,
  trigger,
}: Readonly<EditEmergencyContactDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  const [name, setName] = useState(initialName ?? "");
  const [relationship, setRelationship] = useState(initialRelationship ?? "");
  const [phone, setPhone] = useState(initialPhone ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Contact name is required.");
      return;
    }

    if (!phone.trim()) {
      toast.error("Emergency phone number is required.");
      return;
    }

    startSubmitting(async () => {
      const response = await fetch(`/api/clients/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "profile",
          input: {
            emergencyContactName: name,
            emergencyContactRelationship: relationship || null,
            emergencyContactPhone: phone,
          },
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to update emergency contact.");
        return;
      }

      toast.success("Emergency contact updated successfully.");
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
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Emergency Next-of-Kin</span>
          </DialogTitle>
          <DialogDescription>
            Specify a designated contact person for clinical crisis triage and next-of-kin alerts.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Contact Person Name <span className="text-destructive">*</span>
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Relationship
              </label>
              <Input
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="e.g. Spouse, Mother, Father, Sibling, Friend"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Emergency Phone Number <span className="text-destructive">*</span>
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+60 12-345 6789"
                className="h-8 text-xs font-mono"
                required
              />
            </div>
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
                "Save Next-of-Kin"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
