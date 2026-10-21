import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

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
    <div className="mx-auto w-full max-w-4xl space-y-8 p-6">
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

        {/* Practitioner / Date */}
        <div className="border-y py-4 text-sm text-muted-foreground">
          <p>
            By{" "}
            {practitioner
              ? `${practitioner.first_name} ${practitioner.last_name}`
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
          <p className="text-sm font-medium">
            Attachment
          </p>

          <Link href={resource.file_url}>
            {resource.file_url}
          </Link>
        </div>
      )}
      <ResourceComments resourceId={resource.id} />
    </div>
  );
}