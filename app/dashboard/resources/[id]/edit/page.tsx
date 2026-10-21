import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditResourceForm from "@/components/resources/edit-resource-form";
import { requireRole } from "@/lib/auth";

type ResourceEditPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ResourceEditPage({
  params,
}: Readonly<ResourceEditPageProps>) {
  const { userProfileId } = await requireRole(["PRACTITIONER"])
  const { id } = await params;
  const supabase = await createClient();
  // Get the resource
  const { data: resource, error: resourceError } = await supabase
    .from("resource")
    .select(
      `
        id,
        practitioner_id,
        title,
        description,
        category,
        resource_type,
        status,
        image_url,
        file_url,
        content,
        created_at,
        updated_at
      `,
    )
    .eq("id", id)
    .eq("practitioner_id", userProfileId)
    .single();

  if (resourceError || !resource) {
    notFound();
  }

  return (
    <div className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Edit Resource</h1>
          <p className="text-sm text-muted-foreground">
            Update your resource information and content.
          </p>
        </div>
      </div>
      <EditResourceForm resource={resource} />
    </div>
  );
}
