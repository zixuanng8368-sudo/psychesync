import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import ResourceList from "@/components/resource-list";

export default async function ResourcesPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: resources, error } = await supabase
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
        updated_at,
        author:users (
          id,
          first_name,
          middle_name,
          last_name
        )
      `,
    ).eq("status", "PUBLISHED")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch resources:", error);

    return (
      <div className="flex min-h-40 items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Failed to load resources.
        </p>
      </div>
    );
  }

  return (
    <main className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
      <div className="flex flex-col mb-6">
        <h1 className="text-2xl font-bold tracking-tight">View Resources</h1>
      </div>

      <ResourceList
        resources={resources ?? []}
        isPractitioner={false}
        basePath="/portal/resources"
      />
    </main>
  );
}
