"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Video, MapPin } from "lucide-react";
import {
  formatDate,
  formatFullName,
  formatPrice,
  formatTime,
} from "@/util/formatter";
import { AppointmentItem } from "@/type/appointment";
import { MessageButton } from "@/components/inbox/message-button";
import { AppointmentFeedbackDialog } from "./appointment-feedback-dialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const statusColorMap: Record<string, string> = {
  CONFIRMED: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  COMPLETED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  CANCEL: "bg-destructive/10 text-destructive border-destructive/20",
  NO_SHOW: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  "NO SHOW": "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  REJECTED: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
};

export function AppointmentCard({
  appointment,
  autoOpenFeedback = false,
}: Readonly<{ appointment: AppointmentItem; autoOpenFeedback?: boolean }>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(autoOpenFeedback);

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
    feedback,
  } = appointment;

  const practitionerFullName = formatFullName(
    practitioner?.first_name,
    practitioner?.middle_name,
    practitioner?.last_name,
  );

  const isOnline = service_mode?.service_method === "ONLINE";
  const isCancelled = appointment_status === "CANCEL";
  const isCompleted = appointment_status === "COMPLETED";

  // Future check: only future sessions can be cancelled or rescheduled
  const sessionDateTime = new Date(
    `${appointment_date}T${start_time.slice(0, 5)}:00`,
  );
  const isFuture = sessionDateTime > new Date();
  const canModify = appointment_status === "CONFIRMED" && isFuture;

  const handleCancelAppointment = () => {
    startTransition(async () => {
      const response = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to cancel appointment.");
        setIsConfirmingCancel(false);
        return;
      }

      toast.success("Appointment successfully cancelled.");
      setIsConfirmingCancel(false);
      router.refresh();
    });
  };

  return (
    <>
      <div className="flex flex-col justify-between w-full rounded-2xl border bg-card p-5 text-card-foreground shadow-sm hover:shadow-md transition duration-200">
        {/* 1. Header: Practitioner profile & status badge */}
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
            {appointment_status === "NO_SHOW" ? "NO SHOW" : appointment_status}
          </span>
        </div>

        {/* 2. Middle Content: Service & Schedule Details */}
        <div className="flex-1 py-4 space-y-3">
          <div>
            <h4 className="font-semibold text-sm text-foreground">
              {service?.service_name ?? "General Counselling"}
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
                {formatTime(start_time)} – {formatTime(end_time)}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-border/50">
              <span className="text-muted-foreground font-medium">Billing:</span>
              <span
                className={`font-semibold ${
                  billing_status === "BILLED"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : billing_status === "INVOICED"
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
                }`}
              >
                {billing_status === "BILLED"
                  ? "Billed"
                  : billing_status === "INVOICED"
                  ? "Invoiced"
                  : "Unbilled"}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Footer: Consultation meeting / Feedback / Action Buttons */}
        <div className="space-y-2 pt-3 border-t border-border/60">
          {/* Telehealth / Attendance Row */}
          <div className="min-h-9 flex items-center">
            {isCancelled ? (
              <div className="w-full py-2 flex items-center justify-center rounded-lg bg-muted/60 text-xs font-medium text-muted-foreground">
                Appointment Cancelled
              </div>
            ) : isCompleted ? (
              feedback ? (
                <button
                  type="button"
                  onClick={() => setIsFeedbackOpen(true)}
                  className="w-full flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 hover:bg-amber-500/15 transition"
                >
                  <span className="flex items-center gap-1 font-semibold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {feedback.rating}/5 Rated
                  </span>
                  <span className="text-[11px] font-medium underline underline-offset-2">
                    View / Edit
                  </span>
                </button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFeedbackOpen(true)}
                  className="w-full text-xs font-semibold gap-1.5 border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  Leave Session Feedback
                </Button>
              )
            ) : isOnline ? (
              <Link
                href={`/portal/appointments/${id}/call`}
                className="py-2 flex items-center justify-center gap-2 w-full rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90 transition"
              >
                <Video className="w-3.5 h-3.5" />
                Enter Telehealth Room
              </Link>
            ) : (
              <div className="w-full py-2 flex items-center justify-center gap-1.5 rounded-lg bg-muted/40 text-xs font-medium text-muted-foreground border border-dashed border-border">
                <MapPin className="h-3.5 w-3.5" />
                <span>In-Person Clinical Consultation</span>
              </div>
            )}
          </div>

          {/* Quick Action: Direct Clinical Messaging */}
          {practitioner?.id && appointment.client?.id && (
            <MessageButton
              clientId={appointment.client.id}
              practitionerId={practitioner.id}
              navigatePrefix="/portal/inbox"
              buttonText="Message Practitioner"
              size="sm"
              variant="outline"
              className="w-full text-xs"
            />
          )}

          {/* Reschedule / Cancel Actions (Future CONFIRMED only) */}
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
                    className="flex items-center justify-center rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-xs font-medium hover:bg-destructive/10 transition"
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
                    className="flex items-center justify-center rounded-lg bg-destructive text-destructive-foreground text-xs font-semibold hover:opacity-90 transition disabled:opacity-50"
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
            !isCompleted &&
            !isCancelled && (
              <div className="h-8 flex items-center justify-center text-[11px] text-muted-foreground">
                Modifications closed (Session in-progress or past)
              </div>
            )
          )}
        </div>
      </div>

      {/* Session Feedback Dialog */}
      {isFeedbackOpen && (
        <AppointmentFeedbackDialog
          open={isFeedbackOpen}
          onOpenChange={setIsFeedbackOpen}
          appointmentId={id}
          practitionerName={practitionerFullName}
          serviceName={service?.service_name ?? "General Counselling"}
          existingFeedback={feedback ?? null}
        />
      )}
    </>
  );
}
