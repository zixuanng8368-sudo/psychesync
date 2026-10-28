import Link from "next/link";
import { notFound } from "next/navigation";
import { XCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  // If cancelled by practitioner, inform client
  if (assignment.status === "CANCELLED") {
    return (
      <main className="w-full flex flex-col p-6 max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="p-3 bg-muted rounded-full w-fit mx-auto text-muted-foreground">
          <XCircle className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="text-xl font-bold">Assessment Cancelled</h1>
        <p className="text-sm text-muted-foreground">
          This assessment assignment has been cancelled by your practitioner. You do not need to complete this questionnaire.
        </p>
        <div className="pt-2">
          <Button asChild variant="outline" className="gap-2">
            <Link href="/portal/assessments">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Assessments</span>
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  // If already completed, redirect or show message
  if (assignment.status === "SUBMITTED" || assignment.status === "REVIEWED") {
    return (
      <main className="w-full flex flex-col p-6 max-w-xl mx-auto py-16 text-center space-y-4">
        <h1 className="text-xl font-bold">Assessment Already Completed</h1>
        <p className="text-sm text-muted-foreground">
          You have already submitted this assessment. Your practitioner has received your responses.
        </p>
        <div className="pt-2">
          <Button asChild variant="outline" className="gap-2">
            <Link href="/portal/assessments">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Assessments</span>
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full flex flex-col p-6">
      <AssessmentTakingForm assignment={assignment} />
    </main>
  );
}
