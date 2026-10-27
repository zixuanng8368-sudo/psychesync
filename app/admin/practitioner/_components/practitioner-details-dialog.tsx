"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Badge from "@/components/badge";
import {
  Briefcase,
  Calendar,
  Clock,
  Eye,
  FileBadge,
  GraduationCap,
  Mail,
  Phone,
  Sparkles,
} from "lucide-react";
import { DAYS_OF_WEEK, DAY_LABELS, DayOfWeek } from "@/type/availability";

export interface ServiceDetail {
  id: string;
  service_name: string;
  service_code: string;
  duration: number;
  price: number;
  is_active: boolean;
}

export interface PractitionerDetailProps {
  practitioner: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    email: string | null;
    phone_number?: string | null;
    image: string | null;
    created_at: string;
    practitioner_profile?: {
      qualification: string | null;
      specialization: string | null;
      license_number: string | null;
      bio: string | null;
    } | null;
    practitioner_service?: Array<{
      service_id: string;
      service?: ServiceDetail | ServiceDetail[] | null;
    }> | null;
    availability?: Array<{
      id?: string;
      day_of_week: DayOfWeek;
      start_time: string;
      end_time: string;
    }> | null;
  };
}

export default function PractitionerDetailsDialog({
  practitioner,
}: Readonly<PractitionerDetailProps>) {
  const [open, setOpen] = useState(false);

  const fullName = [
    practitioner.first_name,
    practitioner.middle_name,
    practitioner.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  const initials = [practitioner.first_name?.[0], practitioner.last_name?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || "DR";

  const profile = practitioner.practitioner_profile;
  const assignedServices =
    practitioner.practitioner_service
      ?.map((ps) => (Array.isArray(ps.service) ? ps.service[0] : ps.service))
      .filter((s): s is ServiceDetail => !!s) ?? [];

  // Map availability into an index by day_of_week
  const availabilityMap = new Map<string, { start: string; end: string }>();
  if (practitioner.availability) {
    for (const record of practitioner.availability) {
      availabilityMap.set(record.day_of_week, {
        start: record.start_time.slice(0, 5),
        end: record.end_time.slice(0, 5),
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <Eye className="h-4 w-4" />
          <span className="sr-only">View Details</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Practitioner Dossier</DialogTitle>
          <DialogDescription>
            Clinical credentials, authorized services, and schedule coverage.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Header Card: Avatar + Identity */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-xl border bg-muted/20 p-4">
            <Avatar className="h-16 w-16 border-2 border-background shadow-xs">
              <AvatarImage src={practitioner.image ?? undefined} alt={fullName} />
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-lg">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-lg text-foreground truncate">
                  {fullName}
                </h3>
                {profile?.license_number && (
                  <Badge variant="outline">
                    <FileBadge className="mr-1 h-3 w-3" />
                    {profile.license_number}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {practitioner.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {practitioner.email}
                  </span>
                )}
                {practitioner.phone_number && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {practitioner.phone_number}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Joined {new Date(practitioner.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Clinical Credentials & Bio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                Qualification
              </div>
              <p className="text-sm font-medium text-foreground">
                {profile?.qualification || "Not specified"}
              </p>
            </div>

            <div className="rounded-lg border p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Specialization
              </div>
              <p className="text-sm font-medium text-foreground">
                {profile?.specialization || "General Counselling"}
              </p>
            </div>
          </div>

          {/* Biography */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Professional Biography
            </h4>
            <div className="rounded-lg border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
              {profile?.bio?.trim() || "No biography provided yet."}
            </div>
          </div>

          {/* Assigned Counselling Services */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-foreground">
                  Authorized Clinical Services
                </h4>
              </div>
              <Badge variant="outline">
                {assignedServices.length} {assignedServices.length === 1 ? "Service" : "Services"}
              </Badge>
            </div>

            {assignedServices.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No services currently assigned to this practitioner.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {assignedServices.map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center justify-between rounded-lg border bg-background p-3 text-sm shadow-2xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-medium text-foreground truncate">
                        {service.service_name}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {service.duration} mins • RM {Number(service.price).toFixed(2)}
                      </span>
                    </div>
                    <Badge variant="outline">{service.service_code}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weekly Availability Schedule */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-foreground">
                  Weekly Schedule & Working Hours
                </h4>
              </div>
              <Badge variant={availabilityMap.size > 0 ? "success" : "outline"}>
                {availabilityMap.size > 0
                  ? `${availabilityMap.size} Active Days`
                  : "Not Configured"}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DAYS_OF_WEEK.map((day) => {
                const schedule = availabilityMap.get(day);
                return (
                  <div
                    key={day}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-foreground">
                      {DAY_LABELS[day]}
                    </span>
                    {schedule ? (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {schedule.start} - {schedule.end}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Off</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
