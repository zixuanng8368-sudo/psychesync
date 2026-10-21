export type UserProfile = {
  id: string;
  user_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  image: string | null;
  role: string;
  phone_number: string;
  email: string;
  created_at: string;
  updated_at: string;
};

export type ClientListItem = Pick<
  UserProfile,
  | "id"
  | "first_name"
  | "middle_name"
  | "last_name"
  | "email"
  | "image"
  | "phone_number"
  | "created_at"
>;
