import { Suspense } from "react";

export default async function InboxPage() {
  return (
    <main className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
          <div className="flex flex-col mb-6">
            <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
          </div>
          <Suspense fallback="Loading resources...">
            <h1>Appointment Page</h1>
          </Suspense>
        </main>
  );
}
