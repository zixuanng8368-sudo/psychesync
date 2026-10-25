import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Folder,
  FolderPlus,
  Mail,
  Phone,
  User,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getClientDetailById } from "@/data-access/client";
import { getClientCases } from "@/data-access/case";
import { requireRole } from "@/lib/auth";
import { formatDate, formatFullName } from "@/util/formatter";
import { MessageButton } from "@/components/inbox/message-button";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";

export default async function ClientDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);

  const [clientRes, casesRes] = await Promise.all([
    getClientDetailById(id),
    getClientCases(id),
  ]);

  const client = clientRes.data;
  if (!client) {
    notFound();
  }

  const cases = casesRes.data || [];
  const activeCase = cases.find((c) => c.case_status === "OPEN");

  const clientName = formatFullName(
    client.first_name,
    client.middle_name,
    client.last_name,
  );

  const clientProfileData = Array.isArray(client.client_profile)
    ? client.client_profile[0]
    : client.client_profile;

  return (
    <main className="w-full max-w-7xl mx-auto px-6 py-4 flex flex-col space-y-6">
      {/* Return button */}
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-1.5 -ml-2 text-xs">
          <Link href="/dashboard/client">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Clients</span>
          </Link>
        </Button>
      </div>

      {/* Client Dossier Header Card */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 border border-border">
              <AvatarImage src={client.image || ""} />
              <AvatarFallback className="font-bold text-lg bg-primary/10 text-primary">
                {clientName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {clientName}
                </h1>
                <span className="inline-flex items-center rounded-sm bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                  Client Record
                </span>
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

          <div className="flex items-center gap-2 self-start md:self-center">
            <MessageButton
              practitionerId={userProfileId}
              clientId={client.id}
              navigatePrefix="/dashboard/inbox"
              variant="outline"
              size="sm"
            />
            <NewCaseDialog
              clientId={client.id}
              clientName={clientName}
            />
          </div>
        </div>
      </div>

      {/* Active Case Banner / Quick Access */}
      {activeCase ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5">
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
          <h2 className="text-sm font-semibold text-foreground">No Active Case Currently Open</h2>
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

      {/* Main Grid: Cases List & Client Profile Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Cases Catalog */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Folder className="h-4 w-4" />
              <span>All Clinical Cases ({cases.length})</span>
            </h2>
          </div>

          <div className="space-y-3">
            {cases.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                No clinical cases found for this client.
              </p>
            ) : (
              cases.map((c) => {
                const isOpen = c.case_status === "OPEN";

                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-foreground">
                            {c.case_title}
                          </h3>
                          <span
                            className={`inline-flex items-center rounded-sm px-2 py-0.2 text-[10px] font-semibold ${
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

                      <Button variant="outline" size="sm" asChild className="gap-1 text-xs shrink-0">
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

        {/* Right 1 Col: Client Profile & Emergency Contact */}
        <div className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <User className="h-4 w-4" />
            <span>Demographic & Emergency Info</span>
          </h2>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
            <div className="space-y-2.5">
              <span className="font-semibold text-foreground block text-xs">
                General Information
              </span>
              <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                <div>
                  <span className="block text-[10px] uppercase">Gender</span>
                  <span className="font-medium text-foreground">
                    {clientProfileData?.gender || "Not Specified"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase">Marital Status</span>
                  <span className="font-medium text-foreground">
                    {clientProfileData?.marital_status || "Not Specified"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase">Race</span>
                  <span className="font-medium text-foreground">
                    {clientProfileData?.race || "Not Specified"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase">Religion</span>
                  <span className="font-medium text-foreground">
                    {clientProfileData?.religion || "Not Specified"}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-2.5">
              <span className="font-semibold text-foreground block text-xs">
                Emergency Contact
              </span>
              {clientProfileData?.emergency_name ? (
                <div className="space-y-1.5 text-muted-foreground">
                  <p className="font-medium text-foreground">
                    {clientProfileData.emergency_name}
                  </p>
                  {clientProfileData.emergency_relationship && (
                    <p className="text-[11px]">
                      Relationship: {clientProfileData.emergency_relationship}
                    </p>
                  )}
                  {clientProfileData.emergency_contact && (
                    <p className="flex items-center gap-1 text-[11px]">
                      <Phone className="h-3 w-3" />
                      {clientProfileData.emergency_contact}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground text-[11px]">
                  No emergency contact details provided on file.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
