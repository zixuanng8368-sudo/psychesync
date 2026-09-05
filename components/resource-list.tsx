
import ResourceCard from "./resource-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Resource = {
  id: string;
  practitioner_id: string;
  title: string;
  description: string;
  category: string;
  resource_type: "ARTICLE" | "VIDEO" | "DOCUMENT";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  image_url: string;
  file_url: string | null;
  content: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

type ResourceListProps = {
  resources: Resource[];
  isPractitioner: boolean;
  basePath: string;
};

export default function ResourceList({
  resources,
  isPractitioner,
  basePath,
}: Readonly<ResourceListProps>) {
  if (resources.length === 0) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
        <h3 className="text-lg font-semibold">
          {isPractitioner
            ? "You haven't created any resources yet"
            : "No resources available"}
        </h3>

        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {isPractitioner
            ? "Create your first resource to share helpful educational content with your clients."
            : "There are currently no resources available."}
        </p>

        {isPractitioner && (
          <Button asChild className="mt-5">
            <Link href="/dashboard/resources/new">
              Create Resource
            </Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {resources.map((resource) => (
        <ResourceCard
          key={resource.id}
          resource={resource}
          isPractitioner={isPractitioner}
          basePath={basePath}
        />
      ))}
    </div>
  );
}

