import "server-only";
import { createClient } from "@/lib/supabase/server";

export type CommentRecord = {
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
};

export async function getResourceComments(resourceId: string): Promise<{
  data: CommentRecord[] | null;
  error: Error | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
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
        user:user_profile!resource_comment_user_id_fkey (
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

  return {
    data: data as unknown as CommentRecord[] | null,
    error,
  };
}
