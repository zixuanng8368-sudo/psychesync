import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getUserConversations } from "@/data-access/inbox";
import { InboxShell } from "@/components/inbox/inbox-shell";

export default async function ClientInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { userProfileId } = await requireRole(["CLIENT"]);
  const { id: defaultConversationId } = await searchParams;
  const { data: conversations } = await getUserConversations();

  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Consultation Inbox
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Confidential 1-on-1 messaging with your assigned mental healthcare practitioners.
          </p>
        </div>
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
          currentUserRole="CLIENT"
          defaultConversationId={defaultConversationId}
        />
      </Suspense>
    </main>
  );
}
