import { JSONContent } from "@tiptap/core";
import { UserProfile } from "./clients";
import z from "zod";
import { parseVideoEmbedUrl } from "@/lib/storage/resource-path";

export const RESOURCE_STATUS = [
  "DRAFT", 
  "PUBLISHED", 
  "ARCHIVED"
] as const;
export type ResourceStatus = (typeof RESOURCE_STATUS)[number];
export const RESOURCE_TYPE = [
  "ARTICLE",
  "VIDEO",
  "WORKSHEET",
  "GUIDE",
  "LINK",
] as const;
export type ResourceType = (typeof RESOURCE_TYPE)[number];

export type Resource = {
  id: string;
  practitioner_id: string;
  title: string;
  description: string;
  category: string;
  resource_type: ResourceType;
  status: ResourceStatus;
  image_url: string;
  file_url: string | null;
  content: JSONContent;
  created_at: string;
  updated_at: string;
};

export type ResourceAuthor = Pick<
  UserProfile,
  "id" | "first_name" | "middle_name" | "last_name"
>;

export type ResourceCardItem = Pick<
  Resource,
  | "id"
  | "title"
  | "description"
  | "category"
  | "resource_type"
  | "status"
  | "image_url"
  | "updated_at"
> & {
  author: ResourceAuthor;
};

export type CurrentResourceType = Pick<
  Resource,
  | "id"
  | "title"
  | "description"
  | "category"
  | "resource_type"
  | "content"
  | "image_url"
  | "file_url"
  | "created_at"
  | "updated_at"
> & {
  author: ResourceAuthor;
};

export const baseResourceSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(255, "Title must be 255 characters or less"),
  description: z
    .string()
    .min(1, "Description is required")
    .max(500, "Description must be 500 characters or less"),
  resourceCategory: z.string().min(1, "Category is required"),
  resourceType: z.enum(RESOURCE_TYPE),
  status: z.enum(RESOURCE_STATUS),
  image: z
    .instanceof(File, { message: "Image is required" })
    .refine(
      (file) => file.size <= 5 * 1024 * 1024,
      "Image must be less than 5MB",
    )
    .refine(
      (file) => file.type.startsWith("image/"),
      "Only image files are allowed",
    ),
  file: z
    .instanceof(File)
    .refine(
      (file) => file.size <= 10 * 1024 * 1024,
      "File size must be less than 10MB",
    )
    .optional(),
  externalUrl: z.string().optional(),
  content: z.custom<JSONContent>(
    (value) => typeof value === "object" && value !== null && "type" in value,
    "Invalid editor content",
  ),
});

function validateTypeSpecificUrl(
  data: { resourceType: ResourceType; externalUrl?: string },
  ctx: z.RefinementCtx,
) {
  if (data.resourceType === "VIDEO") {
    const raw = data.externalUrl?.trim() ?? "";
    if (!raw) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A YouTube or Vimeo video URL is required for VIDEO resources.",
        path: ["externalUrl"],
      });
      return;
    }
    if (!parseVideoEmbedUrl(raw)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid YouTube or Vimeo URL.",
        path: ["externalUrl"],
      });
    }
  } else if (data.resourceType === "LINK") {
    const raw = data.externalUrl?.trim() ?? "";
    if (!raw) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "An external URL is required for LINK resources.",
        path: ["externalUrl"],
      });
      return;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid http:// or https:// URL.",
        path: ["externalUrl"],
      });
    }
  }
}

export const resourceSchema = baseResourceSchema.superRefine(
  validateTypeSpecificUrl,
);
export type ResourceFormValues = z.infer<typeof resourceSchema>;

export const editResourceSchema = baseResourceSchema
  .extend({
    image: baseResourceSchema.shape.image.optional(),
  })
  .superRefine(validateTypeSpecificUrl);
export type EditResourceFormValues = z.infer<typeof editResourceSchema>;
