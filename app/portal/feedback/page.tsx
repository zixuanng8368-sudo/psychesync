import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getClientFeedbackHistory } from "@/data-access/feedback";
import { FeedbackHistoryList } from "./_components/feedback-history-list";
import { FeedbackHistorySkeleton } from "./_components/feedback-skeleton";

async function FeedbackHistoryContent({ filter }: { filter?: string }) {
  const { sessions, error } = await getClientFeedbackHistory();

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-6 text-sm text-destructive">
        {error}
      </div>
    );
  }

  return <FeedbackHistoryList sessions={sessions} initialFilter={filter} />;
}

export default async function ClientFeedbackPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ filter?: string }>;
}>) {
  await requireRole(["CLIENT"]);
  const { filter } = await searchParams;

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Session Feedback
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          View, edit, or delete feedback you have shared for completed consultations.
        </p>
      </div>

      <Suspense fallback={<FeedbackHistorySkeleton />}>
        <FeedbackHistoryContent filter={filter} />
      </Suspense>
    </main>
  );
}
