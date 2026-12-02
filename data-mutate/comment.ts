import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export type CreateCommentInput = {
  resourceId: string;
  commentText: string;
  parentCommentId?: string | null;
};

export type MutationResult = {
  success: boolean;
  error: string | null;
};

export async function createComment({
  resourceId,
  commentText,
  parentCommentId,
}: CreateCommentInput): Promise<MutationResult> {
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const supabase = await createClient();

  const { error } = await supabase.from("resource_comment").insert({
    resource_id: resourceId,
    user_id: userProfileId,
    parent_comment_id: parentCommentId ?? null,
    comment_text: commentText.trim(),
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}

export async function deleteComment(commentId: string): Promise<MutationResult> {
  await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("resource_comment")
    .update({ is_deleted: true })
    .eq("id", commentId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}
