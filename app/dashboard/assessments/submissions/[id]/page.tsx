import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAssessmentResponseDetails } from "@/data-access/assessment";
import { SubmissionReviewView } from "@/components/assessments/submission-review-view";

export default async function SubmissionReviewPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  await requireRole(["PRACTITIONER", "ADMIN"]);
  const { id } = await params;

  const { data: response, error } = await getAssessmentResponseDetails(id);

  if (error || !response) {
    notFound();
  }

  return (
    <main className="w-full flex flex-col p-6 max-w-5xl mx-auto">
      <SubmissionReviewView response={response} />
    </main>
  );
}
