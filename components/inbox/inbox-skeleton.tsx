import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export function InboxSkeleton() {
  return (
    <div className="flex h-[calc(100vh-11rem)] min-h-[580px] w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      {/* Left Pane: Conversation List */}
      <div className="flex w-full flex-col border-r border-border bg-card md:w-80 lg:w-96 shrink-0">
        {/* Search & Tabs Header - Real UI Shell */}
        <div className="space-y-3 p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              disabled
              className="pl-9 text-xs h-9 bg-background"
            />
          </div>
          <div className="grid grid-cols-2 rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              disabled
              className="rounded-md py-1.5 font-medium bg-card text-foreground shadow-xs text-center"
            >
              Active
            </button>
            <button
              type="button"
              disabled
              className="rounded-md py-1.5 font-medium text-muted-foreground text-center"
            >
              Archived
            </button>
          </div>
        </div>

        {/* Conversation List Items - Pulsing Skeletons */}
        <div className="flex-1 divide-y divide-border/60 overflow-hidden animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 p-4">
              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-3.5 w-full" />
                <div className="flex items-center gap-1.5 pt-0.5">
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Pane: Chat Thread */}
      <div className="hidden md:flex flex-1 flex-col overflow-hidden bg-background animate-pulse">
        {/* Thread Header */}
        <div className="flex items-center justify-between border-b border-border p-4 bg-card">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
        </div>

        {/* Thread Messages */}
        <div className="flex-1 p-6 space-y-6 overflow-hidden">
          {/* Left / Inbound Bubble */}
          <div className="flex items-start gap-3 max-w-[70%]">
            <Skeleton className="h-8 w-8 rounded-full shrink-0" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-16 w-full rounded-2xl rounded-tl-xs" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>

          {/* Right / Outbound Bubble */}
          <div className="flex items-start justify-end gap-3 ml-auto max-w-[70%]">
            <div className="space-y-1.5 flex-1 flex flex-col items-end">
              <Skeleton className="h-20 w-full rounded-2xl rounded-tr-xs" />
              <Skeleton className="h-2.5 w-16" />
            </div>
            <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          </div>

          {/* Another Inbound Bubble */}
          <div className="flex items-start gap-3 max-w-[60%]">
            <Skeleton className="h-8 w-8 rounded-full shrink-0" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-12 w-full rounded-2xl rounded-tl-xs" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
        </div>

        {/* Message Input Bar */}
        <div className="border-t border-border p-4 bg-card">
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9 rounded-md shrink-0" />
            <Skeleton className="h-9 flex-1 rounded-md" />
            <Skeleton className="h-9 w-20 rounded-md shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function InboxPageSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Clinical Inbox
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Communicate securely with your assigned clients regarding consultations and ongoing therapy cases.
        </p>
      </div>
      <InboxSkeleton />
    </div>
  );
}
