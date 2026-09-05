"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import RichTextEditor from "./tiptap-editor/rich-text-editor";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

type Resource = {
  id: string;
  practitioner_id: string;
  title: string;
  description: string;
  category: string;
  resource_type: "ARTICLE" | "VIDEO" | "DOCUMENT";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  image_url: string;
  file_url: string | null;
  content: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

const resourceSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(255, "Title must be 255 characters or less"),

  description: z
    .string()
    .min(1, "Description is required")
    .max(500, "Description must be 500 characters or less"),

  resourceCategory: z.string().min(1, "Category is required"),

  resourceType: z.enum(["ARTICLE", "VIDEO", "DOCUMENT"]),

  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),

  image: z
    .instanceof(File)
    .refine(
      (file) => file.size <= 5 * 1024 * 1024,
      "Image must be less than 5MB",
    )
    .refine(
      (file) => file.type.startsWith("image/"),
      "Only image files are allowed",
    )
    .optional(),

  file: z
    .instanceof(File)
    .refine(
      (file) => file.size <= 10 * 1024 * 1024,
      "File size must be less than 10MB",
    )
    .optional(),

  content: z.object({
    type: z.string(),
    content: z.array(z.any()),
  }),
});

type ResourceFormValues = z.infer<typeof resourceSchema>;

type EditResourceFormProps = {
  resource: Resource;
};

function getStoragePath(url: string | null) {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/resource-files/";
    const index = parsed.pathname.indexOf(marker);

    if (index === -1) {
      return null;
    }

    const rawPath = parsed.pathname.slice(index + marker.length);

    return decodeURIComponent(rawPath).replace(/^\/+/, "");
  } catch {
    return null;
  }
}

