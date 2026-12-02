"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Stethoscope,
  Target,
  Save,
  Loader2,
  Lock,
  FileCheck2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface ClinicalFormulationsCardProps {
  caseId: string;
  initialDiagnosis: string | null;
  initialTreatmentPlan: string | null;
  isClosed: boolean;
  onSaved?: () => void;
}

/**
 * Gracefully extracts plain text from either plain text strings
 * or legacy serialized TipTap JSONContent objects.
 */
function extractPlainText(raw: string | null): string {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      parsed.type === "doc" &&
      Array.isArray(parsed.content)
    ) {
      const extractTextFromNode = (node: { text?: string; content?: unknown[] }): string => {
        if (node.text) return node.text;
        if (node.content && Array.isArray(node.content)) {
          return node.content
            .map((child) => extractTextFromNode(child as { text?: string; content?: unknown[] }))
            .join("");
        }
        return "";
      };

      return parsed.content
        .map((p: unknown) => extractTextFromNode(p as { text?: string; content?: unknown[] }))
        .filter(Boolean)
        .join("\n");
    }
  } catch {
    // String is already plain text
  }
  return raw;
}

export function ClinicalFormulationsCard({
  caseId,
  initialDiagnosis,
  initialTreatmentPlan,
  isClosed,
  onSaved,
}: Readonly<ClinicalFormulationsCardProps>) {
  const router = useRouter();
  const [diagnosis, setDiagnosis] = useState<string>(
    extractPlainText(initialDiagnosis),
  );
  const [treatmentPlan, setTreatmentPlan] = useState<string>(
    extractPlainText(initialTreatmentPlan),
  );
  const [isSaving, startSaving] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (isClosed) {
      toast.error("This case is closed and locked as read-only.");
      return;
    }

    startSaving(async () => {
      const response = await fetch(`/api/cases/${caseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagnosis: diagnosis.trim() || null,
          treatmentPlan: treatmentPlan.trim() || null,
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error || "Failed to save clinical formulations.");
        return;
      }

      toast.success("Clinical formulations and treatment plan saved successfully.");
      onSaved?.();
      router.refresh();
    });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Stethoscope className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Clinical Formulations & Treatment Plan
            </h3>
            <p className="text-xs text-muted-foreground">
              Working DSM-5 / ICD-11 diagnostic assessment and therapeutic intervention goals.
            </p>
          </div>
        </div>

        {isClosed ? (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-md">
            <Lock className="h-3.5 w-3.5" />
            <span>Read-Only (Case Closed)</span>
          </div>
        ) : (
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="gap-1.5 text-xs"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>Save Clinical Formulations</span>
              </>
            )}
          </Button>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* 1. Diagnostic Formulation */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <Stethoscope className="h-3.5 w-3.5 text-primary" />
            <span>Diagnostic Formulation (DSM-5 / ICD-11)</span>
          </label>
          <Textarea
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            disabled={isClosed}
            placeholder="Document formal clinical diagnosis, severity specifiers, clinical observations, or differential considerations..."
            rows={4}
            className={`text-xs leading-relaxed resize-y ${
              isClosed ? "bg-muted/40 text-muted-foreground cursor-not-allowed" : "bg-background"
            }`}
          />
        </div>

        {/* 2. Treatment Plan & Goals */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <Target className="h-3.5 w-3.5 text-primary" />
            <span>Treatment Plan & Therapeutic Goals</span>
          </label>
          <Textarea
            value={treatmentPlan}
            onChange={(e) => setTreatmentPlan(e.target.value)}
            disabled={isClosed}
            placeholder="Formulate therapeutic modalities (e.g. CBT, ACT), short/long-term SMART goals, and behavioral interventions..."
            rows={4}
            className={`text-xs leading-relaxed resize-y ${
              isClosed ? "bg-muted/40 text-muted-foreground cursor-not-allowed" : "bg-background"
            }`}
          />
        </div>

        {!isClosed && (
          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="gap-1.5 text-xs"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FileCheck2 className="h-3.5 w-3.5" />
                  <span>Save Clinical Formulations</span>
                </>
              )}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
