"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  Building2,
  Mail,
  Phone,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Loader2,
  FileText,
  Star,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Badge from "@/components/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  formatDate,
  formatTime,
  formatPrice,
  formatFullName,
} from "@/util/formatter";
import { AppointmentItem } from "@/type/appointment";
import { MessageButton } from "@/components/inbox/message-button";
import { toast } from "sonner";
import { SoapNoteEditor } from "@/components/clinical-notes/soap-note-editor";
import { MoveCaseDialog } from "@/components/cases/move-case-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { CaseItem } from "@/type/case";

interface AppointmentDetailViewProps {
  appointment: AppointmentItem;
  practitionerId: string;
  initialNote?: ClinicalNoteItem | null;
  linkedCase?: CaseItem | null;
  clientCases?: CaseItem[];
}

export function AppointmentDetailView({
  appointment,
  practitionerId,
  initialNote,
  linkedCase,
  clientCases = [],
}: Readonly<AppointmentDetailViewProps>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const clientName = formatFullName(
    appointment.client?.first_name,
    appointment.client?.middle_name,
    appointment.client?.last_name,
  );

  const isOnline = appointment.service_mode?.service_method === "ONLINE";
  const isCompleted = appointment.appointment_status === "COMPLETED";
  const isCancelled =
    appointment.appointment_status === "CANCEL" ||
    appointment.appointment_status === "REJECTED";
  const isNoShow =
    appointment.appointment_status === "NO_SHOW" ||
    appointment.appointment_status === "NO SHOW";

  // Status confirmation dialog state
  const [pendingStatus, setPendingStatus] = useState<
    "COMPLETED" | "NO_SHOW" | "CANCEL" | null
  >(null);

  // Status handler (Client mutation - no server actions)
  const handleStatusChange = (
    newStatus: "COMPLETED" | "NO_SHOW" | "CANCEL",
  ) => {
    setPendingStatus(newStatus);
  };

  const confirmStatusChange = () => {
    if (!pendingStatus) return;

    const statusLabels: Record<string, string> = {
      COMPLETED: "completed",
      NO_SHOW: "no-show",
      CANCEL: "cancelled",
    };

    const targetStatus = pendingStatus;
    startTransition(async () => {
      const response = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus }),
      });
      const res = await response.json();
      setPendingStatus(null);
      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to update appointment status.");
        return;
      }

      toast.success(
        `Appointment successfully marked as ${statusLabels[targetStatus]}.`,
      );
      router.refresh();
    });
  };

  return (
    <div className="w-full flex flex-col gap-6 py-2">
      {/* Back button and page title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/dashboard/appointment"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Appointments Calendar
        </Link>

        {/* Status indicator badge */}
        <div>
          {isCompleted && (
            <Badge variant="success">
              <CheckCircle className="h-3.5 w-3.5 mr-1" />
              Completed
            </Badge>
          )}
          {isNoShow && (
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5 mr-1" />
              No Show
            </span>
          )}
          {isCancelled && (
            <Badge variant="destructive">
              <XCircle className="h-3.5 w-3.5 mr-1" />
              Cancelled
            </Badge>
          )}
          {!isCompleted && !isNoShow && !isCancelled && (
            <span className="inline-flex items-center rounded-full border border-blue-300 bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <Clock className="h-3.5 w-3.5 mr-1" />
              Upcoming Session
            </span>
          )}
        </div>
      </div>

            {/* 1. Unified Client & Actions Header Card */}
      <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Minimal Client Details */}
        <div className="flex items-center gap-3.5">
          <Avatar className="h-12 w-12 border border-border shrink-0">
            <AvatarImage
              src={appointment.client?.image ?? ""}
              alt={clientName}
            />
            <AvatarFallback className="text-sm font-bold bg-primary/10 text-primary">
              {clientName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Client
              </span>
            </div>
            <h2 className="text-base font-bold tracking-tight text-foreground leading-tight">
              {clientName}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-0.5">
              {appointment.client?.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {appointment.client.email}
                </span>
              )}
              {appointment.client?.phone_number && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {appointment.client.phone_number}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Consolidated Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          {/* Telehealth Room Button (if Online Session) */}
          {isOnline && !isCancelled && (
            <Button
              type="button"
              asChild
              size="sm"
              className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs gap-1.5 h-8 shadow-xs"
            >
              <Link href={`/dashboard/appointment/${appointment.id}/call`}>
                <Video className="h-3.5 w-3.5" />
                <span>Enter Telehealth Room</span>
              </Link>
            </Button>
          )}

          {/* Clinical Status Actions */}
          <div className="flex items-center gap-1.5">
            {!isCompleted && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("COMPLETED")}
                disabled={isPending}
                className="h-8 px-2.5 text-xs font-medium hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-400 gap-1"
              >
                <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                <span>Complete</span>
              </Button>
            )}

            {!isNoShow && !isCompleted && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("NO_SHOW")}
                disabled={isPending}
                className="h-8 px-2.5 text-xs font-medium hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-400 gap-1"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                <span>No Show</span>
              </Button>
            )}

            {!isCancelled && !isCompleted && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("CANCEL")}
                disabled={isPending}
                className="h-8 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/10 gap-1"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
            )}
          </div>

          {/* Client Messaging & Dossier Links */}
          {appointment.client?.id && (
            <div className="flex items-center gap-1.5 border-l border-border pl-2">
              <MessageButton
                clientId={appointment.client.id}
                practitionerId={practitionerId}
                navigatePrefix="/dashboard/inbox"
                buttonText="Message"
                size="sm"
                className="h-8 px-2.5 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                asChild
                className="h-8 px-2.5 text-xs gap-1"
              >
                <Link href={`/dashboard/client/${appointment.client.id}`}>
                  <FileText className="h-3 w-3" />
                  <span>Dossier</span>
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Compact Appointment & Case Overview Strip */}
      <div className="rounded-xl border border-border bg-muted/30 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        {/* Left: Schedule, Service, Mode & Billing */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Date & Time */}
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <span>{formatDate(appointment.appointment_date)}</span>
            <span className="text-muted-foreground">•</span>
            <Clock className="h-3 w-3 text-muted-foreground" />
            <span>
              {formatTime(appointment.start_time)} – {formatTime(appointment.end_time)}
            </span>
            <span className="text-muted-foreground">({appointment.service?.duration ?? 60}m)</span>
          </div>

          {/* Service & Price */}
          <div className="flex items-center gap-1 text-muted-foreground">
            <span className="font-medium text-foreground">
              {appointment.service?.service_name ?? "Clinical Consultation"}
            </span>
            <span>•</span>
            <span>{formatPrice(appointment.service?.price)}</span>
          </div>

          {/* Mode */}
          <div className="flex items-center gap-1 font-medium">
            {isOnline ? (
              <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                <Video className="h-3 w-3" />
                Telehealth
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Building2 className="h-3 w-3" />
                In-Clinic
              </span>
            )}
          </div>

          {/* Billing Status Badge */}
          <div>
            <span
              className={`inline-flex items-center rounded-sm px-1.5 py-0.2 text-[10px] font-semibold border ${
                appointment.billing_status === "BILLED"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                  : appointment.billing_status === "INVOICED"
                  ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                  : "bg-muted text-muted-foreground border-border"
              }`}
            >
              {appointment.billing_status === "BILLED"
                ? "Billed"
                : appointment.billing_status === "INVOICED"
                ? "Invoiced"
                : "Unbilled"}
            </span>
          </div>
        </div>

        {/* Right: Clinical Case Assignment */}
        <div className="flex items-center gap-2 shrink-0 self-end md:self-center border-t md:border-t-0 md:border-l border-border pt-2 md:pt-0 md:pl-3">
          {linkedCase ? (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-[11px]">Case:</span>
              <span className="font-semibold text-foreground truncate max-w-[140px] sm:max-w-[200px]">
                {linkedCase.case_title}
              </span>
              <span className="inline-flex items-center rounded-sm px-1.5 py-0.2 text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                ● {linkedCase.case_status}
              </span>
              {appointment.client?.id && (
                <Button variant="ghost" size="sm" asChild className="h-6 px-1.5 text-[11px] gap-1 text-primary">
                  <Link href={`/dashboard/client/${appointment.client.id}/case/${linkedCase.id}`}>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <span className="text-muted-foreground text-[11px] italic">
              Standalone Session
            </span>
          )}

          {appointment.client?.id && (
            <MoveCaseDialog
              appointmentId={appointment.id}
              currentCaseId={appointment.case_id || null}
              clientCases={clientCases}
            />
          )}
        </div>
      </div>

      {/* 3. SOAP Clinical Note Editor (Elevated to Prime Centerpiece Position) */}
      <div className="w-full">
        <SoapNoteEditor
          appointmentId={appointment.id}
          initialNote={initialNote}
        />
      </div>

      {/* 4. Client Session Feedback Card (If completed) */}
      {isCompleted && (
        <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
  
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Client Session Feedback
              </h3>
            </div>
            {appointment.feedback && (
              <span className="text-xs text-muted-foreground">
                Submitted {formatDate(appointment.feedback.created_at)}
              </span>
            )}
          </div>

          {appointment.feedback ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= appointment.feedback!.rating
                          ? "text-amber-400 fill-amber-400"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-bold text-foreground">
                  {appointment.feedback.rating} / 5
                </span>
              </div>

              {appointment.feedback.feedback_text ? (
                <div className="rounded-lg bg-muted/20 border p-3.5 text-xs text-foreground leading-relaxed italic">
                  &ldquo;{appointment.feedback.feedback_text}&rdquo;
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Client left a star rating without written comments.
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed p-4 text-center">
              <p className="text-xs text-muted-foreground">
                The client has not yet submitted feedback for this completed consultation.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Clinical Session Action Confirmation Dialog */}
      <Dialog
        open={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open) setPendingStatus(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {pendingStatus === "COMPLETED" && (
                <>
                  <CheckCircle className="h-5 w-5 text-emerald-600" />
                  <span>Mark as Completed</span>
                </>
              )}
              {pendingStatus === "NO_SHOW" && (
                <>
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  <span>Mark as No Show</span>
                </>
              )}
              {pendingStatus === "CANCEL" && (
                <>
                  <XCircle className="h-5 w-5 text-destructive" />
                  <span>Cancel Appointment</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-muted-foreground leading-relaxed">
              {pendingStatus === "COMPLETED" &&
                "Are you sure you want to mark this consultation session as completed? This confirms that the session took place and allows the client to leave feedback."}
              {pendingStatus === "NO_SHOW" &&
                "Are you sure you want to mark this appointment as a no-show? This records that the client was absent without prior notice."}
              {pendingStatus === "CANCEL" &&
                "Are you sure you want to cancel this appointment? This action will formally record the consultation as cancelled."}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPendingStatus(null)}
              disabled={isPending}
            >
              Keep as is
            </Button>
            <Button
              type="button"
              size="sm"
              variant={
                pendingStatus === "CANCEL"
                  ? "destructive"
                  : pendingStatus === "NO_SHOW"
                  ? "secondary"
                  : "default"
              }
              className={
                pendingStatus === "COMPLETED"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : pendingStatus === "NO_SHOW"
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : ""
              }
              onClick={confirmStatusChange}
              disabled={isPending}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {pendingStatus === "COMPLETED" && "Confirm Completion"}
              {pendingStatus === "NO_SHOW" && "Confirm No-Show"}
              {pendingStatus === "CANCEL" && "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
