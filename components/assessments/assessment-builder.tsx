"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Calculator,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  AssessmentInstrumentCategory,
  AssessmentOption,
  AssessmentSeverityRange,
  AssessmentSubscaleCategory,
  AssessmentTemplate,
  CalculationType,
  QuestionType,
} from "@/type/assessment";
import { calculateAssessmentSubmission } from "@/util/assessment-scoring";
import { toast } from "sonner";
import Link from "next/link";

interface AssessmentBuilderProps {
  initialTemplate?: AssessmentTemplate | null;
}

interface QuestionDraft {
  id: string;
  question_order: number;
  prompt: string;
  description: string;
  question_type: QuestionType;
  subscale_id: string;
  is_required: boolean;
  options: AssessmentOption[];
  critical_alert_threshold: number | null;
}

const DEFAULT_OPTIONS: AssessmentOption[] = [
  { label: "Not at all", score: 0 },
  { label: "Several days", score: 1 },
  { label: "More than half the days", score: 2 },
  { label: "Nearly every day", score: 3 },
];

export function AssessmentBuilder({ initialTemplate }: Readonly<AssessmentBuilderProps>) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  // General Details
  const [title, setTitle] = useState(initialTemplate?.title || "");
  const [category, setCategory] = useState(initialTemplate?.category || "GENERAL");
  const [description, setDescription] = useState(initialTemplate?.description || "");
  const [instructions, setInstructions] = useState(
    initialTemplate?.instructions ||
      "Please read each question carefully and select the response that best describes your feelings over the past two weeks."
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    initialTemplate?.estimated_minutes || 5
  );

  // Calculation & Categories
  const [calculationType, setCalculationType] = useState<CalculationType>(
    initialTemplate?.calculation_type || "TOTAL_SUM"
  );
  const [formula, setFormula] = useState(
    initialTemplate?.formula || "(cat1 + cat2 + cat3) / 2"
  );
  const [categories, setCategories] = useState<AssessmentSubscaleCategory[]>(
    initialTemplate?.categories && initialTemplate.categories.length > 0
      ? initialTemplate.categories
      : [
          { id: "cat1", name: "Category 1", aggregation: "SUM", multiplier: 1 },
          { id: "cat2", name: "Category 2", aggregation: "SUM", multiplier: 1 },
          { id: "cat3", name: "Category 3", aggregation: "SUM", multiplier: 1 },
        ]
  );

  // Global Severity Ranges
  const [globalRanges, setGlobalRanges] = useState<AssessmentSeverityRange[]>(
    initialTemplate?.global_ranges && initialTemplate.global_ranges.length > 0
      ? initialTemplate.global_ranges
      : [
          { min: 0, max: 4, label: "Minimal / Normal", severity: "normal" },
          { min: 5, max: 9, label: "Mild", severity: "mild" },
          { min: 10, max: 14, label: "Moderate", severity: "moderate" },
          { min: 15, max: 19, label: "Severe", severity: "severe" },
          { min: 20, max: 27, label: "Extremely Severe", severity: "extremely_severe" },
        ]
  );

  // Questions
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    initialTemplate?.questions && initialTemplate.questions.length > 0
      ? initialTemplate.questions.map((q, idx) => ({
          id: q.id || `q-${idx}`,
          question_order: q.question_order,
          prompt: q.prompt,
          description: q.description || "",
          question_type: q.question_type,
          subscale_id: q.subscale_id || "",
          is_required: q.is_required,
          options: q.options || DEFAULT_OPTIONS,
          critical_alert_threshold: q.critical_alert_threshold ?? null,
        }))
      : [
          {
            id: "q-1",
            question_order: 1,
            prompt: "Little interest or pleasure in doing things",
            description: "",
            question_type: "LIKERT",
            subscale_id: "cat1",
            is_required: true,
            options: DEFAULT_OPTIONS,
            critical_alert_threshold: null,
          },
          {
            id: "q-2",
            question_order: 2,
            prompt: "Feeling down, depressed, or hopeless",
            description: "",
            question_type: "LIKERT",
            subscale_id: "cat2",
            is_required: true,
            options: DEFAULT_OPTIONS,
            critical_alert_threshold: null,
          },
          {
            id: "q-3",
            question_order: 3,
            prompt: "Trouble falling or staying asleep, or sleeping too much",
            description: "",
            question_type: "LIKERT",
            subscale_id: "cat3",
            is_required: true,
            options: DEFAULT_OPTIONS,
            critical_alert_threshold: null,
          },
        ]
  );

  // Simulator State: stores selected option index for each question
  const [simAnswers, setSimAnswers] = useState<Record<string, number>>({});

  // Question Management Helpers
  const addQuestion = () => {
    const nextOrder = questions.length + 1;
    const defaultCat = categories[0]?.id || "";
    setQuestions([
      ...questions,
      {
        id: `q-${Date.now()}`,
        question_order: nextOrder,
        prompt: `New Question ${nextOrder}`,
        description: "",
        question_type: "LIKERT",
        subscale_id: defaultCat,
        is_required: true,
        options: [...DEFAULT_OPTIONS],
        critical_alert_threshold: null,
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) {
      toast.error("An assessment must have at least one question.");
      return;
    }
    const updated = questions.filter((_, i) => i !== index);
    const reordered = updated.map((q, i) => ({ ...q, question_order: i + 1 }));
    setQuestions(reordered);
  };

  const moveQuestion = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === questions.length - 1)
    ) {
      return;
    }
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    const reordered = [...questions];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setQuestions(reordered.map((q, i) => ({ ...q, question_order: i + 1 })));
  };

  // Category Management Helpers
  const addCategory = () => {
    const key = `cat${categories.length + 1}`;
    setCategories([
      ...categories,
      {
        id: key,
        name: `Category ${categories.length + 1}`,
        aggregation: "SUM",
        multiplier: 1,
      },
    ]);
  };

  const removeCategory = (catId: string) => {
    if (categories.length <= 1) {
      toast.error("At least one category is required.");
      return;
    }
    setCategories(categories.filter((c) => c.id !== catId));
    // Clear subscale_id on questions pointing to deleted category
    setQuestions(
      questions.map((q) =>
        q.subscale_id === catId ? { ...q, subscale_id: "" } : q
      )
    );
  };

  // Severity Cutoff Range Helpers
  const addRange = () => {
    const highestMax =
      globalRanges.length > 0
        ? Math.max(...globalRanges.map((r) => r.max))
        : 0;
    setGlobalRanges([
      ...globalRanges,
      {
        min: highestMax + 1,
        max: highestMax + 5,
        label: "New Bracket",
        severity: "moderate",
      },
    ]);
  };

  const removeRange = (idx: number) => {
    setGlobalRanges(globalRanges.filter((_, i) => i !== idx));
  };

  // Live Simulator Calculation
  const simResults = useMemo(() => {
    const dummyTemplate = {
      title,
      calculation_type: calculationType,
      formula,
      categories,
      global_ranges: globalRanges,
    } as Parameters<typeof calculateAssessmentSubmission>[0];

    const formattedAnswers: Parameters<typeof calculateAssessmentSubmission>[2] = {};
    for (const q of questions) {
      const selectedIdx = simAnswers[q.id];
      if (selectedIdx != null && q.options[selectedIdx]) {
        formattedAnswers[q.id] = {
          score: q.options[selectedIdx].score,
          selectedOptionIndex: selectedIdx,
          selectedOptionLabel: q.options[selectedIdx].label,
          subscaleId: q.subscale_id,
        };
      }
    }

    return calculateAssessmentSubmission(
      dummyTemplate,
      questions as unknown as Parameters<typeof calculateAssessmentSubmission>[1],
      formattedAnswers
    );
  }, [
    title,
    calculationType,
    formula,
    categories,
    globalRanges,
    questions,
    simAnswers,
  ]);

  // Save Handler
  const handleSave = async () => {
    if (!title.trim() || title.trim().length < 3) {
      toast.error("Assessment title must be at least 3 characters.");
      return;
    }

    if (questions.length === 0) {
      toast.error("At least one question is required.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].prompt.trim()) {
        toast.error(`Question ${i + 1} prompt cannot be empty.`);
        return;
      }
    }

    setIsSaving(true);

    try {
      const payload = {
        title,
        category,
        description,
        instructions,
        estimatedMinutes,
        calculationType,
        formula,
        categories,
        globalRanges,
        questions: questions.map((q) => ({
          question_order: q.question_order,
          prompt: q.prompt,
          description: q.description || null,
          question_type: q.question_type,
          subscale_id: q.subscale_id || null,
          is_required: q.is_required,
          options: q.options,
          critical_alert_threshold: q.critical_alert_threshold,
        })),
      };

      if (initialTemplate?.id) {
        const response = await fetch(
          `/api/assessments/templates/${initialTemplate.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        const res = await response.json();

        if (response.ok && res.success) {
          toast.success("Assessment updated successfully.");
          router.push("/dashboard/assessments");
          router.refresh();
        } else {
          toast.error(res.error || "Failed to update assessment.");
        }
      } else {
        const response = await fetch("/api/assessments/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const res = await response.json();

        if (response.ok && res.success && res.data) {
          toast.success("Assessment created successfully.");
          router.push("/dashboard/assessments");
          router.refresh();
        } else {
          toast.error(res.error || "Failed to create assessment.");
        }
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 -ml-2">
            <Link href="/dashboard/assessments">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Assessments</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {initialTemplate ? "Edit Assessment" : "Assessment Builder"}
            </h1>
            <p className="text-xs text-muted-foreground">
              Define questions, categories, scoring formulas, and severity cutoffs.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="gap-2 font-medium"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{initialTemplate ? "Save Changes" : "Save Assessment"}</span>
          </Button>
        </div>
      </div>

      {/* Main Grid: Builder (Left 60%) & Live Simulator (Right 40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form & Configuration */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: General Info */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              1. Assessment Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium block mb-1">
                  Assessment Title *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 5-Question Wellness & Anxiety Screener"
                  className="font-medium"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AssessmentInstrumentCategory)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="GENERAL">General Health & Wellbeing</option>
                  <option value="DEPRESSION">Depression</option>
                  <option value="ANXIETY">Anxiety</option>
                  <option value="STRESS">Stress</option>
                  <option value="INTAKE">Intake / Onboarding</option>
                  <option value="CUSTOM">Custom Clinic Protocol</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">
                  Estimated Time (Minutes)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(parseInt(e.target.value) || 5)}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-medium block mb-1">
                  Clinical Description
                </label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief clinical description or purpose of this assessment."
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-medium block mb-1">
                  Client Instructions
                </label>
                <Textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Instructions displayed at the top of the questionnaire for the client."
                  rows={2}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Scoring Model & Categories */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  2. Scoring Model & Calculation Formula
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure categories, custom point multipliers, or algebraic formulas.
                </p>
              </div>
            </div>

            {/* Calculation Type Selector */}
            <div>
              <label className="text-xs font-medium block mb-1">
                Calculation Method
              </label>
              <select
                value={calculationType}
                onChange={(e) => setCalculationType(e.target.value as CalculationType)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-medium"
              >
                <option value="TOTAL_SUM">
                  Total Sum (Standard instrument scoring like PHQ-9 & GAD-7)
                </option>
                <option value="CUSTOM_FORMULA">
                  Custom Formula (e.g. mark = points / 2 or (cat1 + cat2 + cat3) / 2)
                </option>
                <option value="SUBSCALE_ONLY">
                  Multi-Subscale Only (like DASS-21: separate subscale profiles)
                </option>
                <option value="AVERAGE_SCORE">
                  Average Score across all questions
                </option>
              </select>
            </div>

            {/* Categories Manager (for Custom Formula & Multi-Subscale) */}
            {(calculationType === "CUSTOM_FORMULA" ||
              calculationType === "SUBSCALE_ONLY") && (
              <div className="space-y-3 pt-2 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Subscale Categories ({categories.length})
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addCategory}
                    className="h-7 text-xs gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Category</span>
                  </Button>
                </div>

                <div className="space-y-2">
                  {categories.map((cat, idx) => (
                    <div
                      key={cat.id || idx}
                      className="flex items-center gap-2 p-2.5 rounded-lg border bg-muted/20 text-xs"
                    >
                      <div className="w-24">
                        <label className="text-[10px] text-muted-foreground block">
                          Key Token
                        </label>
                        <Input
                          value={cat.id}
                          onChange={(e) => {
                            const newKey = e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9_]/g, "");
                            setCategories(
                              categories.map((c, i) =>
                                i === idx ? { ...c, id: newKey } : c
                              )
                            );
                          }}
                          className="h-7 text-xs font-mono font-medium"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground block">
                          Category Label
                        </label>
                        <Input
                          value={cat.name}
                          onChange={(e) => {
                            setCategories(
                              categories.map((c, i) =>
                                i === idx ? { ...c, name: e.target.value } : c
                              )
                            );
                          }}
                          className="h-7 text-xs"
                        />
                      </div>
                      <div className="w-24">
                        <label className="text-[10px] text-muted-foreground block">
                          Aggregation
                        </label>
                        <select
                          value={cat.aggregation}
                          onChange={(e) => {
                            setCategories(
                              categories.map((c, i) =>
                                i === idx
                                  ? {
                                      ...c,
                                      aggregation: e.target.value as "SUM" | "AVERAGE",
                                    }
                                  : c
                              )
                            );
                          }}
                          className="h-7 w-full rounded-md border bg-background px-1.5 text-xs"
                        >
                          <option value="SUM">Sum</option>
                          <option value="AVERAGE">Average</option>
                        </select>
                      </div>
                      <div className="w-16">
                        <label className="text-[10px] text-muted-foreground block">
                          Mult. (x)
                        </label>
                        <Input
                          type="number"
                          step="0.5"
                          value={cat.multiplier ?? 1}
                          onChange={(e) => {
                            setCategories(
                              categories.map((c, i) =>
                                i === idx
                                  ? {
                                      ...c,
                                      multiplier: parseFloat(e.target.value) || 1,
                                    }
                                  : c
                              )
                            );
                          }}
                          className="h-7 text-xs"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCategory(cat.id)}
                        className="h-7 w-7 text-destructive hover:bg-destructive/10 mt-3"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Formula Expression Builder (when CUSTOM_FORMULA selected) */}
            {calculationType === "CUSTOM_FORMULA" && (
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-medium block">
                  Formula Expression
                </label>
                <div className="flex gap-2">
                  <Input
                    value={formula}
                    onChange={(e) => setFormula(e.target.value)}
                    placeholder="e.g. (cat1 + cat2 + cat3) / 2"
                    className="font-mono text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1">
                  <span className="text-muted-foreground text-[11px] mr-1">
                    Insert tokens:
                  </span>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFormula((f) => `${f} + ${cat.id}`)}
                      className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground hover:bg-primary/20 text-[11px] font-mono border"
                    >
                      +{cat.id}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setFormula((f) => `(${f}) / 2`)}
                    className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground hover:bg-primary/20 text-[11px] font-mono border"
                  >
                    / 2
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormula("points / 2")}
                    className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground hover:bg-primary/20 text-[11px] font-mono border"
                  >
                    points / 2
                  </button>
                </div>
              </div>
            )}

            {/* Severity Cutoff Brackets */}
            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  Severity Cutoff Brackets
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addRange}
                  className="h-7 text-xs gap-1"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Bracket</span>
                </Button>
              </div>

              <div className="space-y-2">
                {globalRanges.map((r, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2 rounded-lg border bg-muted/20 text-xs"
                  >
                    <div className="w-16">
                      <label className="text-[10px] text-muted-foreground block">
                        Min
                      </label>
                      <Input
                        type="number"
                        value={r.min}
                        onChange={(e) => {
                          setGlobalRanges(
                            globalRanges.map((rg, i) =>
                              i === idx
                                ? { ...rg, min: parseFloat(e.target.value) || 0 }
                                : rg
                            )
                          );
                        }}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="w-16">
                      <label className="text-[10px] text-muted-foreground block">
                        Max
                      </label>
                      <Input
                        type="number"
                        value={r.max}
                        onChange={(e) => {
                          setGlobalRanges(
                            globalRanges.map((rg, i) =>
                              i === idx
                                ? { ...rg, max: parseFloat(e.target.value) || 0 }
                                : rg
                            )
                          );
                        }}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] text-muted-foreground block">
                        Severity Label
                      </label>
                      <Input
                        value={r.label}
                        onChange={(e) => {
                          setGlobalRanges(
                            globalRanges.map((rg, i) =>
                              i === idx ? { ...rg, label: e.target.value } : rg
                            )
                          );
                        }}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="w-28">
                      <label className="text-[10px] text-muted-foreground block">
                        Color Level
                      </label>
                      <select
                        value={r.severity}
                        onChange={(e) => {
                          setGlobalRanges(
                            globalRanges.map((rg, i) =>
                              i === idx
                                ? {
                                    ...rg,
                                    severity: e.target.value as AssessmentSeverityRange["severity"],
                                  }
                                : rg
                            )
                          );
                        }}
                        className="h-7 w-full rounded-md border bg-background px-1 text-xs"
                      >
                        <option value="normal">Normal (Green)</option>
                        <option value="mild">Mild (Blue)</option>
                        <option value="moderate">Moderate (Amber)</option>
                        <option value="severe">Severe (Orange)</option>
                        <option value="extremely_severe">
                          Extremely Severe (Red)
                        </option>
                      </select>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeRange(idx)}
                      className="h-7 w-7 text-destructive hover:bg-destructive/10 mt-3"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Question Editor */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  3. Questions ({questions.length})
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure question text, category mapping, option weights, and critical safety thresholds.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={addQuestion}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" />
                <span>Add Question</span>
              </Button>
            </div>

            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="rounded-lg border bg-background p-4 space-y-3 relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted-foreground">
                      Question {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === 0}
                        onClick={() => moveQuestion(idx, "up")}
                      >
                        <MoveUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === questions.length - 1}
                        onClick={() => moveQuestion(idx, "down")}
                      >
                        <MoveDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => removeQuestion(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Question Prompt */}
                  <div>
                    <Input
                      value={q.prompt}
                      onChange={(e) => {
                        setQuestions(
                          questions.map((item, i) =>
                            i === idx ? { ...item, prompt: e.target.value } : item
                          )
                        );
                      }}
                      placeholder="Enter question prompt..."
                      className="font-medium text-sm"
                    />
                  </div>

                  {/* Row: Subscale category & Critical alert threshold */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">
                        Category / Subscale
                      </label>
                      <select
                        value={q.subscale_id}
                        onChange={(e) => {
                          setQuestions(
                            questions.map((item, i) =>
                              i === idx
                                ? { ...item, subscale_id: e.target.value }
                                : item
                            )
                          );
                        }}
                        className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs"
                      >
                        <option value="">-- No Category --</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">
                        Critical Safety Flag (Score &ge;)
                      </label>
                      <Input
                        type="number"
                        placeholder="Leave blank if none (e.g. 1)"
                        value={
                          q.critical_alert_threshold != null
                            ? q.critical_alert_threshold
                            : ""
                        }
                        onChange={(e) => {
                          const val =
                            e.target.value === ""
                              ? null
                              : parseFloat(e.target.value);
                          setQuestions(
                            questions.map((item, i) =>
                              i === idx
                                ? { ...item, critical_alert_threshold: val }
                                : item
                            )
                          );
                        }}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  {/* Options Table */}
                  <div className="space-y-1.5 pt-2 border-t">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Options & Point Values
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <div
                          key={oIdx}
                          className="p-2 rounded-md border bg-muted/20 text-xs space-y-1"
                        >
                          <Input
                            value={opt.label}
                            onChange={(e) => {
                              const newOpts = [...q.options];
                              newOpts[oIdx] = {
                                ...newOpts[oIdx],
                                label: e.target.value,
                              };
                              setQuestions(
                                questions.map((item, i) =>
                                  i === idx
                                    ? { ...item, options: newOpts }
                                    : item
                                )
                              );
                            }}
                            className="h-6 text-[11px] px-1.5"
                          />
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-muted-foreground">
                              Pts:
                            </span>
                            <Input
                              type="number"
                              value={opt.score}
                              onChange={(e) => {
                                const newOpts = [...q.options];
                                newOpts[oIdx] = {
                                  ...newOpts[oIdx],
                                  score: parseFloat(e.target.value) || 0,
                                };
                                setQuestions(
                                  questions.map((item, i) =>
                                    i === idx
                                      ? { ...item, options: newOpts }
                                      : item
                                  )
                                );
                              }}
                              className="h-6 text-[11px] px-1.5 font-bold"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Simulator */}
        <div className="lg:col-span-5 sticky top-6 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">Live Calculation Simulator</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSimAnswers({})}
                className="h-7 text-xs text-muted-foreground"
              >
                Reset Test
              </Button>
            </div>

            {/* Live Calculation Results Card */}
            <div className="p-4 rounded-lg border bg-muted/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">
                  Calculated Mark
                </span>
                <span className="text-2xl font-bold font-mono text-primary">
                  {simResults.totalScore}
                </span>
              </div>

              {/* Severity Pill */}
              {simResults.severity && (
                <div className="flex items-center justify-between text-xs pt-1 border-t">
                  <span className="text-muted-foreground">Severity Level:</span>
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
                      simResults.severity.severity === "normal"
                        ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                        : simResults.severity.severity === "mild"
                        ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                        : simResults.severity.severity === "moderate"
                        ? "bg-amber-500/10 text-amber-700 border border-amber-500/20"
                        : "bg-destructive/10 text-destructive border border-destructive/20"
                    }`}
                  >
                    {simResults.severity.label}
                  </span>
                </div>
              )}

              {/* Category Breakdown */}
              {categories.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t text-xs">
                  <span className="font-medium text-muted-foreground block text-[11px]">
                    Category Scores
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {categories.map((c) => (
                      <div
                        key={c.id}
                        className="p-1.5 rounded-md border bg-background text-center"
                      >
                        <div className="text-[10px] text-muted-foreground truncate">
                          {c.name}
                        </div>
                        <div className="font-mono font-bold text-sm">
                          {simResults.categoryScores[c.id] ?? 0}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Formula Trace */}
              {calculationType === "CUSTOM_FORMULA" && (
                <div className="pt-2 border-t text-[11px] font-mono text-muted-foreground">
                  Formula: <span className="text-foreground">{formula}</span>
                </div>
              )}

              {/* Critical Item Highlight */}
              {simResults.hasCriticalFlag && (
                <div className="p-2 rounded-md bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-start gap-1.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Critical Item Triggered</span>
                    <span className="text-[11px]">
                      {simResults.criticalFlags.map((f) => f.prompt).join(", ")}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Test Questionnaire in Simulator */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Interactive Test Form
              </span>
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {questions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-3 rounded-lg border bg-background text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium leading-snug">
                        {idx + 1}. {q.prompt}
                      </span>
                      {q.subscale_id && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted font-mono">
                          {q.subscale_id}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = simAnswers[q.id] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setSimAnswers((prev) => ({
                                ...prev,
                                [q.id]: oIdx,
                              }))
                            }
                            className={`px-2 py-1.5 rounded text-left border text-[11px] transition-colors ${
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary font-medium"
                                : "bg-muted/30 hover:bg-muted/70 text-muted-foreground"
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className="ml-1 opacity-70">
                              ({opt.score} pts)
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
