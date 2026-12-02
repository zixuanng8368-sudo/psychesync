"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ServiceStatusProps {
  serviceId: string;
  serviceName: string;
  isActive: boolean;
}

export default function ServiceStatus({
  serviceId,
  serviceName,
  isActive,
}: Readonly<ServiceStatusProps>) {
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(isActive);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);

  const [prevIsActive, setPrevIsActive] = useState(isActive);
  if (isActive !== prevIsActive) {
    setPrevIsActive(isActive);
    setCurrentStatus(isActive);
  }

  const executeStatusChange = async (newStatus: boolean) => {
    setIsUpdating(true);

    const response = await fetch("/api/admin/service", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle",
        id: serviceId,
        isActive: newStatus,
      }),
    });
    const res = await response.json();

    if (!response.ok || !res.success) {
      toast.error(res.error || "Failed to update service status.");
      setIsUpdating(false);
      return;
    }

    setCurrentStatus(newStatus);
    toast.success(res.message);
    setIsUpdating(false);
    setShowDeactivateDialog(false);
    router.refresh();
  };

  const handleSwitchChange = (checked: boolean) => {
    if (!checked) {
      // User is turning it off -> show confirmation dialog
      setShowDeactivateDialog(true);
    } else {
      // User is activating -> execute immediately
      executeStatusChange(true);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Switch
          checked={currentStatus}
          onCheckedChange={handleSwitchChange}
          disabled={isUpdating}
          aria-label={
            currentStatus
              ? `Deactivate ${serviceName}`
              : `Activate ${serviceName}`
          }
        />

        <span
          className={`text-xs font-semibold transition-colors ${
            currentStatus
              ? "text-emerald-600 dark:text-emerald-500"
              : "text-red-500 dark:text-red-400"
          }`}
        >
          {currentStatus ? "Active" : "Inactive"}
        </span>
      </div>

      <Dialog
        open={showDeactivateDialog}
        onOpenChange={(open) => {
          if (!isUpdating) setShowDeactivateDialog(open);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Deactivate Service?</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate{" "}
              <span className="font-medium text-foreground">
                {serviceName}
              </span>
              ? Clients will no longer be able to book new appointments for this
              service.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={isUpdating}
              onClick={() => setShowDeactivateDialog(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isUpdating}
              onClick={() => executeStatusChange(false)}
            >
              {isUpdating ? "Deactivating..." : "Deactivate Service"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
