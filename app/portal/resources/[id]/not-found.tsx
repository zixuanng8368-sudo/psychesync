import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <FileQuestion className="h-8 w-8 text-muted-foreground" />
        </div>

        <h2 className="text-2xl font-semibold tracking-tight">
          Resource not found
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The resource you are looking for may have been removed, unpublished,
          or the link may no longer be valid.
        </p>

        <Link
          href="/portal/resources"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Back to resources
        </Link>
      </div>
    </div>
  );
}