export default function EditResourceForm({
  resource,
}: Readonly<EditResourceFormProps>) {
  const router = useRouter();
  const supabase = createClient();

  const [formKey, setFormKey] = useState(0);

  const form = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceSchema),

    defaultValues: {
      title: resource.title,
      description: resource.description,
      resourceCategory: resource.category,
      resourceType: resource.resource_type,
      status: resource.status,
      image: undefined,
      file: undefined,
      content: resource.content,
    },
  });

  const onSubmit = async (values: ResourceFormValues) => {
    let newImagePath: string | null = null;
    let newFilePath: string | null = null;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("You must be logged in to edit a resource.");
        return;
      }

      // Verify that the current user owns the resource
      if (resource.practitioner_id !== user.id) {
        toast.error("You are not allowed to edit this resource.");
        return;
      }

      let imageUrl = resource.image_url;
      let fileUrl = resource.file_url;

      // Upload new image if one was selected
      if (values.image) {
        const uniqueImageName = `${crypto.randomUUID()}-${values.image.name}`;

        newImagePath = `images/${user.id}/${uniqueImageName}`;

        const { error: imageUploadError } = await supabase.storage
          .from("resource-files")
          .upload(newImagePath, values.image);

        if (imageUploadError) {
          console.error(imageUploadError);
          toast.error("Failed to upload image.");
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage
          .from("resource-files")
          .getPublicUrl(newImagePath);

        imageUrl = publicUrl;
      }

      // Upload new file if one was selected
      if (values.file) {
        const uniqueFileName = `${crypto.randomUUID()}-${values.file.name}`;

        newFilePath = `files/${user.id}/${uniqueFileName}`;

        const { error: fileUploadError } = await supabase.storage
          .from("resource-files")
          .upload(newFilePath, values.file);

        if (fileUploadError) {
          console.error(fileUploadError);

          // Clean up newly uploaded image
          if (newImagePath) {
            await supabase.storage
              .from("resource-files")
              .remove([newImagePath]);
          }

          toast.error("Failed to upload file.");
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage
          .from("resource-files")
          .getPublicUrl(newFilePath);

        fileUrl = publicUrl;
      }

      // Update database record
      const { error: updateError } = await supabase
        .from("resource")
        .update({
          title: values.title,
          description: values.description,
          category: values.resourceCategory,
          resource_type: values.resourceType,
          status: values.status,
          image_url: imageUrl,
          file_url: fileUrl,
          content: values.content,
        })
        .eq("id", resource.id)
        .eq("practitioner_id", user.id);

      if (updateError) {
        console.error(updateError);

        // Clean up newly uploaded objects
        const pathsToRemove = [newImagePath, newFilePath].filter(
          (path): path is string => Boolean(path),
        );

        if (pathsToRemove.length > 0) {
          await supabase.storage
            .from("resource-files")
            .remove(pathsToRemove);
        }

        toast.error("Failed to update resource.");
        return;
      }

      // Delete old image if it was replaced
      if (values.image) {
        const oldImagePath = getStoragePath(resource.image_url);

        if (oldImagePath) {
          const { error: oldImageDeleteError } = await supabase.storage
            .from("resource-files")
            .remove([oldImagePath]);

          if (oldImageDeleteError) {
            console.error(oldImageDeleteError);
          }
        }
      }

      // Delete old file if it was replaced
      if (values.file && resource.file_url) {
        const oldFilePath = getStoragePath(resource.file_url);

        if (oldFilePath) {
          const { error: oldFileDeleteError } = await supabase.storage
            .from("resource-files")
            .remove([oldFilePath]);

          if (oldFileDeleteError) {
            console.error(oldFileDeleteError);
          }
        }
      }

      toast.success("Resource updated successfully.");

      router.push("/dashboard/resources");
      router.refresh();
    } catch (error) {
      console.error("Update resource error:", error);

      const pathsToRemove = [newImagePath, newFilePath].filter(
        (path): path is string => Boolean(path),
      );

      if (pathsToRemove.length > 0) {
        await supabase.storage
          .from("resource-files")
          .remove(pathsToRemove);
      }

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-2 overflow-y-scroll px-1 scrollbar-none"
    >
      {/* Title */}
      <Controller
        name="title"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-title"
              className="block text-md font-medium"
            >
              Title
            </label>

            <input
              {...field}
              id="resource-form-title"
              type="text"
              placeholder="Enter resource title"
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

      {/* Description */}
      <Controller
        name="description"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-description"
              className="block text-md font-medium"
            >
              Description
            </label>

            <textarea
              {...field}
              id="resource-form-description"
              placeholder="Enter a short description"
              rows={4}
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

      {/* Category */}
      <Controller
        name="resourceCategory"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-category"
              className="block text-md font-medium"
            >
              Category
            </label>

            <input
              {...field}
              id="resource-form-category"
              type="text"
              placeholder="e.g. Anxiety, Stress Management"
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

      {/* Resource Type */}
      <Controller
        name="resourceType"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-type"
              className="block text-md font-medium"
            >
              Resource Type
            </label>

            <select
              {...field}
              id="resource-form-type"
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
              "
            >
              <option value="ARTICLE">Article</option>
              <option value="VIDEO">Video</option>
              <option value="DOCUMENT">Document</option>
            </select>

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* Status */}
      <Controller
        name="status"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-status"
              className="block text-md font-medium"
            >
              Status
            </label>

            <select
              {...field}
              id="resource-form-status"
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
              "
            >
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
              <option value="PUBLISHED">Published</option>
            </select>

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* Image */}
      <Controller
        name="image"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-image"
              className="block text-md font-medium"
            >
              Image
            </label>

            <input
              id="resource-form-image"
              type="file"
              key={formKey}
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                field.onChange(file);
              }}
              onBlur={field.onBlur}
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
              "
            />

            {field.value && (
              <p className="text-sm text-muted-foreground">
                Selected: {field.value.name}
              </p>
            )}

            {!field.value && resource.image_url && (
              <p className="text-sm text-muted-foreground">
                Current image will be kept unless you select a new image.
              </p>
            )}

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* File */}
      <Controller
        name="file"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="resource-form-file"
              className="block text-md font-medium"
            >
              File
            </label>

            <input
              id="resource-form-file"
              type="file"
              key={formKey}
              onChange={(event) => {
                const file = event.target.files?.[0];
                field.onChange(file);
              }}
              accept=".pdf,.doc,.docx"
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
              "
            />

            {field.value && (
              <p className="text-sm text-muted-foreground">
                Selected: {field.value.name}
              </p>
            )}

            {resource.file_url && !field.value && (
              <p className="text-sm text-muted-foreground">
                Current file will be kept unless you select a new file.
              </p>
            )}

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* Content */}
      <Controller
        name="content"
        control={form.control}
        render={({ field, fieldState }) => (
          <>
            <RichTextEditor
              key={formKey}
              initialContent={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />

            {fieldState.error && (
              <p className="text-sm text-destructive">
                Invalid content.
              </p>
            )}
          </>
        )}
      />

      <Button
        type="submit"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? "Saving" : "Save Changes"}
      </Button>
    </form>
  );
}