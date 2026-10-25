import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Badge from "@/components/badge";
import Pagination from "@/components/pagination";
import SearchBar from "@/components/searchbar";
import {
  getPractitionersList,
  getPractitionerClinicMetrics,
  PractitionerServiceItem,
} from "@/data-access/practitioner";
import NewPractitionerButton from "./new-practitioner";
import DeletePractitionerDialog from "./delete-practitioner";
import EditPractitionerDialog from "./edit-practitioner";
import PractitionerDetailsDialog from "./practitioner-details-dialog";
import {
  CalendarCheck,
  FileBadge,
  Mail,
  Phone,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { DayOfWeek } from "@/type/availability";

const VALID_PAGE_SIZES = [10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 10;

interface PractitionerTableProps {
  currentPage: number;
  pageSize?: number;
  search: string;
}

export default async function PractitionerTable({
  currentPage,
  pageSize = DEFAULT_PAGE_SIZE,
  search,
}: Readonly<PractitionerTableProps>) {
  const safePageSize = VALID_PAGE_SIZES.includes(pageSize)
    ? pageSize
    : DEFAULT_PAGE_SIZE;

  // 1. Fetch clinic metrics and paginated list via server-only data-access
  const [metrics, listResult] = await Promise.all([
    getPractitionerClinicMetrics(),
    getPractitionersList({
      currentPage,
      pageSize: safePageSize,
      search,
    }),
  ]);

  const { totalClinicians, uniqueSpecializations, scheduledPractitionersCount } =
    metrics;
  const { practitioners, count } = listResult;

  const sanitizedSearch = search.trim();
  const isEmpty = practitioners.length === 0;

  return (
    <div className="space-y-6">
      {/* Top Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Total Clinicians
            </p>
            <h3 className="text-2xl font-bold tracking-tight text-foreground">
              {totalClinicians}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Specializations
            </p>
            <h3 className="text-2xl font-bold tracking-tight text-foreground">
              {uniqueSpecializations}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Active Schedules
            </p>
            <h3 className="text-2xl font-bold tracking-tight text-foreground">
              {scheduledPractitionersCount} / {totalClinicians}
            </h3>
          </div>
        </div>
      </div>

      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <SearchBar placeholder="Search by clinician name or email..." />
        <NewPractitionerButton />
      </div>

      {/* Empty State: No Practitioners in Database */}
      {isEmpty && !sanitizedSearch && (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
            <Users className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            No practitioners available
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground mb-6">
            Register your first clinic practitioner so they can manage counselling cases, clinical appointments, and clients.
          </p>
          <NewPractitionerButton />
        </div>
      )}

      {/* Empty State: No Search Matches */}
      {isEmpty && sanitizedSearch && (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
            <Search className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            No practitioners found
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground mb-6">
            No practitioners match{" "}
            <span className="font-semibold text-foreground">
              &quot;{sanitizedSearch}&quot;
            </span>
            . Try checking for typos or searching a different name.
          </p>
          <Button variant="outline" asChild size="sm">
            <Link href="/admin/practitioner">Clear Search</Link>
          </Button>
        </div>
      )}

      {/* Practitioners Directory Table */}
      {!isEmpty && (
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="min-w-[220px]">Practitioner</TableHead>
                <TableHead className="min-w-[160px]">Credentials & Focus</TableHead>
                <TableHead className="min-w-[120px]">License Number</TableHead>
                <TableHead className="min-w-[180px]">Assigned Services</TableHead>
                <TableHead className="min-w-[110px]">Availability</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {practitioners.map((practitioner) => {
                const profile = Array.isArray(practitioner.practitioner_profile)
                  ? practitioner.practitioner_profile[0] ?? null
                  : practitioner.practitioner_profile;

                const fullName = [
                  practitioner.first_name,
                  practitioner.middle_name,
                  practitioner.last_name,
                ]
                  .filter(Boolean)
                  .join(" ");

                const initials = [
                  practitioner.first_name?.[0],
                  practitioner.last_name?.[0],
                ]
                  .filter(Boolean)
                  .join("")
                  .toUpperCase() || "DR";

                const assignedServices: PractitionerServiceItem[] =
                  practitioner.practitioner_service
                    ?.map((ps) => {
                      const raw = ps.service;
                      return (Array.isArray(raw) ? raw[0] : raw) as PractitionerServiceItem | null;
                    })
                    .filter((s): s is PractitionerServiceItem => Boolean(s && s.id)) ?? [];

                const availabilityDaysCount =
                  new Set(
                    practitioner.availability?.map((a) => a.day_of_week) ?? [],
                  ).size;

                return (
                  <TableRow key={practitioner.id} className="hover:bg-muted/30">
                    {/* 1. Practitioner Identity */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border border-border shadow-2xs">
                          <AvatarImage
                            src={practitioner.image ?? undefined}
                            alt={fullName}
                          />
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                            {initials}
                          </AvatarFallback>
                        </Avatar>

                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">
                            {fullName}
                          </p>
                          <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                            {practitioner.email && (
                              <span className="flex items-center gap-1 truncate">
                                <Mail className="h-3 w-3 shrink-0" />
                                {practitioner.email}
                              </span>
                            )}
                            {practitioner.phone_number && (
                              <span className="flex items-center gap-1 text-[11px] truncate">
                                <Phone className="h-2.5 w-2.5 shrink-0" />
                                {practitioner.phone_number}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* 2. Credentials & Focus */}
                    <TableCell>
                      <div className="space-y-1">
                        {profile?.specialization ? (
                          <Badge variant="default" className="text-[11px]">
                            {profile.specialization}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            General Counselling
                          </span>
                        )}
                        {profile?.qualification && (
                          <p className="text-xs text-muted-foreground truncate max-w-[200px]" title={profile.qualification}>
                            {profile.qualification}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    {/* 3. License Number */}
                    <TableCell>
                      {profile?.license_number ? (
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded-md border bg-muted/40">
                          <FileBadge className="h-3 w-3 text-muted-foreground" />
                          {profile.license_number}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>

                    {/* 4. Assigned Services */}
                    <TableCell>
                      {assignedServices.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          None assigned
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
                          {assignedServices.slice(0, 2).map((s) => (
                            <Badge key={s.id} variant="outline" className="text-[10px] px-1.5 py-0">
                              {s.service_code || s.service_name}
                            </Badge>
                          ))}
                          {assignedServices.length > 2 && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 text-muted-foreground">
                              +{assignedServices.length - 2} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </TableCell>

                    {/* 5. Availability Status */}
                    <TableCell>
                      {availabilityDaysCount > 0 ? (
                        <Badge variant="success" className="text-[11px]">
                          {availabilityDaysCount} days / wk
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[11px] text-muted-foreground">
                          Not set
                        </Badge>
                      )}
                    </TableCell>

                    {/* 6. Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <PractitionerDetailsDialog
                          practitioner={{
                            ...practitioner,
                            practitioner_profile: profile,
                            availability: (practitioner.availability ?? []) as Array<{
                              id?: string;
                              day_of_week: DayOfWeek;
                              start_time: string;
                              end_time: string;
                            }>,
                          }}
                        />
                        <EditPractitionerDialog
                          practitioner={{
                            id: practitioner.id,
                            first_name: practitioner.first_name,
                            middle_name: practitioner.middle_name,
                            last_name: practitioner.last_name,
                            phone_number: practitioner.phone_number,
                            practitioner_profile: profile,
                            practitioner_service: practitioner.practitioner_service,
                          }}
                        />
                        <DeletePractitionerDialog
                          practitionerId={practitioner.id}
                          practitionerName={fullName}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination Controls */}
      {count > 0 && <Pagination count={count} />}
    </div>
  );
}
