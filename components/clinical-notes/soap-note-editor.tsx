"use client";

import { useState, useTransition, useImperativeHandle } from "react";
import {
  FileText,
  Save,
  Lock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NoteLockBadge } from "./note-lock-badge";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { toast } from "sonner";

export interface SoapNoteEditorHandle {
  saveDraft: () => Promise<boolean>;
}

interface SoapNoteEditorProps {
  appointmentId: string;
  initialNote?: ClinicalNoteItem | null;
  onSaved?: () => void;
  editorRef?: React.Ref<SoapNoteEditorHandle>;
}

type SoapTab = "subjective" | "objective" | "assessment" | "plan" | "additional";

export function SoapNoteEditor({
  appointmentId,
  initialNote,
  onSaved,
  editorRef,
}: Readonly<SoapNoteEditorProps>) {
  const [activeTab, setActiveTab] = useState<SoapTab>("subjective");
  const [noteId, setNoteId] = useState<string | null>(initialNote?.id || null);
  const [isLocked, setIsLocked] = useState<boolean>(
    Boolean(initialNote?.is_locked),
  );
  const [lockedAt, setLockedAt] = useState<string | null>(
    initialNote?.locked_at || null,
  );

  const [noteTitle, setNoteTitle] = useState(initialNote?.note_title || "");
  const [titleError, setTitleError] = useState(false);
  const [subjective, setSubjective] = useState(initialNote?.subjective || "");
  const [objective, setObjective] = useState(initialNote?.objective || "");
  const [assessment, setAssessment] = useState(initialNote?.assessment || "");
  const [plan, setPlan] = useState(initialNote?.plan || "");
  const [additional, setAdditional] = useState(initialNote?.additional || "");

  const [isSaving, startSaving] = useTransition();
  const [isLocking, startLocking] = useTransition();
  const [showLockDialog, setShowLockDialog] = useState(false);

  const executeSaveDraft = async (): Promise<boolean> => {
    if (isLocked) return true;
    const cleanTitle = noteTitle.trim();
    if (!cleanTitle) {
      toast.error("Note title is required. Please provide a title before saving.");
      setTitleError(true);
      return false;
    }
    setTitleError(false);

    try {
      const response = await fetch("/api/clinical-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId,
          noteTitle: cleanTitle,
          subjective,
          objective,
          assessment,
          plan,
          additional,
        }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error || "Failed to save draft note.");
        return false;
      }

      if (res.data?.id) {
        setNoteId(res.data.id);
      }
      onSaved?.();
      return true;
    } catch (err) {
      console.error("Save draft failed:", err);
      return false;
    }
  };

  useImperativeHandle(editorRef, () => ({
    saveDraft: executeSaveDraft,
  }));

  const handleSaveDraft = () => {
    if (isLocked) {
      toast.error("This note is signed and locked. Modifications are disabled.");
      return;
    }

    startSaving(async () => {
      const success = await executeSaveDraft();
      if (success) {
        toast.success("Clinical note draft saved successfully.");
      }
    });
  };

  const handleConfirmLock = () => {
    const cleanTitle = noteTitle.trim();
    if (!cleanTitle) {
      toast.error("Note title is required before signing and locking.");
      setTitleError(true);
      return;
    }
    setTitleError(false);

    startLocking(async () => {
      // If note hasn't been saved to DB yet, save it first
      let currentId = noteId;
      if (!currentId) {
        const saveResponse = await fetch("/api/clinical-notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appointmentId,
            noteTitle: cleanTitle,
            subjective,
            objective,
            assessment,
            plan,
            additional,
          }),
        });
        const saveRes = await saveResponse.json();

        if (!saveResponse.ok || !saveRes.success || !saveRes.data?.id) {
          toast.error(saveRes.error || "Failed to prepare note for signing.");
          setShowLockDialog(false);
          return;
        }
        currentId = saveRes.data.id;
        setNoteId(currentId);
      }

      const lockResponse = await fetch(`/api/clinical-notes/${currentId}/lock`, {
        method: "POST",
      });
      const lockRes = await lockResponse.json();
      setShowLockDialog(false);

      if (!lockResponse.ok || !lockRes.success) {
        toast.error(lockRes.error || "Failed to lock clinical note.");
        return;
      }

      setIsLocked(true);
      setLockedAt(new Date().toISOString());
      toast.success("Clinical note officially signed and locked.");
      onSaved?.();
    });
  };

  const tabs: { key: SoapTab; label: string; letter: string; description: string }[] = [
    {
      key: "subjective",
      label: "Subjective",
      letter: "S",
      description: "Client's self-reported feelings, symptoms, stressors, and updates.",
    },
    {
      key: "objective",
      label: "Objective",
      letter: "O",
      description: "Clinical observations, affect, speech, and mental status exam markers.",
    },
    {
      key: "assessment",
      label: "Assessment",
      letter: "A",
      description: "Clinical synthesis, therapeutic progress, and risk/safety evaluation.",
    },
    {
      key: "plan",
      label: "Plan",
      letter: "P",
      description: "Interventions used, client homework, and next session schedule.",
    },
    {
      key: "additional",
      label: "Additional",
      letter: "+",
      description: "Collateral information, contact with family/physicians, crisis plans.",
    },
  ];

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-sm text-card-foreground">
      <div className="flex flex-col gap-2.5 border-b border-border pb-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 shrink-0 text-primary" />
            <h2 className="text-sm font-semibold text-foreground truncate">SOAP Clinical Note</h2>
          </div>
          {isLocked && <NoteLockBadge lockedAt={lockedAt} />}
        </div>

        {!isLocked && (
          <div className="grid grid-cols-2 gap-2 w-full pt-0.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSaveDraft}
              disabled={isSaving || isLocking}
              className="w-full h-8 text-xs font-medium gap-1.5 shadow-2xs"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save Draft</span>
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => setShowLockDialog(true)}
              disabled={isSaving || isLocking}
              className="w-full h-8 text-xs font-medium gap-1.5 shadow-2xs"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Sign & Lock Note</span>
            </Button>
          </div>
        )}
      </div>

      {/* Note Title */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="clinical-note-title"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Note Title / Focus <span className="text-destructive">*</span>
          </label>
          {titleError && (
            <span className="text-xs text-destructive font-medium">
              Title cannot be empty
            </span>
          )}
        </div>
        <Input
          id="clinical-note-title"
          placeholder="e.g. Session 3: Cognitive Restructuring & Exposure Homework"
          value={noteTitle}
          onChange={(e) => {
            setNoteTitle(e.target.value);
            if (e.target.value.trim()) setTitleError(false);
          }}
          disabled={isLocked}
          className={`bg-background text-sm ${
            titleError ? "border-destructive focus-visible:ring-destructive" : ""
          }`}
        />
      </div>

      {/* SOAP Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-sm text-[10px] font-bold ${
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {tab.letter}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="space-y-2 pt-1">
        <p className="text-xs text-muted-foreground">
          {tabs.find((t) => t.key === activeTab)?.description}
        </p>

        {activeTab === "subjective" && (
          <Textarea
            placeholder="Document what the client reported: mood, primary distress, recent life developments, thoughts, verbatim statements..."
            value={subjective}
            onChange={(e) => setSubjective(e.target.value)}
            disabled={isLocked}
            rows={8}
            className="w-full resize-y font-sans text-sm leading-relaxed"
          />
        )}

        {activeTab === "objective" && (
          <Textarea
            placeholder="Document observable clinical observations: appearance, affect (constricted, flat, congruent), psychomotor activity, speech pace, orientation, eye contact..."
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            disabled={isLocked}
            rows={8}
            className="w-full resize-y font-sans text-sm leading-relaxed"
          />
        )}

        {activeTab === "assessment" && (
          <Textarea
            placeholder="Clinical evaluation: response to treatment, progress towards therapeutic milestones, defense mechanisms, risk assessment (suicidality, self-harm, harm to others)..."
            value={assessment}
            onChange={(e) => setAssessment(e.target.value)}
            disabled={isLocked}
            rows={8}
            className="w-full resize-y font-sans text-sm leading-relaxed"
          />
        )}

        {activeTab === "plan" && (
          <Textarea
            placeholder="Next steps: therapeutic interventions deployed, assigned client homework / practice, behavioral activation, next scheduled consultation..."
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            disabled={isLocked}
            rows={8}
            className="w-full resize-y font-sans text-sm leading-relaxed"
          />
        )}

        {activeTab === "additional" && (
          <Textarea
            placeholder="Collateral information, contact with general practitioner/psychiatrist, emergency contacts consulted, safety crisis contracts..."
            value={additional}
            onChange={(e) => setAdditional(e.target.value)}
            disabled={isLocked}
            rows={8}
            className="w-full resize-y font-sans text-sm leading-relaxed"
          />
        )}
      </div>

      {/* Confirmation Dialog for Signing & Locking */}
      <Dialog open={showLockDialog} onOpenChange={setShowLockDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-amber-600" />
              Sign & Lock Clinical Note?
            </DialogTitle>
            <DialogDescription className="space-y-2 pt-2 text-sm">
              <span>
                Locking this clinical note will seal it permanently as a finalized medicolegal document.
              </span>
              <span className="block font-medium text-amber-700 dark:text-amber-400">
                ⚠️ Once locked, no further edits, deletions, or modifications can be made to this note.
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setShowLockDialog(false)}
              disabled={isLocking}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={handleConfirmLock}
              disabled={isLocking}
              className="gap-1.5"
            >
              {isLocking && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm & Lock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
