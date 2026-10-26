import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import Pagination from "@/components/pagination";
import { MessageButton } from "@/components/inbox/message-button";
import {
  getClientMetrics,
  getClientsPaginated,
} from "@/data-access/client";
import ClientMetricsCards from "./client-metrics";
import ClientFilterBar from "./client-filter-bar";
import { formatDate, formatFullName } from "@/util/formatter";
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  FolderHeart,
  Mail,
  Phone,
  ShieldCheck,
  UserX,
} from "lucide-react";

interface ClientTableProps {
  currentPage: number;
  pageSize?: number;
  search?: string;
  caseStatus?: string;
  gender?: string;
  emergencyStatus?: string;
  practitionerProfileId: string;
}

export default async function ClientTable({
  currentPage,
  pageSize = 10,
  search = "",
  caseStatus = "ALL",
  gender = "ALL",
  emergencyStatus = "ALL",
  practitionerProfileId,
}: Readonly<ClientTableProps>) {
  // Fetch metrics and paginated list concurrently
  const [metrics, paginatedData] = await Promise.all([
    getClientMetrics(practitionerProfileId),
    getClientsPaginated({
      page: currentPage,
      pageSize,
      search,
      caseStatus,
      gender,
      emergencyStatus,
      practitionerId: practitionerProfileId,
    }),
  ]);

  const { clients, count } = paginatedData;
  const isFiltered =
    Boolean(search) ||
    caseStatus !== "ALL" ||
    gender !== "ALL" ||
    emergencyStatus !== "ALL";

  return (
    <div className="space-y-6">
      {/* 1. Clinical KPI Metric Cards */}
      <ClientMetricsCards metrics={metrics} />

      {/* 2. Search & Multi-Dimensional Filters */}
      <ClientFilterBar />

      {/* 3. Client Roster Table or Empty State */}
      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
            <UserX className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {isFiltered ? "No matching clients found" : "No clients registered"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1">
            {isFiltered
              ? "No clients match your filter and search criteria. Try resetting your search or filter options."
              : "There are currently no registered clients in the clinic roster."}
          </p>
        </div>
      ) : (
        <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-6 py-3.5">
                  Client Profile
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Active Episode of Care
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Demographics
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Emergency Safety Status
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Consultations
                </th>
                <th scope="col" className="px-6 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {clients.map((client) => {
                const fullName = formatFullName(
                  client.first_name,
                  client.middle_name,
                  client.last_name,
                );

                const hasEmergency =
                  Boolean(client.emergency_contact_name?.trim()) &&
                  Boolean(client.emergency_contact_phone?.trim());

                return (
                  <tr
                    key={client.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    {/* 1. Client Identity */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 shrink-0 border border-border">
                          <AvatarImage src={client.image ?? ""} alt={fullName} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                            {fullName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <div className="space-y-0.5">
                          <Link
                            href={`/dashboard/client/${client.id}`}
                            className="font-medium text-foreground hover:text-primary hover:underline underline-offset-4"
                          >
                            {fullName}
                          </Link>
                          <div className="flex flex-col text-xs text-muted-foreground">
                            {client.email && (
                              <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3 shrink-0" />
                                <span className="truncate max-w-[180px]">
                                  {client.email}
                                </span>
                              </span>
                            )}
                            {client.phone_number && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3 shrink-0" />
                                <span>{client.phone_number}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Active Episode / Case */}
                    <td className="px-6 py-4">
                      {client.active_case ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-medium">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span className="truncate max-w-[180px]">
                              {client.active_case.case_title}
                            </span>
                          </span>
                          <p className="text-[11px] text-muted-foreground">
                            Since {formatDate(client.active_case.opened_date)}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center rounded-sm bg-muted text-muted-foreground px-2 py-0.5 text-xs">
                            No Active Case
                          </span>
                          {(client.total_cases ?? 0) > 0 && (
                            <p className="text-[11px] text-muted-foreground">
                              {client.total_cases} past case(s)
                            </p>
                          )}
                        </div>
                      )}
                    </td>

                    {/* 3. Demographics */}
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-xs">
                        <span className="inline-flex items-center rounded-sm bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                          {client.gender || "Not specified"}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span>Joined {formatDate(client.created_at)}</span>
                        </div>
                      </div>
                    </td>

                    {/* 4. Emergency Contact Safety Status */}
                    <td className="px-6 py-4">
                      {hasEmergency ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-xs font-medium">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>Verified</span>
                          </span>
                          <p className="text-[11px] text-muted-foreground truncate max-w-[180px]">
                            {client.emergency_contact_name}
                            {client.emergency_contact_relationship &&
                              ` (${client.emergency_contact_relationship})`}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2 py-0.5 text-xs font-medium">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>Missing Contact</span>
                        </span>
                      )}
                    </td>

                    {/* 5. Consultations Summary */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5 text-xs">
                        <p className="font-medium text-foreground">
                          {client.completed_appointments_count ?? 0} completed
                        </p>
                        {client.last_appointment_date ? (
                          <p className="text-[11px] text-muted-foreground">
                            Last: {formatDate(client.last_appointment_date)}
                          </p>
                        ) : (
                          <p className="text-[11px] text-muted-foreground">
                            No sessions attended
                          </p>
                        )}
                      </div>
                    </td>

                    {/* 6. Quick Actions */}
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <MessageButton
                          clientId={client.id}
                          practitionerId={practitionerProfileId}
                          navigatePrefix="/dashboard/inbox"
                          buttonText="Message"
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-primary hover:text-primary hover:bg-primary/10"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="h-8 px-2.5 text-xs gap-1"
                        >
                          <Link href={`/dashboard/client/${client.id}`}>
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. Pagination */}
      <Pagination count={count} />
    </div>
  );
}
