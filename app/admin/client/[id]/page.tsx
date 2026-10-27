import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Mail,
  Phone,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getClientDossierById } from "@/data-access/client";
import { requireRole } from "@/lib/auth";
import { formatDate, formatFullName } from "@/util/formatter";
import AdminClientDossierTabs from "./_components/admin-client-dossier-tabs";

export default async function AdminClientDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  await requireRole(["ADMIN"]);

  const { data: client, error } = await getClientDossierById(id);

  if (error || !client) {
    notFound();
  }

  const { cases, appointments, client_profile, invoices, financialSummary } =
    client;
  const activeCase = cases.find((c) => c.case_status === "OPEN");

  const clientName = formatFullName(
    client.first_name,
    client.middle_name,
    client.last_name,
  );

  const primaryPractitionerName =
    activeCase?.practitioner
      ? `${activeCase.practitioner.first_name} ${activeCase.practitioner.last_name}`
      : null;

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
            <span>Back to Clients</span>
          </Link>
        </Button>
      </div>

      {/* Admin Client Header Card */}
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
                  Client Record (Admin)
                </span>
                {activeCase && (
                  <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Active Case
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

      {/* 5-Tab Carepatron-Style Admin Dossier View */}
      <AdminClientDossierTabs
        clientId={client.id}
        clientName={clientName}
        firstName={client.first_name}
        middleName={client.middle_name}
        lastName={client.last_name}
        email={client.email}
        phoneNumber={client.phone_number}
        createdAt={client.created_at}
        profile={client_profile}
        cases={cases}
        appointments={appointments}
        invoices={invoices}
        financialSummary={financialSummary}
        assignedPractitionerName={primaryPractitionerName}
      />
    </main>
  );
}
