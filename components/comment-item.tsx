import CommentActions from "./comment-action";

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

type CommentItemProps = {
  comment: Comment;
  currentUserId: string;
  currentUserRole: "CLIENT" | "PRACTITIONER" | "ADMIN";
  depth?: number;
};

function getUserName(user: Comment["user"]) {
  return [user.first_name, user.middle_name, user.last_name]
    .filter(Boolean)
    .join(" ");
}

export default function CommentItem({
  comment,
  currentUserId,
  currentUserRole,
  depth = 0,
}: Readonly<CommentItemProps>) {
  const isOwnComment = comment.user_id === currentUserId;

  const isPractitioner = comment.user.role === "PRACTITIONER";

  /*
   * A user can edit only their own comment.
   */
  const canEdit = isOwnComment;

  /*
   * Users can delete their own comments.
   * Practitioners can delete any comment.
   */
  const canDelete =
    isOwnComment ||
    currentUserRole === "PRACTITIONER";

  return (
    <div
      className={
        depth > 0
          ? "ml-8 mt-4 border-l pl-4"
          : "mt-4"
      }
    >
      <div
        className={`rounded-lg border p-4 ${
          isPractitioner
            ? "bg-muted/60"
            : "bg-background"
        }`}
      >
        {/* Author */}
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">
            {getUserName(comment.user)}
          </p>

          {isOwnComment && (
            <span className="text-xs text-muted-foreground">
              (You)
            </span>
          )}

          {isPractitioner && (
            <span className="text-xs text-muted-foreground">
              Practitioner
            </span>
          )}

          {comment.edited_at && (
            <span className="text-xs text-muted-foreground">
              (edited{" "}
              {new Date(comment.edited_at).toLocaleString()}
              )
            </span>
          )}
        </div>

        {/* Comment */}
        <div className="mt-2">
          {comment.is_deleted ? (
            <p className="text-sm italic text-muted-foreground">
              This comment has been deleted.
            </p>
          ) : (
            <p className="whitespace-pre-wrap text-sm">
              {comment.comment_text}
            </p>
          )}
        </div>

        {/* Created date */}
        <p className="mt-2 text-xs text-muted-foreground">
          {new Date(comment.created_at).toLocaleString()}
        </p>

        {/* Actions */}
        {!comment.is_deleted && (
          <div className="mt-3">
            <CommentActions
              commentId={comment.id}
              resourceId={comment.resource_id}
              currentCommentText={comment.comment_text}
              canEdit={canEdit}
              canDelete={canDelete}
            />
          </div>
        )}
      </div>

      {/* Replies */}
      {comment.replies.length > 0 && (
        <div>
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

