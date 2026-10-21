import ResourceForm from "@/components/resources/resource-form";

export default function NewResourcePage() {
  return (
    <main className="flex h-full min-h-0 flex-col p-6">
      <div className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold">
          Create Resource
        </h1>

        <p className="text-sm text-muted-foreground">
          Create a new resource for your clients.
        </p>
      </div>

      <div className="min-h-0 flex-1">
        <ResourceForm />
      </div>
    </main>
  );
}