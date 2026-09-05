import { createClient } from "@/lib/supabase/server";
import CommentForm from "./comment-form";
import CommentItem from "./comment-item";

type Comment = {
  id: string;
  resource_id: string;
  user_id: string;
  parent_comment_id: string | null;
  comment_text: string;
  created_at: string;
  edited_at: string | null;
  is_deleted: boolean;
  user: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    role: "CLIENT" | "PRACTITIONER" | "ADMIN";
  };
  replies: Comment[];
};

type ResourceCommentsProps = {
  resourceId: string;
};

export default async function ResourceComments({
  resourceId,
}: Readonly<ResourceCommentsProps>) {
  const supabase = await createClient();

  /*
   * Get the currently logged-in user.
   */
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  /*
   * Get the current user's role.
   */
  const { data: currentUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!currentUser) {
    return null;
  }

  /*
   * Fetch all comments for this resource.
   */
  const { data: comments, error } = await supabase
    .from("resource_comment")
    .select(
      `
        id,
        resource_id,
        user_id,
        parent_comment_id,
        comment_text,
        created_at,
        edited_at,
        is_deleted,
        user:users!resource_comment_user_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          role
        )
      `,
    )
    .eq("resource_id", resourceId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Failed to fetch resource comments:", error);

    return (
      <div className="py-8">
        <p className="text-sm text-muted-foreground">
          Unable to load comments.
        </p>
      </div>
    );
  }

  /*
   * Convert the flat database result into a nested comment tree.
   */
  const commentMap = new Map<string, Comment>();
  const rootComments: Comment[] = [];

  for (const comment of comments ?? []) {
    /*
     * Supabase may return the related user as an array
     * even though each comment has only one user.
     */
    const rawUser = comment.user as unknown;

    const user = (
      Array.isArray(rawUser) ? rawUser[0] : rawUser
    ) as Comment["user"];

    const commentWithReplies: Comment = {
      ...comment,
      user,
      replies: [],
    };

    commentMap.set(comment.id, commentWithReplies);
  }

  /*
   * Build the nested comment tree.
   */
  for (const comment of comments ?? []) {
    const currentComment = commentMap.get(comment.id);

    if (!currentComment) {
      continue;
    }

    if (comment.parent_comment_id) {
      const parentComment = commentMap.get(
        comment.parent_comment_id,
      );

      if (parentComment) {
        parentComment.replies.push(currentComment);
      }
    } else {
      rootComments.push(currentComment);
    }
  }

  return (
    <section className="mt-10 border-t pt-8">
      <h2 className="text-xl font-semibold">
        Comments
      </h2>

      {/* New top-level comment */}
      <CommentForm resourceId={resourceId} />

      {/* Existing comments */}
      {rootComments.length === 0 ? (
        <div className="flex min-h-32 items-center justify-center">
          <p className="text-sm text-muted-foreground">
            No comments yet.
          </p>
        </div>
      ) : (
        <div>
          {rootComments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUserId={user.id}
              currentUserRole={currentUser.role}
            />
          ))}
        </div>
      )}
    </section>
  );
}