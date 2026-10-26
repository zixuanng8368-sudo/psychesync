import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Folder,
  Lock,
  Mail,
  Phone,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getClientDossierById } from "@/data-access/client";
import { requireRole } from "@/lib/auth";
import { formatDate, formatFullName } from "@/util/formatter";
import ClientDemographicsCard from "@/app/dashboard/client/[id]/_components/client-demographics-card";
import ClientAppointmentHistory from "@/app/dashboard/client/[id]/_components/client-appointment-history";

export default async function AdminClientDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  await requireRole(["ADMIN"]);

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
          <Link href="/admin/client">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Patients</span>
          </Link>
        </Button>
      </div>

      {/* Admin Patient Header Card */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 border border-border shrink-0">
              <AvatarImage src={client.image ?? ""} alt={clientName} />
              <AvatarFallback className="font-bold text-lg bg-primary/10 text-primary">
                {clientName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {clientName}
                </h1>
                <span className="inline-flex items-center rounded-sm bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                  Patient File (Admin Oversight)
                </span>
                {activeCase && (
                  <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Active Episode
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                {client.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {client.email}
                  </span>
                )}
                {client.phone_number && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {client.phone_number}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Client since {formatDate(client.created_at)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Left 2 Cols | Right 1 Col */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Cases & Consultations */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section: Clinical Cases (Admin Overview) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Folder className="h-4 w-4" />
                <span>Therapeutic Episodes ({cases.length})</span>
              </h2>

              <span className="flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-sm">
                <Lock className="h-3 w-3" />
                <span>SOAP notes confidential to clinician</span>
              </span>
            </div>

            <div className="space-y-3">
              {cases.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
                  <p className="text-xs text-muted-foreground">
                    No clinical cases registered for this patient.
                  </p>
                </div>
              ) : (
                cases.map((c) => {
                  const isOpen = c.case_status === "OPEN";

                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-xs space-y-2"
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

          {/* Section: Consultation Attendance History */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <span>Consultation Attendance Log ({appointments.length})</span>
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
