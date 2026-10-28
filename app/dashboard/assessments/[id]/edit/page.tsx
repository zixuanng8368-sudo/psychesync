import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAssessmentTemplateById } from "@/data-access/assessment";
import { AssessmentBuilder } from "@/components/assessments/assessment-builder";

export default async function EditAssessmentPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  await requireRole(["PRACTITIONER", "ADMIN"]);
  const { id } = await params;

  const { data: template, error } = await getAssessmentTemplateById(id);

  if (error || !template) {
    notFound();
  }

  return (
    <main className="w-full flex flex-col p-6 max-w-7xl mx-auto">
      <AssessmentBuilder initialTemplate={template} />
    </main>
  );
}
