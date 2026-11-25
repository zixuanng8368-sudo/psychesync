import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import EditResourceForm from "@/components/resources/edit-resource-form";
import { getCurrentEditResource } from "@/data-access/resource";

type ResourceEditPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ResourceEditPage({
  params,
}: Readonly<ResourceEditPageProps>) {
  const { id } = await params;

  const { data: resource, error: resourceError } = await getCurrentEditResource({
    id,
  });

  if (resourceError || !resource) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-[70vh] w-full flex-col p-6">
      <div className="mb-4">
        <Link
          href={`/dashboard/resources/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resource
        </Link>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Edit Resource</h1>
          <p className="text-sm text-muted-foreground">
            Update your resource information and content.
          </p>
        </div>
      </div>

      <EditResourceForm resource={resource} />
    </main>
  );
}
