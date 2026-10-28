import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageButton } from "@/components/inbox/message-button";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";
import { formatDate } from "@/util/formatter";
import { Calendar, Mail, Phone } from "lucide-react";
import { ClientDossierCase } from "@/type/clients";
import CreateClientAppointmentDialog from "./create-client-appointment-dialog";

interface ClientDossierHeaderProps {
  clientId: string;
  clientName: string;
  email: string | null;
  phoneNumber: string | null;
  image: string | null;
  createdAt: string;
  hasActiveCase: boolean;
  practitionerProfileId: string;
  cases?: ClientDossierCase[];
}

export default function ClientDossierHeader({
  clientId,
  clientName,
  email,
  phoneNumber,
  image,
  createdAt,
  hasActiveCase,
  practitionerProfileId,
  cases = [],
}: Readonly<ClientDossierHeaderProps>) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <Avatar className="h-16 w-16 border border-border shrink-0">
            <AvatarImage src={image ?? ""} alt={clientName} />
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
                Client Record
              </span>
              {hasActiveCase && (
                <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Active Case
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              {email && (
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {email}
                </span>
              )}
              {phoneNumber && (
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {phoneNumber}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Client since {formatDate(createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
          <CreateClientAppointmentDialog
            clientId={clientId}
            clientName={clientName}
            cases={cases}
            practitionerProfileId={practitionerProfileId}
          />
          <NewCaseDialog clientId={clientId} clientName={clientName} />
          <MessageButton
            practitionerId={practitionerProfileId}
            clientId={clientId}
            navigatePrefix="/dashboard/inbox"
            variant="outline"
            size="sm"
          />
        </div>
      </div>
    </div>
  );
}
