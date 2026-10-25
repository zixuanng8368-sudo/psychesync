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
  DollarSign,
  User,
  Mail,
  Phone,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Edit2,
  Loader2,
  FileText,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  updateAppointmentStatus,
  updateAppointmentMeetingUrl,
} from "@/data-mutate/appointment";
import { toast } from "sonner";
import { SoapNoteEditor } from "@/components/clinical-notes/soap-note-editor";
import { MoveCaseDialog } from "@/components/cases/move-case-dialog";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { CaseItem } from "@/type/case";
import { Folder } from "lucide-react";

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
  const [meetingUrl, setMeetingUrl] = useState(
    appointment.google_meet_url ?? "",
  );
  const [isEditingMeetingUrl, setIsEditingMeetingUrl] = useState(false);
  const [isUpdatingUrl, setIsUpdatingUrl] = useState(false);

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

  // Status handler (Client mutation - no server actions)
  const handleStatusChange = (
    newStatus: "COMPLETED" | "NO_SHOW" | "CANCEL",
  ) => {
    const statusLabels: Record<string, string> = {
      COMPLETED: "completed",
      NO_SHOW: "no-show",
      CANCEL: "cancelled",
    };

    if (
      !confirm(
        `Are you sure you want to mark this appointment as ${statusLabels[newStatus]}?`,
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await updateAppointmentStatus(appointment.id, newStatus);
      if (!res.success) {
        toast.error(res.error ?? "Failed to update appointment status.");
        return;
      }

      toast.success(
        `Appointment successfully marked as ${statusLabels[newStatus]}.`,
      );
      router.refresh();
    });
  };

  // Meeting URL update handler (Client mutation - no server actions)
  const handleSaveMeetingUrl = async () => {
    setIsUpdatingUrl(true);
    const res = await updateAppointmentMeetingUrl(appointment.id, meetingUrl);
    setIsUpdatingUrl(false);

    if (!res.success) {
      toast.error(res.error ?? "Failed to update meeting link.");
      return;
    }

    toast.success("Meeting link updated successfully.");
    setIsEditingMeetingUrl(false);
    router.refresh();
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

      {/* Main Grid: Details & Clinical Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Client Card & Session Details */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Client Information Card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase mb-4">
              Client Profile
            </h3>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14 border-2 border-primary/20">
                  <AvatarImage
                    src={appointment.client?.image ?? ""}
                    alt={clientName}
                  />
                  <AvatarFallback className="text-base font-bold bg-primary/10 text-primary">
                    {clientName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <h2 className="text-lg font-bold tracking-tight text-foreground">
                    {clientName}
                  </h2>
                  <div className="flex flex-col gap-0.5 text-xs text-muted-foreground mt-1">
                    {appointment.client?.email && (
                      <span className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {appointment.client.email}
                      </span>
                    )}
                    {appointment.client?.phone_number && (
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {appointment.client.phone_number}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons for Client */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {appointment.client?.id && (
                  <>
                    <MessageButton
                      clientId={appointment.client.id}
                      practitionerId={practitionerId}
                      navigatePrefix="/dashboard/inbox"
                      buttonText="Message Client"
                      size="sm"
                      className="flex-1 sm:flex-initial"
                    />

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      asChild
                      className="flex-1 sm:flex-initial gap-1.5 text-xs"
                    >
                      <Link href={`/dashboard/client/${appointment.client.id}`}>
                        <FileText className="h-3.5 w-3.5" />
                        Client Record
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Consultation Session Details */}
          <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col gap-4">
            <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase">
              Appointment Overview
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Service */}
              <div className="rounded-lg bg-muted/20 border p-3.5">
                <span className="text-xs text-muted-foreground font-medium">
                  Service
                </span>
                <p className="text-sm font-bold text-foreground mt-0.5">
                  {appointment.service?.service_name ?? "General Counselling"}
                </p>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <span>{appointment.service?.duration ?? 60} minutes</span>
                  <span>•</span>
                  <span>{formatPrice(appointment.service?.price)}</span>
                </div>
              </div>

              {/* Delivery Mode */}
              <div className="rounded-lg bg-muted/20 border p-3.5">
                <span className="text-xs text-muted-foreground font-medium">
                  Delivery Mode
                </span>
                <div className="flex items-center gap-2 mt-1">
                  {isOnline ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
                      <Video className="h-4 w-4" />
                      Online Consultation (Telehealth)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      <Building2 className="h-4 w-4" />
                      Physical (In-Clinic Consultation)
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {isOnline
                    ? "Conducted via video/audio conference."
                    : "Conducted in-person at the clinic."}
                </p>
              </div>

              {/* Date & Time */}
              <div className="rounded-lg bg-muted/20 border p-3.5">
                <span className="text-xs text-muted-foreground font-medium">
                  Date & Scheduled Slot
                </span>
                <p className="text-sm font-bold text-foreground mt-0.5 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" />
                  {formatDate(appointment.appointment_date)}
                </p>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTime(appointment.start_time)} –{" "}
                  {formatTime(appointment.end_time)}
                </p>
              </div>

              {/* Billing Status */}
              <div className="rounded-lg bg-muted/20 border p-3.5">
                <span className="text-xs text-muted-foreground font-medium">
                  Billing Status
                </span>
                <div className="mt-1">
                  {appointment.billing_status === "BILLED" ? (
                    <Badge variant="success">Billed</Badge>
                  ) : (
                    <Badge variant="outline">Unbilled</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {appointment.billing_status === "BILLED"
                    ? "Included in issued/paid invoice."
                    : "Pending billing settlement."}
                </p>
              </div>
            </div>
          </div>

          {/* Linked Clinical Case Management Card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Folder className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Clinical Case Assignment
                </h3>
              </div>

              {appointment.client?.id && (
                <MoveCaseDialog
                  appointmentId={appointment.id}
                  currentCaseId={appointment.case_id || null}
                  clientCases={clientCases}
                />
              )}
            </div>

            {linkedCase ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg bg-muted/20 border p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">
                      {linkedCase.case_title}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-sm px-2 py-0.2 text-[10px] font-semibold ${
                        linkedCase.case_status === "OPEN"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-zinc-500/10 text-zinc-600"
                      }`}
                    >
                      ● {linkedCase.case_status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Opened on {formatDate(linkedCase.opened_date)}
                    {linkedCase.case_description && ` • ${linkedCase.case_description}`}
                  </p>
                </div>

                {appointment.client?.id && (
                  <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs shrink-0">
                    <Link href={`/dashboard/client/${appointment.client.id}/case/${linkedCase.id}`}>
                      <span>Case Workspace</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-dashed p-4 text-xs">
                <div>
                  <p className="font-medium text-foreground">Standalone Consultation Session</p>
                  <p className="text-muted-foreground mt-0.5">
                    This appointment is currently not assigned to any formal clinical case.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Embedded SOAP Clinical Session Note Editor */}
          <SoapNoteEditor
            appointmentId={appointment.id}
            initialNote={initialNote}
          />

          {/* Client Session Feedback Card */}
          {isCompleted && (
            <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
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
        </div>

        {/* Right Column (1 Col): Meeting Link & Status Actions */}
        <div className="flex flex-col gap-6">
          {/* Telehealth Meeting Card */}
          {isOnline && (
            <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase flex items-center gap-1.5">
                <Video className="h-4 w-4 text-primary" />
                Telehealth Link
              </h3>

              {appointment.google_meet_url ? (
                <div className="flex flex-col gap-3">
                  <Button
                    type="button"
                    asChild
                    className="w-full gap-2 font-semibold"
                  >
                    <a
                      href={appointment.google_meet_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Join Google Meet
                    </a>
                  </Button>

                  {!isEditingMeetingUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setIsEditingMeetingUrl(true)}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Edit Meeting Link
                    </Button>
                  ) : (
                    <div className="flex flex-col gap-2 pt-2 border-t">
                      <Input
                        type="url"
                        value={meetingUrl}
                        onChange={(e) => setMeetingUrl(e.target.value)}
                        placeholder="https://meet.google.com/..."
                        className="text-xs h-8"
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="xs"
                          onClick={handleSaveMeetingUrl}
                          disabled={isUpdatingUrl}
                          className="flex-1 text-xs"
                        >
                          {isUpdatingUrl && (
                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          )}
                          Save
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            setMeetingUrl(appointment.google_meet_url ?? "");
                            setIsEditingMeetingUrl(false);
                          }}
                          className="text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-muted-foreground">
                    No meeting link has been attached to this session yet.
                  </p>
                  <Input
                    type="url"
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="text-xs h-8"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveMeetingUrl}
                    disabled={isUpdatingUrl || !meetingUrl.trim()}
                    className="w-full text-xs font-semibold"
                  >
                    {isUpdatingUrl && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                    )}
                    Add Meeting Link
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Clinical Status Actions Card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col gap-4">
            <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase">
              Clinical Session Actions
            </h3>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Update the appointment status according to the attendance and
              clinical outcome of this consultation.
            </p>

            <div className="flex flex-col gap-2 pt-1">
              {/* Mark Completed */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("COMPLETED")}
                disabled={isPending || isCompleted}
                className="w-full justify-start text-xs font-medium hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                <CheckCircle className="h-4 w-4 mr-2 text-emerald-600" />
                {isCompleted ? "Already Completed" : "Mark as Completed"}
              </Button>

              {/* Mark No Show */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("NO_SHOW")}
                disabled={isPending || isNoShow}
                className="w-full justify-start text-xs font-medium hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-400"
              >
                <AlertTriangle className="h-4 w-4 mr-2 text-amber-500" />
                {isNoShow ? "Marked as No Show" : "Mark as No Show"}
              </Button>

              {/* Cancel Appointment */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("CANCEL")}
                disabled={isPending || isCancelled}
                className="w-full justify-start text-xs font-medium text-destructive hover:bg-destructive/10"
              >
                <XCircle className="h-4 w-4 mr-2" />
                {isCancelled ? "Appointment Cancelled" : "Cancel Appointment"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
