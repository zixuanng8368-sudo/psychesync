"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  formatDate,
  formatFullName,
  formatPrice,
  formatTime,
} from "@/util/formatter";
import { AppointmentItem } from "@/type/appointment";

const statusColorMap: Record<string, string> = {
  CONFIRMED: "bg-blue-100 text-blue-700 border-blue-200",
  COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-200",
  CANCEL: "bg-red-100 text-red-700 border-red-200",
  "NO SHOW": "bg-amber-100 text-amber-700 border-amber-200",
  REJECTED: "bg-gray-100 text-gray-700 border-gray-200",
};

export function AppointmentCard({
  appointment,
}: Readonly<{ appointment: AppointmentItem }>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const {
    id,
    practitioner,
    service,
    service_mode,
    appointment_status,
    billing_status,
    appointment_date,
    start_time,
    end_time,
    google_meet_url,
  } = appointment;

  const practitionerFullName = formatFullName(
    practitioner?.first_name,
    practitioner?.middle_name,
    practitioner?.last_name
  );

  const isOnline = service_mode?.service_method === "ONLINE";
  const isCancelled = appointment_status === "CANCEL";
  const canModify = appointment_status === "CONFIRMED";

  const handleCancelAppointment = () => {
    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("appointment")
        .update({ appointment_status: "CANCEL" })
        .eq("id", id);

      if (error) {
        alert("Failed to cancel appointment: " + error.message);
      } else {
        setIsConfirmingCancel(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col justify-between w-full rounded-2xl border bg-card p-5 text-card-foreground shadow-sm hover:shadow-md transition duration-200">
      {/* 1. Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-border/60">
        <div className="flex items-center gap-3">
          {practitioner?.image ? (
            <Image
              src={practitioner.image}
              alt={practitionerFullName}
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-cover border"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary text-sm">
              {practitioner?.first_name?.[0] ?? "P"}
            </div>
          )}
          <div>
            <h3 className="font-semibold text-sm leading-tight text-foreground">
              {practitionerFullName}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">Practitioner</p>
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            statusColorMap[appointment_status] ?? "bg-muted text-muted-foreground"
          }`}
        >
          {appointment_status}
        </span>
      </div>

      {/* 2. Middle Content (flex-1 ensures uniform spacing) */}
      <div className="flex-1 py-4 space-y-3">
        <div>
          <h4 className="font-semibold text-sm text-foreground">
            {service?.service_name ?? "General Consultation"}
          </h4>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1 font-medium">
            <span>{service_mode?.service_method ?? "PHYSICAL"}</span>
            {service?.duration !== undefined && (
              <>
                <span>•</span>
                <span>{service.duration} mins</span>
              </>
            )}
            {service?.price !== undefined && (
              <>
                <span>•</span>
                <span>{formatPrice(service.price)}</span>
              </>
            )}
          </div>
        </div>

        {/* Schedule Box */}
        <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-1.5 border border-border/40">
          <div className="flex justify-between">
            <span className="text-muted-foreground font-medium">Date:</span>
            <span className="font-semibold text-foreground">
              {formatDate(appointment_date)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground font-medium">Time:</span>
            <span className="font-semibold text-foreground">
              {formatTime(start_time)} - {formatTime(end_time)}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-border/50">
            <span className="text-muted-foreground font-medium">Billing:</span>
            <span
              className={`font-semibold ${
                billing_status === "BILLED"
                  ? "text-emerald-600"
                  : "text-amber-600"
              }`}
            >
              {billing_status}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Footer: Unified Height Actions */}
      <div className="space-y-2 pt-3 border-t border-border/60">
        {/* Attendance status / Meet button */}
        <div className="h-9">
          {isCancelled ? (
            <div className="h-full flex items-center justify-center rounded-lg bg-muted/60 text-xs font-medium text-muted-foreground">
              Appointment Cancelled
            </div>
          ) : isOnline && google_meet_url ? (
            <a
              href={google_meet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-full flex items-center justify-center gap-2 w-full rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
              Join Google Meet
            </a>
          ) : isOnline ? (
            <div className="h-full flex items-center justify-center rounded-lg bg-muted/60 text-xs font-medium text-muted-foreground">
              Meet link will be provided soon
            </div>
          ) : (
            <div className="h-full flex items-center justify-center gap-1.5 rounded-lg bg-muted/40 text-xs font-medium text-muted-foreground border border-dashed border-border">
              <span>📍</span> In-Person Consultation
            </div>
          )}
        </div>

        {/* Reschedule / Cancel action buttons */}
        {canModify ? (
          <div className="h-8">
            {!isConfirmingCancel ? (
              <div className="grid grid-cols-2 gap-2 h-full">
                <Link
                  href={`/portal/appointments/${id}/edit`}
                  className="flex items-center justify-center rounded-lg border border-input bg-background text-xs font-medium hover:bg-muted transition"
                >
                  Reschedule
                </Link>
                <button
                  type="button"
                  onClick={() => setIsConfirmingCancel(true)}
                  className="flex items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 text-xs font-medium hover:bg-red-100 transition"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 h-full animate-in fade-in duration-150">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleCancelAppointment}
                  className="flex items-center justify-center rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition disabled:opacity-50"
                >
                  {isPending ? "Cancelling..." : "Confirm Cancel"}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setIsConfirmingCancel(false)}
                  className="flex items-center justify-center rounded-lg border border-input bg-background text-xs font-medium hover:bg-muted transition"
                >
                  Back
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-8 flex items-center justify-center text-[11px] text-muted-foreground">
            No further modifications allowed
          </div>
        )}
      </div>
    </div>
  );
}