import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAssessmentAssignmentById } from "@/data-access/assessment";
import { AssessmentTakingForm } from "@/components/assessments/assessment-taking-form";

export default async function TakeAssessmentPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  await requireRole(["CLIENT"]);
  const { id } = await params;

  const { data: assignment, error } = await getAssessmentAssignmentById(id);

  if (error || !assignment) {
    notFound();
  }

  // If already completed, redirect or show message
  if (assignment.status === "SUBMITTED" || assignment.status === "REVIEWED") {
    return (
      <main className="w-full flex flex-col p-6 max-w-xl mx-auto py-16 text-center space-y-4">
        <h1 className="text-xl font-bold">Assessment Already Completed</h1>
        <p className="text-sm text-muted-foreground">
          You have already submitted this assessment. Your practitioner has received your responses.
        </p>
      </main>
    );
  }

  return (
    <main className="w-full flex flex-col p-6">
      <AssessmentTakingForm assignment={assignment} />
    </main>
  );
}
