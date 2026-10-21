"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import RichTextEditor from "../tiptap-editor/rich-text-editor";
import { toast } from "sonner";

import {
  RESOURCE_STATUS,
  RESOURCE_TYPE,
  resourceSchema,
  type ResourceFormValues,
} from "@/type/resource";


import { useRouter } from "next/navigation";
import { createResource } from "@/data-mutate/resource";

export default function ResourceForm() {
  const router = useRouter()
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

  async function onSubmit(values: ResourceFormValues) {
    const result = await createResource(values);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Resource created successfully.");

    form.reset();
    setFormKey((previous) => previous + 1);
    router.push("/dashboard/resources")
    router.refresh()
  }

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
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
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
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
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
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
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
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
              "
            >
              {RESOURCE_TYPE.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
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
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
              "
            >
              {RESOURCE_STATUS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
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
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
              "
            />

            {field.value && (
              <p className="text-sm text-muted-foreground">
                Selected: {field.value.name}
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
              accept=".pdf,.doc,.docx"
              onChange={(event) => {
                const file = event.target.files?.[0];
                field.onChange(file);
              }}
              className="
                w-full rounded-md border border-input
                bg-background px-3 py-2 text-sm
                outline-none focus:ring-2 focus:ring-primary
              "
            />

            {field.value && (
              <p className="text-sm text-muted-foreground">
                Selected: {field.value.name}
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

      {/* Submit */}
      <Button
        type="submit"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting
          ? "Saving"
          : "Save Resource"}
      </Button>
    </form>
  );
}

