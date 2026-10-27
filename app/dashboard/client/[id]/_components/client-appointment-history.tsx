import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ClientDossierAppointment } from "@/type/clients";
import { formatDate, formatTime } from "@/util/formatter";
import {
  Calendar,
  ExternalLink,
  Laptop,
  MapPin,
} from "lucide-react";

interface ClientAppointmentHistoryProps {
  appointments: ClientDossierAppointment[];
}

export default function ClientAppointmentHistory({
  appointments,
}: Readonly<ClientAppointmentHistoryProps>) {
  if (appointments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
        <Calendar className="h-6 w-6 text-muted-foreground/60 mx-auto mb-2" />
        <p className="text-xs text-muted-foreground">
          No appointments recorded for this client yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {appointments.map((appt) => {
        const isCompleted = appt.appointment_status === "COMPLETED";
        const isConfirmed = appt.appointment_status === "CONFIRMED";
        const isCancelled = appt.appointment_status === "CANCEL";
        const isNoShow = appt.appointment_status === "NO_SHOW";

        const isOnline = appt.service_mode?.service_method === "ONLINE";

        return (
          <div
            key={appt.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:shadow-xs text-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground text-sm">
                  {appt.service?.service_name || "General Consultation"}
                </span>

                {/* Status Badge */}
                <span
                  className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-semibold ${
                    isCompleted
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                      : isConfirmed
                        ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20"
                        : isNoShow
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                          : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20"
                  }`}
                >
                  ● {appt.appointment_status}
                </span>

                {/* Mode Tag */}
                <span className="inline-flex items-center gap-1 rounded-sm bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                  {isOnline ? (
                    <>
                      <Laptop className="h-3 w-3" />
                      <span>Online WebRTC</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="h-3 w-3" />
                      <span>Physical Clinic</span>
                    </>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-[11px]">
                <span className="font-medium text-foreground">
                  {formatDate(appt.appointment_date)}
                </span>
                <span>•</span>
                <span>
                  {formatTime(appt.start_time)} - {formatTime(appt.end_time)}
                </span>
                {appt.service?.duration && (
                  <>
                    <span>•</span>
                    <span>{appt.service.duration} mins</span>
                  </>
                )}
                {appt.practitioner && (
                  <>
                    <span>•</span>
                    <span>
                      Dr. {appt.practitioner.first_name}{" "}
                      {appt.practitioner.last_name}
                    </span>
                  </>
                )}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 px-2.5 text-xs gap-1 shrink-0 self-start sm:self-center"
            >
              <Link href={`/dashboard/appointment/${appt.id}`}>
                <span>Session Details</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </Button>
          </div>
        );
      })}
    </div>
  );
}
