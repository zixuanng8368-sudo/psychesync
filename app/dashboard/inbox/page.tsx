import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getUserConversations } from "@/data-access/inbox";
import { InboxShell } from "@/components/inbox/inbox-shell";

export default async function PractitionerInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { userProfileId, role } = await requireRole(["PRACTITIONER", "ADMIN"]);
  const { id: defaultConversationId } = await searchParams;
  const { data: conversations } = await getUserConversations();

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-7xl flex-col px-6 py-4">
      <div className="mb-6 flex flex-col">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Clinical Inbox
        </h1>
        {/* <p className="text-sm text-muted-foreground">
          Communicate securely with your assigned clients regarding consultations and ongoing therapy cases.
        </p> */}
      </div>

      <Suspense
        fallback={
          <div className="flex h-[500px] w-full items-center justify-center rounded-xl border border-border bg-card">
            <span className="text-sm text-muted-foreground animate-pulse">
              Loading inbox conversations...
            </span>
          </div>
        }
      >
        <InboxShell
          initialConversations={conversations ?? []}
          currentUserId={userProfileId}
          currentUserRole={role}
          defaultConversationId={defaultConversationId}
        />
      </Suspense>
    </main>
  );
}
