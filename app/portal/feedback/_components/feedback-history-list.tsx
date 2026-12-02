"use client";

import { useState } from "react";
import { Star, MessageSquarePlus, Pencil, CalendarDays, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientFeedbackSessionItem } from "@/data-access/feedback";
import { AppointmentFeedbackDialog } from "@/app/portal/appointments/_components/appointment-feedback-dialog";
import { formatDate, formatTime } from "@/util/formatter";

interface FeedbackHistoryListProps {
  sessions: ClientFeedbackSessionItem[];
  initialFilter?: string;
}

export function FeedbackHistoryList({
  sessions,
  initialFilter = "all",
}: Readonly<FeedbackHistoryListProps>) {
  const [filter, setFilter] = useState<"all" | "submitted" | "pending">(
    initialFilter === "submitted" || initialFilter === "pending"
      ? initialFilter
      : "all",
  );
  const [selectedSession, setSelectedSession] =
    useState<ClientFeedbackSessionItem | null>(null);

  const submittedCount = sessions.filter((s) => Boolean(s.feedback)).length;
  const pendingCount = sessions.length - submittedCount;

  const filtered = sessions.filter((s) => {
    if (filter === "submitted") return Boolean(s.feedback);
    if (filter === "pending") return !s.feedback;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Completed Sessions
          </p>
          <p className="mt-1 text-2xl font-bold">{sessions.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Feedback Submitted
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {submittedCount}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Awaiting Feedback
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {pendingCount}
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All (${sessions.length})` },
            { key: "submitted", label: `Submitted (${submittedCount})` },
            { key: "pending", label: `Pending (${pendingCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              filter === tab.key
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:bg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Empty States */}
      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center space-y-2">
          <Star className="h-8 w-8 mx-auto text-muted-foreground/50" />
          <p className="text-sm font-semibold">No Completed Sessions Yet</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Once you complete a consultation session, you can share, review, edit, or delete your feedback here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-8 text-center space-y-2">
          <p className="text-sm font-semibold">No matching sessions</p>
          <p className="text-xs text-muted-foreground">
            Try switching the filter above to view your other completed sessions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.appointmentId}
              className="flex flex-col justify-between rounded-xl border bg-card p-5 space-y-4 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.serviceName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      with {item.practitionerName}
                    </p>
                  </div>
                  {item.feedback ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {item.feedback.rating}/5
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20">
                      Not Rated
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(item.appointmentDate)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(item.startTime)} – {formatTime(item.endTime)}
                  </span>
                </div>

                {item.feedback && (
                  <div className="rounded-lg bg-muted/40 border p-3 text-xs text-foreground/90">
                    {item.feedback.feedback_text ? (
                      <p className="whitespace-pre-wrap leading-relaxed">
                        &ldquo;{item.feedback.feedback_text}&rdquo;
                      </p>
                    ) : (
                      <p className="italic text-muted-foreground">
                        No written comment provided.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2 border-t border-border/60">
                <Button
                  type="button"
                  variant={item.feedback ? "outline" : "default"}
                  size="sm"
                  onClick={() => setSelectedSession(item)}
                  className="text-xs gap-1.5"
                >
                  {item.feedback ? (
                    <>
                      <Pencil className="h-3.5 w-3.5" />
                      View / Edit / Delete
                    </>
                  ) : (
                    <>
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Leave Feedback
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedSession && (
        <AppointmentFeedbackDialog
          key={`${selectedSession.appointmentId}-${selectedSession.feedback?.id ?? "new"}-${selectedSession.feedback?.rating ?? 5}`}
          open={Boolean(selectedSession)}
          onOpenChange={(open) => {
            if (!open) setSelectedSession(null);
          }}
          appointmentId={selectedSession.appointmentId}
          practitionerName={selectedSession.practitionerName}
          serviceName={selectedSession.serviceName}
          existingFeedback={selectedSession.feedback}
        />
      )}
    </div>
  );
}
