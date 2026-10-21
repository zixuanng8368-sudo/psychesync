import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import ResourceComments from "@/components/resources/resource-comment";
import RichTextEditor from "@/components/tiptap-editor/rich-text-editor";
import { getCurrentResource } from "@/data-access/resource";
import ResourceDetailSkeleton from "@/components/skeleton/resource";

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

  const { data: resource, error } = await getCurrentResource({ id });

  if (error || !resource) {
    notFound();
  }

  return (
    <div className="space-y-8">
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
          <p className="text-sm font-medium text-muted-foreground">
            {resource.category}
          </p>

          <h1 className="text-4xl font-bold">{resource.title}</h1>

          <p className="text-lg text-muted-foreground">
            {resource.description}
          </p>
        </div>

        {/* Practitioner / Date */}
        <div className="border-y py-4 text-sm text-muted-foreground">
          <p>
            By{" "}
            {resource.author
              ? `${resource.author.first_name} ${resource.author.last_name}`
              : "Unknown practitioner"}
          </p>

          <p>
            Published on{" "}
            {new Date(resource.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="prose max-w-none dark:prose-invert">
        <RichTextEditor
          initialContent={resource.content}
          editable={false}
        />
      </div>

      {/* Attachment */}
      {resource.file_url && (
        <div className="border-t pt-6">
          <p className="text-sm font-medium">Attachment</p>

          <Link
            href={resource.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary underline"
          >
            View attachment
          </Link>
        </div>
      )}

      <ResourceComments resourceId={resource.id} />
    </div>
  );
}

