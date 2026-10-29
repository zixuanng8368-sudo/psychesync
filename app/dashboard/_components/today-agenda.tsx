import Link from "next/link";
import { formatTime } from "@/util/formatter";
import { AppointmentItem } from "@/type/appointment";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import Badge from "@/components/badge";
import {
  Calendar,
  Video,
  MapPin,
  Clock,
  ArrowRight,
  ExternalLink,
  CalendarCheck,
} from "lucide-react";

interface TodayAgendaProps {
  appointments: AppointmentItem[];
}

export function TodayAgenda({ appointments }: TodayAgendaProps) {
  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Today&apos;s Clinical Agenda</h2>
            <Badge variant="default" className="text-xs">
              {appointments.length} {appointments.length === 1 ? "Session" : "Sessions"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{todayFormatted}</p>
        </div>
        <Link
          href="/dashboard/appointment"
          className="inline-flex items-center text-xs font-medium text-primary hover:underline gap-1 self-start sm:self-auto"
        >
          <span>Open Full Calendar</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4">
        {appointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="rounded-full bg-primary/10 p-4 text-primary mb-3">
              <CalendarCheck className="h-8 w-8" />
            </div>
            <h3 className="text-base font-medium">No sessions scheduled today</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
              Your clinical calendar is open for today. You can catch up on unsigned SOAP notes, review client dossiers, or manage your availability.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/appointment">View Weekly Schedule</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {appointments.map((appt) => {
              const client = appt.client;
              const clientName = client
                ? [client.first_name, client.middle_name, client.last_name]
                    .filter(Boolean)
                    .join(" ")
                : "Client";
              const initials = client
                ? `${client.first_name?.[0] || ""}${client.last_name?.[0] || ""}`.toUpperCase()
                : "CL";

              const serviceMethod = appt.service_mode?.service_method || "PHYSICAL";
              const isOnline = serviceMethod === "ONLINE" || serviceMethod === "BOTH";

              const timeRange = `${formatTime(appt.start_time)} – ${formatTime(appt.end_time)}`;

              return (
                <div
                  key={appt.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <Avatar className="h-11 w-11 border">
                      <AvatarImage src={client?.image || ""} alt={clientName} />
                      <AvatarFallback className="font-semibold text-xs bg-primary/10 text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm">{clientName}</span>
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-md border border-blue-500/20">
                            <Video className="h-3 w-3" />
                            Online Call
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/20">
                            <MapPin className="h-3 w-3" />
                            In-Clinic
                          </span>
                        )}

                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                            appt.appointment_status === "COMPLETED"
                              ? "bg-muted text-muted-foreground border-border"
                              : "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20"
                          }`}
                        >
                          {appt.appointment_status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 font-medium text-foreground">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          {timeRange}
                        </span>
                        <span>•</span>
                        <span>{appt.service?.service_name || "Counselling Consultation"}</span>
                        {client?.phone_number && (
                          <>
                            <span>•</span>
                            <span>{client.phone_number}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end lg:self-auto shrink-0">
                    {isOnline && appt.appointment_status !== "CANCEL" && (
                      <Button
                        asChild
                        size="sm"
                        className="bg-teal-600 hover:bg-teal-700 text-white font-medium shadow-sm"
                      >
                        <Link href={`/dashboard/appointment/${appt.id}/call`}>
                          <Video className="h-3.5 w-3.5 mr-1.5" />
                          Join Call
                        </Link>
                      </Button>
                    )}

                    <Button asChild size="sm" variant="outline">
                      <Link href={`/dashboard/appointment/${appt.id}`}>
                        <span>Workspace</span>
                        <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
