import { getClients } from "@/data-access/client";
import { ClientListItem } from "@/type/clients";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { MessageButton } from "@/components/inbox/message-button";

export default async function ClientPage() {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-7xl flex-col px-6 py-4">
      <div className="mb-6 flex flex-col">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Assigned Clients
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your client roster and initiate direct clinical messaging.
        </p>
      </div>

      <Suspense fallback={<ClientListSkeleton />}>
        <ClientContainer practitionerProfileId={userProfileId} />
      </Suspense>
    </main>
  );
}

async function ClientContainer({
  practitionerProfileId,
}: {
  practitionerProfileId: string;
}) {
  const { data, error } = await getClients();

  if (error) {
    return (
      <p className="text-destructive">
        Failed to load clients. Please try again later.
      </p>
    );
  }

  return (
    <ClientList
      clients={data ?? []}
      practitionerProfileId={practitionerProfileId}
    />
  );
}

function ClientListSkeleton() {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <tr>
            <th scope="col" className="px-6 py-3.5">
              Client
            </th>
            <th scope="col" className="px-6 py-3.5">
              Email
            </th>
            <th scope="col" className="px-6 py-3.5">
              Phone
            </th>
            <th scope="col" className="px-6 py-3.5">
              Joined
            </th>
            <th scope="col" className="px-6 py-3.5 text-right">
              Action
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <tr key={index}>
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </td>
              <td className="px-6 py-4">
                <Skeleton className="h-4 w-44" />
              </td>
              <td className="px-6 py-4">
                <Skeleton className="h-4 w-28" />
              </td>
              <td className="px-6 py-4">
                <Skeleton className="h-4 w-24" />
              </td>
              <td className="px-6 py-4">
                <div className="flex justify-end">
                  <Skeleton className="h-4 w-10" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClientList({
  clients,
  practitionerProfileId,
}: Readonly<{
  clients: ClientListItem[];
  practitionerProfileId: string;
}>) {
  if (clients.length === 0) {
    return <p className="text-muted-foreground">No clients found.</p>;
  }

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <tr>
            <th scope="col" className="px-6 py-3.5">
              Client
            </th>
            <th scope="col" className="px-6 py-3.5">
              Email
            </th>
            <th scope="col" className="px-6 py-3.5">
              Phone
            </th>
            <th scope="col" className="px-6 py-3.5">
              Joined
            </th>
            <th scope="col" className="px-6 py-3.5 text-right">
              Action
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {clients.map((client) => {
            const fullName = [
              client.first_name,
              client.middle_name,
              client.last_name,
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <tr
                key={client.id}
                className="transition-colors hover:bg-muted/40"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {client.image ? (
                      <Image
                        src={client.image}
                        alt={fullName}
                        width={32}
                        height={32}
                        className="h-8 w-8 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                        {client.first_name?.[0]?.toUpperCase() ?? "U"}
                      </div>
                    )}

                    <span className="font-medium text-foreground">
                      {fullName}
                    </span>
                  </div>
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">
                  {client.email ?? "—"}
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">
                  {client.phone_number ?? "—"}
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">
                  {new Date(client.created_at).toLocaleDateString()}
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <MessageButton
                      clientId={client.id}
                      practitionerId={practitionerProfileId}
                      navigatePrefix="/dashboard/inbox"
                      buttonText="Message"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-primary hover:text-primary hover:bg-primary/10"
                    />
                    <Link
                      href={`/dashboard/client/${client.id}`}
                      className="font-medium text-primary underline-offset-4 hover:underline text-xs"
                    >
                      View
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
