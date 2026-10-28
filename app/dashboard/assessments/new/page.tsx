import { requireRole } from "@/lib/auth";
import { AssessmentBuilder } from "@/components/assessments/assessment-builder";

export default async function NewAssessmentPage() {
  await requireRole(["PRACTITIONER", "ADMIN"]);

  return (
    <main className="w-full flex flex-col p-6 max-w-7xl mx-auto">
      <AssessmentBuilder />
    </main>
  );
}
