import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getUserConversations } from "@/data-access/inbox";
import { InboxShell } from "@/components/inbox/inbox-shell";
import { InboxSkeleton } from "@/components/inbox/inbox-skeleton";

export default async function PractitionerInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { userProfileId, role } = await requireRole(["PRACTITIONER", "ADMIN"]);
  const { id: defaultConversationId } = await searchParams;
  const { data: conversations } = await getUserConversations();

  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Clinical Inbox
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Communicate securely with your assigned clients regarding consultations and ongoing therapy cases.
          </p>
        </div>
      </div>

      <Suspense fallback={<InboxSkeleton />}>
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
