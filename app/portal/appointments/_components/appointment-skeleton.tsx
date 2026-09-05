export function AppointmentsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="flex flex-col justify-between w-full max-w-sm h-72 rounded-xl border bg-card p-5 animate-pulse"
        >
          <div className="flex items-center justify-between pb-3 border-b">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-muted" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-24 bg-muted rounded" />
                <div className="h-2.5 w-32 bg-muted rounded" />
              </div>
            </div>
            <div className="h-5 w-16 bg-muted rounded-full" />
          </div>

          <div className="space-y-3 py-3">
            <div className="h-4 w-3/4 bg-muted rounded" />
            <div className="h-20 bg-muted/60 rounded-lg" />
          </div>

          <div className="h-8 w-full bg-muted rounded-md" />
        </div>
      ))}
    </div>
  );
}