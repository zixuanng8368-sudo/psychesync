"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileText,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { NoteLockBadge } from "./note-lock-badge";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { formatDate, formatTime } from "@/util/formatter";

interface CaseNotesTimelineProps {
  notes: ClinicalNoteItem[];
}

export function CaseNotesTimeline({ notes }: Readonly<CaseNotesTimelineProps>) {
  const [search, setSearch] = useState("");
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedNotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredNotes = notes.filter((n) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      (n.note_title && n.note_title.toLowerCase().includes(q)) ||
      (n.subjective && n.subjective.toLowerCase().includes(q)) ||
      (n.assessment && n.assessment.toLowerCase().includes(q)) ||
      (n.plan && n.plan.toLowerCase().includes(q))
    );
  });

  if (notes.length === 0) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center">
        <FileText className="h-10 w-10 text-muted-foreground/60 mb-3" />
        <h3 className="text-base font-semibold">No Clinical Notes Yet</h3>
        <p className="text-xs text-muted-foreground max-w-sm mt-1">
          Clinical notes authored during appointment consultations will automatically stream here in chronological order.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search notes by keywords, clinical observations, or plans..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filteredNotes.map((note) => {
          const isExpanded = expandedNotes[note.id] ?? false;
          const appt = note.appointment;

          return (
            <div
              key={note.id}
              className="rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-foreground">
                      {note.note_title || "Consultation Session Note"}
                    </h3>
                    {note.is_locked ? (
                      <NoteLockBadge lockedAt={note.locked_at} />
                    ) : (
                      <span className="inline-flex items-center rounded-sm bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400 border border-amber-500/20">
                        Draft (Unlocked)
                      </span>
                    )}
                  </div>
                  {appt && (
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(appt.appointment_date)} at {formatTime(appt.start_time)}
                      </span>
                      {appt.service?.service_name && (
                        <span>• {appt.service.service_name}</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {appt && (
                    <Button variant="ghost" size="sm" asChild className="h-8 gap-1 text-xs">
                      <Link href={`/dashboard/appointment/${appt.id}`}>
                        <span>Open Session</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleExpand(note.id)}
                    className="h-8 gap-1 text-xs"
                  >
                    <span>{isExpanded ? "Collapse" : "Read SOAP"}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-4 border-t border-border pt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                    <span className="font-semibold text-primary uppercase tracking-wider text-[10px]">
                      S — Subjective
                    </span>
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                      {note.subjective || "No subjective notes recorded."}
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                    <span className="font-semibold text-primary uppercase tracking-wider text-[10px]">
                      O — Objective
                    </span>
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                      {note.objective || "No objective notes recorded."}
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                    <span className="font-semibold text-primary uppercase tracking-wider text-[10px]">
                      A — Assessment
                    </span>
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                      {note.assessment || "No assessment notes recorded."}
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                    <span className="font-semibold text-primary uppercase tracking-wider text-[10px]">
                      P — Plan
                    </span>
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                      {note.plan || "No plan recorded."}
                    </p>
                  </div>

                  {note.additional && (
                    <div className="md:col-span-2 rounded-lg bg-muted/30 p-3 space-y-1">
                      <span className="font-semibold text-primary uppercase tracking-wider text-[10px]">
                        + Additional Notes & Collateral
                      </span>
                      <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                        {note.additional}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
