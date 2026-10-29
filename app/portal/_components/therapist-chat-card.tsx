import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MessageSquare, ArrowRight, Shield } from "lucide-react";

interface TherapistChatCardProps {
  conversation: {
    id: string;
    practitionerName: string;
    practitionerImage: string | null;
  } | null;
}

export function TherapistChatCard({ conversation }: TherapistChatCardProps) {
  if (!conversation) return null;

  const initials = conversation.practitionerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Avatar className="h-11 w-11 border">
            <AvatarImage src={conversation.practitionerImage || ""} alt={conversation.practitionerName} />
            <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">{conversation.practitionerName}</h3>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Shield className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                Confidential Thread
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Send a direct message to your assigned clinician regarding your sessions or questions.
            </p>
          </div>
        </div>

        <div className="self-end sm:self-auto shrink-0">
          <Button asChild size="sm" variant="outline">
            <Link href="/portal/inbox">
              <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
              <span>Chat with Clinician</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
