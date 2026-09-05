import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import DeleteResourceButton from "./delete-resource-button";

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
  author?: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
  };
};

type ResourceCardProps = {
  resource: Resource;
  isPractitioner: boolean;
  basePath: string;
};

function getUserName(user: Resource["author"]) {
  return [user?.first_name, user?.middle_name, user?.last_name]
    .filter(Boolean)
    .join(" ");
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ResourceCard({
  resource,
  isPractitioner,
  basePath,
}: Readonly<ResourceCardProps>) {
  return (
    <div className="flex h-full min-h-120 flex-col overflow-hidden rounded-lg border bg-background shadow-sm">
      {/* Image */}
      <div className="relative h-48 w-full shrink-0 overflow-hidden bg-muted">
        <Image
          src={resource.image_url}
          alt={resource.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover"
        />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Category and Type */}
        <div className="flex h-6 items-center justify-between gap-3 text-sm text-muted-foreground">
          <span className="line-clamp-1 min-w-0 font-medium">
            {resource.category}
          </span>

          <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs font-medium">
            {resource.resource_type}
          </span>
        </div>

        {/* Title */}
        <h2 className="mt-3 line-clamp-2 text-lg font-semibold leading-snug">
          {resource.title}
        </h2>

        {/* Description */}
        <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
          {resource.description}
        </p>

        {/* Author */}
        <p className="mt-3 text-sm text-muted-foreground">
          By{" "}
          <span className="font-medium text-foreground">
            {isPractitioner ? "You" : getUserName(resource.author)}
          </span>
        </p>

        {/* Created Date / Status */}
        <div className="mt-2 min-h-5 text-xs text-muted-foreground">
          {isPractitioner ? (
            <>
              Status:{" "}
              <span className="font-medium text-foreground">
                {resource.status}
              </span>
            </>
          ) : (
            <>
              Published:{" "}
              <span className="font-medium text-foreground">
                {formatDate(resource.updated_at)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 p-5 pt-0">
        <Button asChild className="flex-1">
          <Link href={`${basePath}/${resource.id}`}>
            View Resource
          </Link>
        </Button>

        {isPractitioner && (
          <>
            <Button variant="outline" asChild className="flex-1">
              <Link href={`${basePath}/${resource.id}/edit`}>
                Edit
              </Link>
            </Button>

            <DeleteResourceButton
              resourceId={resource.id}
              resourceTitle={resource.title}
            />
          </>
        )}
      </div>
    </div>
  );
}

