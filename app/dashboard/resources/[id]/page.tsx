import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import RichTextEditor from "@/components/tiptap-editor/rich-text-editor";
import Link from "next/link";
import Image from "next/image";
import ResourceComments from "@/components/resources/resource-comment";

type ResourcePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ResourcePage({
  params,
}: Readonly<ResourcePageProps>) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: resource, error } = await supabase
    .from("resource")
    .select(`
      id,
      title,
      description,
      category,
      resource_type,
      status,
      image_url,
      file_url,
      content,
      created_at,
      updated_at,
      practitioner:user_profile (
        first_name,
        last_name
      )
    `)
    .eq("id", id)
    .single();

  if (error || !resource) {
    notFound();
  }

  const practitioner = Array.isArray(resource.practitioner)
    ? resource.practitioner[0]
    : resource.practitioner;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
      {/* Return Button */}
      <div>
        <Link
          href="/dashboard/resources"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resource Library
        </Link>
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
          <p className="text-sm font-medium text-muted-foreground">
            {resource.category}
          </p>

          <h1 className="text-4xl font-bold">
            {resource.title}
          </h1>

          <p className="text-lg text-muted-foreground">
            {resource.description}
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>By</span>
          <span className="font-medium text-foreground">
            {practitioner?.first_name} {practitioner?.last_name}
          </span>
          <span>•</span>
          <span>
            Updated {new Date(resource.updated_at).toLocaleDateString()}
          </span>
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
