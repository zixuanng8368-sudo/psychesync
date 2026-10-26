import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ExternalLink,
  Folder,
  FolderPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getClientDossierById } from "@/data-access/client";
import { requireRole } from "@/lib/auth";
import { formatDate, formatFullName } from "@/util/formatter";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";
import ClientDossierHeader from "./_components/client-dossier-header";
import ClientDemographicsCard from "./_components/client-demographics-card";
import ClientAppointmentHistory from "./_components/client-appointment-history";

export default async function ClientDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);

  const { data: client, error } = await getClientDossierById(id);

  if (error || !client) {
    notFound();
  }

  const { cases, appointments, client_profile } = client;
  const activeCase = cases.find((c) => c.case_status === "OPEN");

  const clientName = formatFullName(
    client.first_name,
    client.middle_name,
    client.last_name,
  );

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Back navigation */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1.5 -ml-2 text-xs"
        >
          <Link href="/dashboard/client">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Clients</span>
          </Link>
        </Button>
      </div>

      {/* Client Dossier Header Card */}
      <ClientDossierHeader
        clientId={client.id}
        clientName={clientName}
        email={client.email}
        phoneNumber={client.phone_number}
        image={client.image}
        createdAt={client.created_at}
        hasActiveCase={Boolean(activeCase)}
        practitionerProfileId={userProfileId}
      />

      {/* Active Case Banner / Quick Access */}
      {activeCase ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Active Episode of Care
                </span>
                <span className="text-xs text-muted-foreground">
                  Initiated on {formatDate(activeCase.opened_date)}
                </span>
              </div>
              <h2 className="text-lg font-bold text-foreground">
                {activeCase.case_title}
              </h2>
              {activeCase.case_description && (
                <p className="text-xs text-muted-foreground line-clamp-2 max-w-2xl">
                  {activeCase.case_description}
                </p>
              )}
            </div>

            <Button asChild size="sm" className="gap-1.5 shrink-0">
              <Link href={`/dashboard/client/${client.id}/case/${activeCase.id}`}>
                <span>Open Case Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
          <Folder className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
          <h2 className="text-sm font-semibold text-foreground">
            No Active Case Currently Open
          </h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-3">
            This client has no active cases. Booking an appointment or clicking below will initiate a new episode of care.
          </p>
          <NewCaseDialog
            clientId={client.id}
            clientName={clientName}
            trigger={
              <Button size="sm" variant="outline" className="gap-1.5 text-xs">
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Start New Case</span>
              </Button>
            }
          />
        </div>
      )}

      {/* Main Grid: Left 2 Cols (Cases & Appointments) | Right 1 Col (Demographics & Emergency) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section: Clinical Cases */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Folder className="h-4 w-4" />
              <span>All Clinical Cases ({cases.length})</span>
            </h2>

            <div className="space-y-3">
              {cases.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
                  <p className="text-xs text-muted-foreground">
                    No clinical cases recorded for this client.
                  </p>
                </div>
              ) : (
                cases.map((c) => {
                  const isOpen = c.case_status === "OPEN";

                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold text-foreground">
                              {c.case_title}
                            </h3>
                            <span
                              className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-semibold ${
                                isOpen
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                                  : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20"
                              }`}
                            >
                              ● {c.case_status}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span>Opened {formatDate(c.opened_date)}</span>
                            {c.closed_date && (
                              <span>• Closed {formatDate(c.closed_date)}</span>
                            )}
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="gap-1 text-xs shrink-0"
                        >
                          <Link href={`/dashboard/client/${client.id}/case/${c.id}`}>
                            <span>Workspace</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </Button>
                      </div>

                      {c.case_description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {c.case_description}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Section: Appointment Attendance History */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <span>Consultation Attendance History ({appointments.length})</span>
            </h2>

            <ClientAppointmentHistory appointments={appointments} />
          </div>
        </div>

        {/* Right 1 Col: Demographics & Emergency Next-of-Kin */}
        <div>
          <ClientDemographicsCard
            profile={client_profile}
            clientId={client.id}
          />
        </div>
      </div>
    </main>
  );
}
