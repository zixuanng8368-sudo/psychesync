import Link from "next/link";

export function EmptyAppointmentState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-muted/20 my-auto h-screen">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
        <svg
          className="h-7 w-7"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.5"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
          />
        </svg>
      </div>
      <h2 className="text-lg font-semibold">No appointments scheduled</h2>
      <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-6">
        You don&apos;t have any upcoming or past appointments. Choose a service
        to book your next session.
      </p>
      <Link
        href="appointments/new"
        className="rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow hover:opacity-90 transition"
      >
        Browse Services & Book
      </Link>
    </div>
  );
}