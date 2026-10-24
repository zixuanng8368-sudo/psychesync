"use client";

import { MessageSquare, MessagesSquare } from "lucide-react";

type EmptyStateProps = {
  type: "no-conversations" | "select-conversation" | "no-messages";
  title?: string;
  description?: string;
};

export function EmptyState({ type, title, description }: Readonly<EmptyStateProps>) {
  if (type === "select-conversation") {
    return (
      <div className="flex h-full min-h-[400px] flex-col items-center justify-center p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
          <MessagesSquare className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {title ?? "No Conversation Selected"}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          {description ??
            "Select a conversation from the list to view clinical consultation messages."}
        </p>
      </div>
    );
  }

  if (type === "no-messages") {
    return (
      <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
          <MessageSquare className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-medium text-foreground">
          {title ?? "No messages yet"}
        </h4>
        <p className="mt-1 text-xs text-muted-foreground max-w-xs">
          {description ??
            "Send a message below to start this confidential consultation session."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
        <MessageSquare className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-medium text-foreground">
        {title ?? "No conversations found"}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground max-w-xs">
        {description ??
          "Conversations are initiated from confirmed appointments or ongoing clinical cases."}
      </p>
    </div>
  );
}
