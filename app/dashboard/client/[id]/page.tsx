import { Suspense } from "react";

export default async function ClientIdPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return (
    <main className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
      <div className="flex flex-col mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
      </div>
      <Suspense
        fallback={
          <p className="text-muted-foreground">Loading Client info...</p>
        }
      >
        <h1>Client Id: {id}</h1>
      </Suspense>
    </main>
  );
}
