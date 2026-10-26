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
import { formatFullName } from "@/util/formatter";
import {
  AlertCircle,
  ExternalLink,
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
      {/* 1. Metric Cards */}
      <ClientMetricsCards metrics={metrics} />

      {/* 2. Search & Filters */}
      <ClientFilterBar />

      {/* 3. Client Table */}
      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
            <UserX className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {isFiltered ? "No matching clients found" : "No clients assigned"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1">
            {isFiltered
              ? "No clients match your filter criteria. Try resetting your search or filter options."
              : "You currently have no clients assigned to your care."}
          </p>
        </div>
      ) : (
        <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-6 py-3.5">
                  Client
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Phone
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Email
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Cases
                </th>
                <th scope="col" className="px-6 py-3.5">
                  Emergency Contact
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
                        <Avatar className="h-8 w-8 shrink-0 border border-border">
                          <AvatarImage src={client.image ?? ""} alt={fullName} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                            {fullName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <Link
                          href={`/dashboard/client/${client.id}`}
                          className="font-medium text-foreground hover:text-primary hover:underline underline-offset-4"
                        >
                          {fullName}
                        </Link>
                      </div>
                    </td>

                    {/* 2. Phone */}
                    <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                      {client.phone_number || "—"}
                    </td>

                    {/* 3. Email */}
                    <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                      {client.email || "—"}
                    </td>

                    {/* 4. Cases */}
                    <td className="px-6 py-4">
                      {client.active_case ? (
                        <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-medium max-w-[220px]">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0 animate-pulse" />
                          <span className="truncate">
                            {client.active_case.case_title}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-sm bg-muted text-muted-foreground px-2 py-0.5 text-xs">
                          No Case
                        </span>
                      )}
                    </td>

                    {/* 5. Emergency Contact */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {hasEmergency ? (
                        <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-xs font-medium">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {client.emergency_contact_name}
                            {client.emergency_contact_relationship &&
                              ` (${client.emergency_contact_relationship})`}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2 py-0.5 text-xs font-medium">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>Missing</span>
                        </span>
                      )}
                    </td>

                    {/* 6. Actions */}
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
