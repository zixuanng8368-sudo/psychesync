"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitAppointmentFeedback } from "@/data-mutate/appointment";
import { toast } from "sonner";

interface AppointmentFeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentId: string;
  practitionerName: string;
  serviceName: string;
}

export function AppointmentFeedbackDialog({
  open,
  onOpenChange,
  appointmentId,
  practitionerName,
  serviceName,
}: Readonly<AppointmentFeedbackDialogProps>) {
  const router = useRouter();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (rating < 1 || rating > 5) {
      toast.error("Please select a rating between 1 and 5 stars.");
      return;
    }

    startTransition(async () => {
      const res = await submitAppointmentFeedback({
        appointmentId,
        rating,
        feedbackText,
      });

      if (!res.success) {
        toast.error(res.error ?? "Failed to submit session feedback.");
        return;
      }

      toast.success("Thank you! Your feedback has been recorded.");
      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold tracking-tight">
            Rate Your Consultation
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Share your experience for {serviceName} with {practitionerName}. Your feedback helps your practitioner provide better care.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-3">
          {/* Star selector */}
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled =
                  hoverRating !== null ? star <= hoverRating : star <= rating;

                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 rounded-md transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label={`Rate ${star} out of 5 stars`}
                  >
                    <Star
                      className={`h-7 w-7 transition-colors ${
                        isFilled
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/40 hover:text-amber-300"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Very Good"}
              {rating === 5 && "Excellent"}
            </span>
          </div>

          {/* Feedback notes */}
          <div className="space-y-1.5">
            <label
              htmlFor="feedback-notes"
              className="text-xs font-medium text-foreground"
            >
              Session Notes & Reflection (Optional)
            </label>
            <Textarea
              id="feedback-notes"
              placeholder="What went well or what could be improved during this session?"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              className="text-xs resize-none min-h-[90px]"
              maxLength={1000}
            />
            <p className="text-[10px] text-muted-foreground text-right">
              {feedbackText.length}/1000 characters
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isPending}
            className="text-xs gap-1.5"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Submit Feedback
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
