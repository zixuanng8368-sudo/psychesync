"use client";

import { useState, useTransition } from "react";
import { Target, Save, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import RichTextEditor from "@/components/tiptap-editor/rich-text-editor";
import { JSONContent } from "@tiptap/react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface TreatmentPlanEditorProps {
  caseId: string;
  initialTreatmentPlan: string | null;
  isClosed: boolean;
  onSaved?: () => void;
}

function parseContent(raw: string | null): JSONContent | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && parsed.type === "doc") {
      return parsed;
    }
  } catch {
    // fallback if raw was plain text
  }
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: raw }],
      },
    ],
  };
}

export function TreatmentPlanEditor({
  caseId,
  initialTreatmentPlan,
  isClosed,
  onSaved,
}: Readonly<TreatmentPlanEditorProps>) {
  const router = useRouter();
  const [content, setContent] = useState<JSONContent | null>(
    parseContent(initialTreatmentPlan) || null,
  );
  const [isSaving, startSaving] = useTransition();

  const handleSave = () => {
    if (isClosed) {
      toast.error("This case is closed and locked as read-only.");
      return;
    }

    startSaving(async () => {
      const serialized = content ? JSON.stringify(content) : null;
      const response = await fetch(`/api/cases/${caseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ treatmentPlan: serialized }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error || "Failed to save treatment plan.");
        return;
      }

      toast.success("Treatment plan updated successfully.");
      onSaved?.();
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-semibold">Treatment Plan & Therapeutic Goals</h2>
            <p className="text-xs text-muted-foreground">
              Formulate modalities (CBT, ACT, SFBT), short/long-term SMART goals, and behavioral interventions.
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
            className="gap-1.5"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Treatment Plan
          </Button>
        )}
      </div>

      <div className="space-y-2 pt-2">
        <RichTextEditor
          initialContent={parseContent(initialTreatmentPlan)}
          onChange={(newContent) => setContent(newContent)}
          editable={!isClosed}
        />
      </div>
    </div>
  );
}
