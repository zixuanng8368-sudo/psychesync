import ResourceCard from "./resource-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ResourceCardItem } from "@/type/resource";

type ResourceListProps = {
  resources: ResourceCardItem[];
  isPractitioner: boolean;
  isFiltered: boolean;
  basePath: string;
};

export default function ResourceList({
  resources,
  isPractitioner,
  isFiltered,
  basePath,
}: Readonly<ResourceListProps>) {
  if (resources.length === 0) {
    let emptyTitle = "No resources available";
    let emptyDescription = "There are currently no resources available.";

    if (isFiltered) {
      emptyTitle = "No resources found";
      emptyDescription =
        "No resources match your search or selected filters.";
    } else if (isPractitioner) {
      emptyTitle = "You haven't created any resources yet";
      emptyDescription =
        "Create your first resource to share helpful educational content with your clients.";
    }

    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
        <h3 className="text-lg font-semibold">{emptyTitle}</h3>

        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {emptyDescription}
        </p>

        {isPractitioner && !isFiltered && (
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

