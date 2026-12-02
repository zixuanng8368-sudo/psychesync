"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle,
  Clock,
  ArrowLeft,
  Loader2,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AssessmentAssignment,
  AssessmentQuestion,
  AssessmentTemplate,
} from "@/type/assessment";
import { toast } from "sonner";
import { formatFullName } from "@/util/formatter";

interface AssessmentTakingFormProps {
  assignment: AssessmentAssignment;
}

export function AssessmentTakingForm({
  assignment,
}: Readonly<AssessmentTakingFormProps>) {
  const [isSubmitting, startSubmitting] = useTransition();
  const [isCompleted, setIsCompleted] = useState(false);

  const template = assignment.template as AssessmentTemplate;
  const questions = (template?.questions || []) as AssessmentQuestion[];
  const practitioner = assignment.practitioner;
  const practitionerName = formatFullName(
    practitioner?.first_name,
    practitioner?.middle_name,
    practitioner?.last_name
  );

  // Map of questionId -> { selectedIndex, label, score, textResponse }
  const [answers, setAnswers] = useState<
    Record<
      string,
      {
        selectedOptionIndex?: number | null;
        selectedOptionLabel?: string | null;
        score: number;
        textResponse?: string | null;
        subscaleId?: string | null;
      }
    >
  >({});

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).filter((k) => {
    const a = answers[k];
    return a && (a.selectedOptionIndex != null || Boolean(a.textResponse?.trim()));
  }).length;
  const progressPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const handleSelectOption = (
    qId: string,
    optIdx: number,
    label: string,
    score: number,
    subscaleId?: string | null
  ) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        selectedOptionIndex: optIdx,
        selectedOptionLabel: label,
        score,
        subscaleId,
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Check required questions
    const unanswered = questions.filter((q) => {
      if (!q.is_required) return false;
      const ans = answers[q.id];
      if (!ans) return true;
      if (q.question_type === "TEXT") {
        return !ans.textResponse?.trim();
      }
      return ans.selectedOptionIndex == null;
    });

    if (unanswered.length > 0) {
      toast.error(
        `Please answer all questions before submitting (${unanswered.length} remaining).`
      );
      return;
    }

    startSubmitting(async () => {
      const response = await fetch(
        `/api/assessments/assignments/${assignment.id}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers }),
        },
      );
      const res = await response.json();

      if (response.ok && res.success) {
        setIsCompleted(true);
        toast.success("Assessment submitted successfully.");
      } else {
        toast.error(res.error || "Failed to submit assessment.");
      }
    });
  };

  if (isCompleted) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-500/20">
          <CheckCircle className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            Thank you for completing this assessment
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Your responses have been securely delivered to{" "}
            <span className="font-medium text-foreground">
              {practitionerName || "your practitioner"}
            </span>
            . They will review your responses and discuss the results during your next consultation.
          </p>
        </div>
        <div className="pt-4">
          <Button asChild>
            <Link href="/portal/assessments">Return to Assessments</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-24">
      {/* Top Header Card */}
      <div className="rounded-xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="gap-1.5 -ml-2 text-xs"
          >
            <Link href="/portal/assessments">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Assessments</span>
            </Link>
          </Button>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>~{template?.estimated_minutes || 5} minutes</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {template?.title}
          </h1>
          {template?.description && (
            <p className="text-xs sm:text-sm text-muted-foreground">
              {template.description}
            </p>
          )}
        </div>

        {template?.instructions && (
          <div className="p-3.5 rounded-lg bg-muted/40 border text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <span className="font-semibold block text-foreground mb-1">
              Instructions:
            </span>
            {template.instructions}
          </div>
        )}

        {assignment.practitioner_notes && (
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 text-xs text-muted-foreground">
            <span className="font-semibold block text-primary mb-0.5">
              Personal note from {practitionerName || "your practitioner"}:
            </span>
            {assignment.practitioner_notes}
          </div>
        )}
      </div>

      {/* Questions Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {questions.map((q, idx) => {
          const selected = answers[q.id];

          return (
            <div
              key={q.id}
              className={`rounded-xl border bg-card p-5 shadow-xs transition-colors space-y-3 ${
                selected ? "border-primary/30" : "hover:border-border"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="text-xs font-bold text-muted-foreground mt-0.5 w-5">
                    {idx + 1}.
                  </span>
                  <p className="text-sm sm:text-base font-medium leading-snug">
                    {q.prompt}
                  </p>
                </div>
                {q.is_required && (
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold shrink-0">
                    Required
                  </span>
                )}
              </div>

              {q.description && (
                <p className="text-xs text-muted-foreground pl-7">
                  {q.description}
                </p>
              )}

              {/* Question response input */}
              {q.question_type === "TEXT" ? (
                <div className="pt-1 pl-7">
                  <Textarea
                    placeholder="Type your response here..."
                    value={selected?.textResponse || ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: {
                          selectedOptionIndex: null,
                          selectedOptionLabel: null,
                          score: 0,
                          textResponse: e.target.value,
                          subscaleId: q.subscale_id,
                        },
                      }))
                    }
                    rows={3}
                    className="text-xs sm:text-sm"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-7">
                  {q.options.map((opt, optIdx) => {
                    const isChecked = selected?.selectedOptionIndex === optIdx;

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          handleSelectOption(
                            q.id,
                            optIdx,
                            opt.label,
                            opt.score,
                            q.subscale_id
                          )
                        }
                        className={`flex items-center justify-between p-3 rounded-lg border text-left text-xs sm:text-sm transition-all cursor-pointer ${
                          isChecked
                            ? "border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary"
                            : "border-border bg-background hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ml-2 ${
                            isChecked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {isChecked && (
                            <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Sticky Bottom Bar */}
        <div className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur-sm p-4 z-10 shadow-lg">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="text-xs font-medium">
                <span className="text-primary font-bold">{answeredCount}</span> of{" "}
                {totalQuestions} answered
              </div>
              <div className="hidden sm:block w-36 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || answeredCount < totalQuestions}
              className="gap-2 px-6"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Submit Assessment</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
