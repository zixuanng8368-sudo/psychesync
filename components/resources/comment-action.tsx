"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { CommentFormValues, commentSchema } from "@/type/comment";

type CommentActionsProps = {
  commentId: string;
  resourceId: string;
  currentCommentText: string;
  canEdit: boolean;
  canDelete: boolean;
};

export default function CommentActions({
  commentId,
  resourceId,
  currentCommentText,
  canEdit,
  canDelete,
}: Readonly<CommentActionsProps>) {
  const router = useRouter();

  const [showReply, setShowReply] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const replyForm = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      commentText: "",
    },
  });

  const editForm = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      commentText: currentCommentText,
    },
  });

  const handleReply = async (values: CommentFormValues) => {
    const supabase = createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      toast.error(userError?.message ?? "You must be logged in to reply.");
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (profileError || !profile) {
      toast.error(profileError?.message ?? "Unable to find your user profile.");
      return;
    }
    const { error: insertError } = await supabase
      .from("resource_comment")
      .insert({
        resource_id: resourceId,
        user_id: profile.id,
        parent_comment_id: commentId,
        comment_text: values.commentText,
      });
    if (insertError) {
      toast.error(insertError.message);
      return;
    }
    toast.success("Reply added successfully.");
    replyForm.reset();
    setShowReply(false);
    router.refresh();
  };
  const handleEdit = async (values: CommentFormValues) => {
    const supabase = createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      toast.error(
        userError?.message ?? "You must be logged in to edit a comment.",
      );
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (profileError || !profile) {
      toast.error(profileError?.message ?? "Unable to find your user profile.");
      return;
    }
    const { error: updateError } = await supabase
      .from("resource_comment")
      .update({
        comment_text: values.commentText,
        edited_at: new Date().toISOString(),
      })
      .eq("id", commentId)
      .eq("user_id", profile.id);
    if (updateError) {
      toast.error(updateError.message);
      return;
    }
    toast.success("Comment updated successfully.");
    setShowEdit(false);
    router.refresh();
  };
  const handleDelete = async () => {
    const supabase = createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      toast.error(
        userError?.message ?? "You must be logged in to delete a comment.",
      );
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();
    if (profileError || !profile) {
      toast.error(profileError?.message ?? "Unable to find your user profile.");
      return;
    }
    let deleteQuery = supabase
      .from("resource_comment")
      .update({ is_deleted: true })
      .eq("id", commentId);
    if (profile.role !== "PRACTITIONER") {
      deleteQuery = deleteQuery.eq("user_id", profile.id);
    }
    const { error: updateError } = await deleteQuery;
    if (updateError) {
      toast.error(updateError.message);
      return;
    }
    toast.success("Comment deleted.");
    setShowDeleteDialog(false);
    router.refresh();
  };

  return (
    <div className="space-y-3">
      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setShowReply((previous) => !previous);
            setShowEdit(false);
          }}
        >
          Reply
        </Button>

        {canEdit && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowEdit((previous) => !previous);
              setShowReply(false);
            }}
          >
            Edit
          </Button>
        )}

        {canDelete && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setShowDeleteDialog(true)}
          >
            Delete
          </Button>
        )}
      </div>

      {/* Reply form */}
      {showReply && (
        <form
          onSubmit={replyForm.handleSubmit(handleReply)}
          className="space-y-2"
        >
          <Controller
            name="commentText"
            control={replyForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <textarea
                  {...field}
                  placeholder="Write a reply..."
                  rows={3}
                  disabled={replyForm.formState.isSubmitting}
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

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowReply(false);
                replyForm.reset();
              }}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={replyForm.formState.isSubmitting}
            >
              {replyForm.formState.isSubmitting ? "Replying..." : "Reply"}
            </Button>
          </div>
        </form>
      )}

      {/* Edit form */}
      {showEdit && canEdit && (
        <form
          onSubmit={editForm.handleSubmit(handleEdit)}
          className="space-y-2"
        >
          <Controller
            name="commentText"
            control={editForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <textarea
                  {...field}
                  rows={3}
                  disabled={editForm.formState.isSubmitting}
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

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowEdit(false);
                editForm.reset({
                  commentText: currentCommentText,
                });
              }}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={editForm.formState.isSubmitting}
            >
              {editForm.formState.isSubmitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete comment?</DialogTitle>

            <DialogDescription>
              Are you sure you want to delete this comment? The comment will be
              marked as deleted and will no longer be displayed normally.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowDeleteDialog(false)}
            >
              Cancel
            </Button>

            <Button type="button" variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
