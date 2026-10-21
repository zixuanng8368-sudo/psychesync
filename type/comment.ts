import z from "zod";

export type Comment = {
    id: string;
    resource_id: string;
    user_id: string;
    parent_comment_id: Comment | null;
    comment_text: string;
    created_at: string;
    edited_at: string;
    is_deleted: boolean;
}


export const commentSchema = z.object({
  commentText: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(1000, "Comment must be 1000 characters or less."),
});

export type CommentFormValues = z.infer<typeof commentSchema>;