import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, SquarePen } from "lucide-react";

import ResourceComments from "@/components/resources/resource-comment";
import RichTextEditor from "@/components/tiptap-editor/rich-text-editor";
import ResourceDetailSkeleton from "@/components/skeleton/resource";
import { Button } from "@/components/ui/button";
import { getPractitionerResource } from "@/data-access/resource";
import { formatDate, formatFullName } from "@/util/formatter";

type ResourcePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ResourcePage({
  params,
}: Readonly<ResourcePageProps>) {
  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <Suspense fallback={<ResourceDetailSkeleton />}>
        <ResourceContainer params={params} />
      </Suspense>
    </main>
  );
}

type ResourceContainerProps = {
  params: ResourcePageProps["params"];
};

async function ResourceContainer({
  params,
}: Readonly<ResourceContainerProps>) {
  const { id } = await params;

  const { data: resource, error } = await getPractitionerResource({ id });

  if (error || !resource) {
    notFound();
  }

  const authorName = formatFullName(
    resource.author.first_name,
    resource.author.last_name,
    resource.author.middle_name,
  );

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard/resources"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resource Library
        </Link>

        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/resources/${resource.id}/edit`}>
            <SquarePen className="mr-1.5 h-4 w-4" />
            Edit Resource
          </Link>
        </Button>
      </div>

      {/* Cover Image */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-muted shadow-sm">
        <Image
          src={resource.image_url}
          alt={resource.title}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 896px"
          className="object-cover"
        />
      </div>

      {/* Header */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-primary">
              {resource.category}
            </p>
            <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {resource.resource_type}
            </span>
            <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {resource.status}
            </span>
          </div>

          <h1 className="text-4xl font-bold">{resource.title}</h1>

          <p className="text-lg text-muted-foreground">
            {resource.description}
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>By</span>
          <span className="font-medium text-foreground">{authorName}</span>
          <span>•</span>
          <span>Updated {formatDate(resource.updated_at)}</span>
        </div>
      </div>

      {/* Rich Text Content */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <RichTextEditor initialContent={resource.content} editable={false} />
      </div>

      {/* Attachment Link */}
      {resource.file_url && (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="text-base font-semibold">Attached File</h2>
          <a
            href={resource.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center text-sm font-medium text-primary hover:underline"
          >
            Download / View Attachment
          </a>
        </div>
      )}

      {/* Comments */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <ResourceComments resourceId={resource.id} />
      </div>
    </div>
  );
}
