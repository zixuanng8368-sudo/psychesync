"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { createClient } from "@/utils/supabase/client";

interface ServiceStatusProps {
  serviceId: string;
  isActive: boolean;
}

export default function ServiceStatus({
  serviceId,
  isActive,
}: Readonly<ServiceStatusProps>) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(isActive);

  const handleStatusChange = async (newStatus: boolean) => {
    setIsUpdating(true);

    const supabase = createClient();

    const { error } = await supabase
      .from("service")
      .update({
        is_active: newStatus,
      })
      .eq("id", serviceId);

    if (error) {
      toast.error("Failed to update service status.");
      setIsUpdating(false);
      return;
    }

    setCurrentStatus(newStatus);

    toast.success(
      newStatus
        ? "Service activated successfully."
        : "Service deactivated successfully."
    );

    setIsUpdating(false);
  };

  return (
    <div className="flex items-center gap-3">
      <Switch
        checked={currentStatus}
        onCheckedChange={handleStatusChange}
        disabled={isUpdating}
        aria-label={
          currentStatus
            ? "Deactivate service"
            : "Activate service"
        }
      />

      <span
        className={`text-sm font-semibold transition-colors ${
          currentStatus
            ? "text-emerald-600 dark:text-emerald-500"
            : "text-red-500 dark:text-red-400"
        }`}
      >
        {currentStatus ? "Activated" : "Deactivated"}
      </span>
    </div>
  );
}