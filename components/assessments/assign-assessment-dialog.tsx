"use client";

import { useState, useTransition } from "react";
import { ClipboardList, Loader2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { AssessmentTemplate } from "@/type/assessment";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface AssignAssessmentDialogProps {
  template?: AssessmentTemplate; // Fixed instrument when assigning directly from card
  templates?: AssessmentTemplate[]; // Fallback list if opened without fixed instrument
  clientId?: string;
  clientName?: string;
  clients?: { id: string; name: string }[];
  cases?: { id: string; title: string }[];
  triggerText?: string;
  triggerVariant?: "default" | "outline" | "secondary" | "ghost";
  triggerClassName?: string;
  triggerIcon?: boolean;
  trigger?: React.ReactNode;
  disabled?: boolean;
  onAssigned?: (assignmentId: string) => void;
}

export function AssignAssessmentDialog({
  template,
  templates = [],
  clientId: initialClientId,
  clientName,
  clients,
  cases,
  triggerText = "Assign to Client",
  triggerVariant = "outline",
  triggerClassName = "flex-1 text-xs",
  triggerIcon = false,
  trigger,
  disabled,
  onAssigned,
}: Readonly<AssignAssessmentDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  const hasAccessibleClients = Boolean(
    initialClientId || (clients && clients.length > 0)
  );
  const isTriggerDisabled = disabled ?? !hasAccessibleClients;

  const [selectedTemplateId, setSelectedTemplateId] = useState(
    template?.id || templates[0]?.id || ""
  );
  const [selectedClientId, setSelectedClientId] = useState(
    initialClientId || (clients && clients[0]?.id) || ""
  );
  const [selectedCaseId, setSelectedCaseId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [practitionerNotes, setPractitionerNotes] = useState("");

  const activeTemplate =
    template || templates.find((t) => t.id === selectedTemplateId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const targetTemplateId = template?.id || selectedTemplateId;
    if (!targetTemplateId) {
      toast.error("Please select an assessment template.");
      return;
    }

    if (!selectedClientId) {
      toast.error("Please select a client.");
      return;
    }

    startSubmitting(async () => {
      const response = await fetch("/api/assessments/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: targetTemplateId,
          clientId: selectedClientId,
          caseId: selectedCaseId || null,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          practitionerNotes: practitionerNotes.trim() || null,
        }),
      });
      const res = await response.json();

      if (response.ok && res.success && res.data) {
        toast.success(
          `Assigned "${activeTemplate?.title || "Assessment"}" successfully.`
        );
        setOpen(false);
        setPractitionerNotes("");
        setDueDate("");
        router.refresh();
        onAssigned?.(res.data.id);
      } else {
        toast.error(res.error || "Failed to assign assessment.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button
            size="sm"
            variant={triggerVariant}
            className={triggerClassName}
            disabled={isTriggerDisabled}
            title={
              isTriggerDisabled
                ? "No accessible clients found. You can only assign assessments to clients who have a case or appointment with you."
                : undefined
            }
          >
            {triggerIcon && <ClipboardList className="h-3.5 w-3.5 mr-1.5" />}
            <span>
              {isTriggerDisabled && !disabled
                ? "No Accessible Clients"
                : triggerText}
            </span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              <span>Assign Clinical Assessment</span>
            </DialogTitle>
            <DialogDescription>
              Assign this instrument directly to a client. Responses will be
              automatically calculated according to clinical scoring rules.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2 text-sm">
            {/* If template is pre-locked (card-driven), show clean info card without dropdown */}
            {template ? (
              <div className="p-3.5 rounded-lg border bg-muted/30 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{template.title}</span>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                    {template.category}
                  </span>
                </div>
                {template.description && (
                  <p className="text-xs text-muted-foreground leading-snug">
                    {template.description}
                  </p>
                )}
              </div>
            ) : templates.length > 0 ? (
              /* Otherwise, show template selector */
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">
                  Assessment Instrument *
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-medium"
                  required
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.is_system ? "[Standard] " : "[Custom] "}
                      {t.title} ({t.category})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* Client selection (if not pre-locked from dossier) */}
            {initialClientId ? (
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">
                  Client
                </label>
                <div className="p-2.5 rounded-md border bg-muted/30 font-medium">
                  {clientName || "Selected Client"}
                </div>
              </div>
            ) : clients && clients.length > 0 ? (
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">
                  Select Client *
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-medium"
                  required
                >
                  <option value="">-- Choose Client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                <div className="font-semibold mb-1">No Accessible Clients</div>
                You do not currently have any clients with an active/past case or appointment. You must have a clinical relationship with a client before you can assign them an assessment.
              </div>
            )}

            {/* Optional Case linkage */}
            {cases && cases.length > 0 && (
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">
                  Link to Case (Optional)
                </label>
                <select
                  value={selectedCaseId}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">-- No specific case (General) --</option>
                  {cases.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      {cs.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Due date */}
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">
                Due Date (Optional)
              </label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="text-sm"
              />
            </div>

            {/* Practitioner Instructions / Notes */}
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">
                Instructions for Client (Optional)
              </label>
              <Textarea
                placeholder="e.g. Please fill this out before our consultation on Friday."
                value={practitionerNotes}
                onChange={(e) => setPractitionerNotes(e.target.value)}
                rows={2}
                className="text-sm resize-none"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !hasAccessibleClients || !selectedClientId}
              className="gap-2"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Confirm & Assign</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
