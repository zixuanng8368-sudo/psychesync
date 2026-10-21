import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import DeleteResourceButton from "./delete-resource-button";
import { ResourceCardItem } from "@/type/resource";
import { formatDate, formatFullName } from "@/util/formatter";
import { SquarePen } from "lucide-react";

type ResourceCardProps = {
  resource: ResourceCardItem;
  isPractitioner: boolean;
  basePath: string;
};

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  DRAFT: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  ARCHIVED: "border-zinc-500/20 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
};

export default function ResourceCard({
  resource,
  isPractitioner,
  basePath,
}: Readonly<ResourceCardProps>) {
  const authorName = formatFullName(
    resource.author.first_name,
    resource.author.last_name,
    resource.author.middle_name
  );

  const statusStyle =
    STATUS_STYLES[resource.status] ??
    "border-border bg-muted text-muted-foreground";

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      {/* Image Container */}
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-muted">
        <Image
          src={resource.image_url}
          alt={resource.title}
          loading="eager"
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Floating Top-Right Badge */}
        <div className="absolute right-3 top-3">
          {isPractitioner ? (
            <span
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold backdrop-blur-xs ${statusStyle}`}
            >
              {resource.status}
            </span>
          ) : (
            <span className="rounded-md border border-white/20 bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              {resource.resource_type}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Category & Meta Row */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-primary">
              {resource.category}
            </span>

            {isPractitioner && (
              <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {resource.resource_type}
              </span>
            )}
          </div>

          <span className="shrink-0 text-muted-foreground">
            Updated {formatDate(resource.updated_at)}
          </span>
        </div>

        {/* Title */}
        <h2 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug text-foreground">
          {resource.title}
        </h2>

        {/* Description */}
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {resource.description}
        </p>

        {/* Author */}
        <p className="mt-4 text-xs text-muted-foreground">
          By <span className="font-medium text-foreground">{authorName}</span>
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 p-5 pt-0">
        <Button asChild className="flex-1">
          <Link href={`${basePath}/${resource.id}`}>View Resource</Link>
        </Button>

        {isPractitioner && (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              asChild
              className="h-9 w-9 shrink-0"
              aria-label={`Edit ${resource.title}`}
            >
              <Link href={`${basePath}/${resource.id}/edit`}>
                <SquarePen className="h-4 w-4" />
              </Link>
            </Button>

            <DeleteResourceButton
              resourceId={resource.id}
              resourceTitle={resource.title}
            />
          </div>
        )}
      </div>
    </div>
  );
}