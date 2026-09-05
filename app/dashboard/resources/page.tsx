import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import ResourceList from "@/components/resource-list";
import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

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
        updated_at
      `,
    )
    .eq("practitioner_id", user.id)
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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Resources</h1>
        
        <Link
          href="resources/new"
          className={`${buttonVariants({variant: "default"})}`}
        >
          Create New Resources
          <Plus />
        </Link>
      </div>

      <ResourceList
        resources={resources ?? []}
        isPractitioner={true}
        basePath="/dashboard/resources"
      />
    </main>
  );
}
