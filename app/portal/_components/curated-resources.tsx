import Link from "next/link";
import { ClientResourceSummary } from "@/type/dashboard";
import { BookOpen, ArrowRight, FileText } from "lucide-react";

interface CuratedResourcesProps {
  resources: ClientResourceSummary[];
}

export function CuratedResources({ resources }: CuratedResourcesProps) {
  if (resources.length === 0) return null;

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <h3 className="text-base font-semibold tracking-tight">
              Recommended Psychoeducational Resources
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Clinician-authored self-help guides, worksheets, and psychoeducational articles.
          </p>
        </div>

        <Link
          href="/portal/resources"
          className="inline-flex items-center text-xs font-medium text-primary hover:underline gap-1 self-start sm:self-auto"
        >
          <span>Explore Library</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {resources.map((r) => (
          <Link
            key={r.id}
            href={`/portal/resources/${r.id}`}
            className="group flex flex-col justify-between rounded-xl border bg-muted/20 p-4 hover:border-primary/50 hover:bg-muted/40 transition-all shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary px-2 py-0.5 rounded">
                  {r.category || "General"}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {r.resource_type}
                </span>
              </div>

              <h4 className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                {r.title}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {r.description}
              </p>
            </div>

            <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>By {r.author_name}</span>
              <span className="font-medium text-primary flex items-center gap-0.5">
                Read
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
