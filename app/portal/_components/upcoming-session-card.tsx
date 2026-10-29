import Link from "next/link";
import { ClientUpcomingSession } from "@/type/dashboard";
import { formatDate, formatTime } from "@/util/formatter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Video,
  MapPin,
  Clock,
  ArrowRight,
  CalendarHeart,
  Sparkles,
} from "lucide-react";

interface UpcomingSessionCardProps {
  session: ClientUpcomingSession | null;
}

export function UpcomingSessionCard({ session }: UpcomingSessionCardProps) {
  if (!session) {
    return (
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-teal-500/10 via-card to-background p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Prioritize Your Well-Being</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              No upcoming counselling sessions scheduled
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Continuity in your therapeutic process supports lasting personal growth. Whenever you feel ready, schedule your next consultation with one of our licensed clinicians.
            </p>
          </div>

          <div className="shrink-0">
            <Button
              asChild
              size="lg"
              className="bg-teal-600 hover:bg-teal-700 text-white shadow-md font-medium px-6"
            >
              <Link href="/portal/appointments/new">
                <CalendarHeart className="h-4 w-4 mr-2" />
                Book an Appointment
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const practitioner = session.practitioner;
  const practitionerName = practitioner
    ? [practitioner.first_name, practitioner.middle_name, practitioner.last_name]
        .filter(Boolean)
        .join(" ")
    : "Your Clinician";
  const initials = practitioner
    ? `${practitioner.first_name?.[0] || ""}${practitioner.last_name?.[0] || ""}`.toUpperCase()
    : "CL";

  const isOnline =
    session.service_mode?.service_method === "ONLINE" ||
    session.service_mode?.service_method === "BOTH";

  // Compute friendly date badge
  const apptDate = new Date(`${session.appointment_date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = apptDate.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  let relativeDayBadge = formatDate(session.appointment_date);
  let isToday = false;

  if (diffDays === 0) {
    relativeDayBadge = "Today";
    isToday = true;
  } else if (diffDays === 1) {
    relativeDayBadge = "Tomorrow";
  } else if (diffDays > 1 && diffDays <= 6) {
    relativeDayBadge = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(apptDate);
  }

  const timeRange = `${formatTime(session.start_time)} – ${formatTime(session.end_time)}`;

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm relative overflow-hidden">
      {/* Accent top line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-primary to-blue-500" />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <h2 className="text-base font-semibold tracking-tight">Next Scheduled Consultation</h2>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              isToday
                ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 animate-pulse border border-teal-500/30"
                : "bg-muted text-foreground border"
            }`}
          >
            {isToday && <span className="h-2 w-2 rounded-full bg-teal-500" />}
            {relativeDayBadge} at {formatTime(session.start_time)}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <Avatar className="h-14 w-14 border-2 border-primary/20 shadow-sm">
            <AvatarImage src={practitioner?.image || ""} alt={practitionerName} />
            <AvatarFallback className="text-sm font-bold bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold">{practitionerName}</h3>
              {practitioner?.specialization && (
                <span className="text-xs text-muted-foreground font-medium">
                  • {practitioner.specialization}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {session.service?.service_name || "Counselling Consultation"}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {timeRange} ({session.service?.duration || 60} mins)
              </span>
            </div>

            <div className="pt-1">
              {isOnline ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                  <Video className="h-3 w-3" />
                  Online Voice / Video Consultation
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  <MapPin className="h-3 w-3" />
                  In-Clinic Consultation Room
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto shrink-0">
          {isOnline && (
            <Button
              asChild
              size="default"
              className="bg-teal-600 hover:bg-teal-700 text-white font-medium shadow-sm"
            >
              <Link href={`/portal/appointments/${session.id}/call`}>
                <Video className="h-4 w-4 mr-2" />
                Join Video Call
              </Link>
            </Button>
          )}

          <Button asChild size="default" variant="outline">
            <Link href="/portal/appointments">
              <span>View Details</span>
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
