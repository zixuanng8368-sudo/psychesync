"use client";

import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const commentSchema = z.object({
  commentText: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(1000, "Comment must be 1000 characters or less."),
});

type CommentFormValues = z.infer<typeof commentSchema>;

type CommentFormProps = {
  resourceId: string;
};

export default function CommentForm({
  resourceId,
}: Readonly<CommentFormProps>) {
  const form = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),

    defaultValues: {
      commentText: "",
    },
  });

  const onSubmit = async (values: CommentFormValues) => {
    const supabase = createClient();

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("You must be logged in to comment.");
        return;
      }

      const { error: insertError } = await supabase
        .from("resource_comment")
        .insert({
          resource_id: resourceId,
          user_id: user.id,
          parent_comment_id: null,
          comment_text: values.commentText,
        });

      if (insertError) {
        console.error("Failed to create comment:", insertError);
        toast.error("Failed to add comment.");
        return;
      }

      toast.success("Comment added successfully.");

      form.reset();

      window.location.reload();
    } catch (error) {
      console.error("Create comment error:", error);
      toast.error("Something went wrong.");
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="mt-6 space-y-3"
    >
      <Controller
        name="commentText"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <textarea
              {...field}
              placeholder="Write a comment..."
              rows={4}
              disabled={form.formState.isSubmitting}
              className="
                w-full
                rounded-md
                border
                border-input
                bg-background
                px-3
                py-2
                text-sm
                outline-none
                focus:ring-2
                focus:ring-primary
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            />

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? "Posting..."
            : "Post Comment"}
        </Button>
      </div>
    </form>
  );
}

