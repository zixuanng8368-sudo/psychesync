"use client";

import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import RichTextEditor from "./tiptap-editor/rich-text-editor";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";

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

  content: z.object({
    type: z.string(),
    content: z.array(z.any()),
  }),
});

type ResourceFormValues = z.infer<typeof resourceSchema>;

export default function ResourceForm() {
  const [formKey, setFormKey] = useState(0);
  const form = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceSchema),

    defaultValues: {
      title: "",
      description: "",
      resourceCategory: "",
      resourceType: "ARTICLE",
      status: "DRAFT",
      image: undefined,
      file: undefined,
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
          },
        ],
      },
    },
  });

  const onSubmit = async (values: ResourceFormValues) => {
    const supabase = createClient();

    let imagePath: string | null = null;
    let filePath: string | null = null;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("You must be logged in to create a resource.");
        return;
      }

      const uniqueImageName = `${crypto.randomUUID()}-${values.image.name}`;

      imagePath = `images/${user.id}/${uniqueImageName}`;

      const { error: imageUploadError } = await supabase.storage
        .from("resource-files")
        .upload(imagePath, values.image);

      if (imageUploadError) {
        console.error(imageUploadError);
        toast.error("Failed to upload image.");
        return;
      }

      const {
        data: { publicUrl: imageUrl },
      } = supabase.storage.from("resource-files").getPublicUrl(imagePath);

      let fileUrl: string | null = null;

      if (values.file) {
        const uniqueFileName = `${crypto.randomUUID()}-${values.file.name}`;

        filePath = `files/${user.id}/${uniqueFileName}`;

        const { error: fileUploadError } = await supabase.storage
          .from("resource-files")
          .upload(filePath, values.file);

        if (fileUploadError) {
          console.error(fileUploadError);
          await supabase.storage.from("resource-files").remove([imagePath]);

          toast.error("Failed to upload file.");
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("resource-files").getPublicUrl(filePath);

        fileUrl = publicUrl;
      }

      const { error: insertError } = await supabase.from("resource").insert({
        practitioner_id: user.id,
        title: values.title,
        description: values.description,
        category: values.resourceCategory,
        resource_type: values.resourceType,
        status: values.status,
        image_url: imageUrl,
        file_url: fileUrl,
        content: values.content,
      });

      if (insertError) {
        console.error(insertError);
        if (imagePath) {
          await supabase.storage.from("resource-files").remove([imagePath]);
        }

        if (filePath) {
          await supabase.storage.from("resource-files").remove([filePath]);
        }

        toast.error("Failed to create resource.");
        return;
      }

      toast.success("Resource created successfully.");

      form.reset();
      setFormKey((prev) => prev + 1);
    } catch (error) {
      console.error(error);

      // Cleanup uploaded objects if something unexpected happens
      if (imagePath) {
        await supabase.storage.from("resource-files").remove([imagePath]);
      }

      if (filePath) {
        await supabase.storage.from("resource-files").remove([filePath]);
      }

      toast.error("Something went wrong.");
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-2 px-1 overflow-y-scroll scrollbar-none "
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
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

            {fieldState.error && (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      {/* File URL */}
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
            {fieldState.error && (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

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
              <p className="text-sm text-destructive">Invalid content.</p>
            )}
          </>
        )}
      />
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving" : "Save Resource"}
      </Button>
    </form>
  );
}
