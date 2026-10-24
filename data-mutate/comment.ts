"use client";

import { createClient } from "@/lib/supabase/client";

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
  const supabase = createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { success: false, error: "You must be logged in to comment." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile) {
    return { success: false, error: "Unable to find user profile." };
  }

  const { error } = await supabase.from("resource_comment").insert({
    resource_id: resourceId,
    user_id: profile.id,
    parent_comment_id: parentCommentId ?? null,
    comment_text: commentText.trim(),
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}

export async function deleteComment(commentId: string): Promise<MutationResult> {
  const supabase = createClient();

  const { error } = await supabase
    .from("resource_comment")
    .update({ is_deleted: true })
    .eq("id", commentId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}
