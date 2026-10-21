"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Upload } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import imageCompression from "browser-image-compression";

import { createClient } from "@/lib/supabase/client";
import { Button } from "../ui/button";

const profileForm = z.object({
  first_name: z
    .string()
    .min(1, "First name is required")
    .max(100, "First name is too long"),

  middle_name: z
    .string()
    .max(100, "Middle name is too long")
    .optional(),

  last_name: z
    .string()
    .min(1, "Last name is required")
    .max(100, "Last name is too long"),

  image: z
    .instanceof(File)
    .refine(
      (file) => file.size <= 5 * 1024 * 1024,
      "Image must be less than 5MB",
    )
    .refine(
      (file) => file.type.startsWith("image/"),
      "File must be an image",
    )
    .optional(),
});

type Profile = z.infer<typeof profileForm>;

type ProfileFormProps = {
  first_name: string;
  middle_name: string | null;
  last_name: string;
  image: string | null;
};

function getProfileImagePath(url: string) {
  try {
    const pathname = decodeURIComponent(new URL(url).pathname);

    const marker = "/storage/v1/object/public/profile_images/";

    const index = pathname.indexOf(marker);

    if (index === -1) {
      return null;
    }

    return pathname.slice(index + marker.length);
  } catch (error) {
    console.error("Failed to extract profile image path:", error);
    return null;
  }
}

export default function ProfileForm({
  first_name,
  middle_name,
  last_name,
  image,
}: Readonly<ProfileFormProps>) {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState,
    watch,
  } = useForm<Profile>({
    resolver: zodResolver(profileForm),
    mode: "onChange",
    defaultValues: {
      first_name,
      middle_name: middle_name ?? "",
      last_name,
      image: undefined,
    },
  });

  const selectedImage = watch("image");

  const handleUpdateProfile = async (values: Profile) => {
    const supabase = createClient();

    let imagePath: string | null = null;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Unable to identify the current user.");
        return;
      }

      let imageUrl = image;

      /*
       * Upload new profile image
       */
      if (values.image) {
        let compressedImage: File;

        try {
          compressedImage = await imageCompression(values.image, {
            maxSizeMB: 1,
            maxWidthOrHeight: 1024,
            useWebWorker: true,
          });
        } catch (error) {
          console.error("Image compression failed:", error);
          toast.error("Failed to process profile image.");
          return;
        }

        const uniqueImageName = `${crypto.randomUUID()}-${compressedImage.name}`;

        imagePath = `${user.id}/${uniqueImageName}`;

        const { error: uploadError } = await supabase.storage
          .from("profile_images")
          .upload(imagePath, compressedImage);

        if (uploadError) {
          console.error(uploadError);
          toast.error("Failed to upload profile image.");
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage
          .from("profile_images")
          .getPublicUrl(imagePath);

        imageUrl = publicUrl;
      }

      /*
       * Update profile
       */
      const { error: updateError } = await supabase
        .from("user_profile")
        .update({
          first_name: values.first_name,
          middle_name: values.middle_name || null,
          last_name: values.last_name,
          image: imageUrl,
        })
        .eq("user_id", user.id);

      if (updateError) {
        console.error(updateError);

        /*
         * Cleanup newly uploaded image
         * because database update failed
         */
        if (imagePath) {
          await supabase.storage
            .from("profile_images")
            .remove([imagePath]);
        }

        toast.error("Failed to update profile.");
        return;
      }

      /*
       * Delete old profile image
       * only after database update succeeds
       */
      if (values.image && image) {
        const oldImagePath = getProfileImagePath(image);

        console.log("Old image URL:", image);
        console.log("Old image path:", oldImagePath);

        if (oldImagePath) {
          const { error: deleteError } = await supabase.storage
            .from("profile_images")
            .remove([oldImagePath]);

          if (deleteError) {
            console.error(
              "Failed to delete old profile image:",
              deleteError,
            );
          }
        }
      }

      toast.success("Profile updated successfully.");

      router.refresh();
    } catch (error) {
      console.error(error);

      /*
       * Cleanup newly uploaded image
       * if an unexpected error occurs
       */
      if (imagePath) {
        await supabase.storage
          .from("profile_images")
          .remove([imagePath]);
      }

      toast.error("Something went wrong.");
    }
  };

  return (
    <form
      className="flex flex-col gap-5 p-3"
      onSubmit={handleSubmit(handleUpdateProfile)}
    >
      {/* Profile Image */}
      <Controller
        name="image"
        control={control}
        render={({ field: { onChange }, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="profile-form-image"
              className="block text-sm font-medium"
            >
              Profile Picture
            </label>

            <div className="flex items-center gap-4">
              {image && (
                <Image
                  src={image}
                  alt="Profile"
                  width={80}
                  height={80}
                  className="h-20 w-20 rounded-full object-cover"
                />
              )}

              <div>
                <label
                  htmlFor="profile-form-image"
                  className="flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
                >
                  <Upload className="h-4 w-4" />
                  Choose Image

                  <input
                    id="profile-form-image"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={formState.isSubmitting}
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (file) {
                        onChange(file);
                      }
                    }}
                  />
                </label>

                <p className="mt-2 text-sm text-muted-foreground">
                  {selectedImage
                    ? `Selected: ${selectedImage.name}`
                    : "No image selected"}
                </p>
              </div>
            </div>

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* First Name */}
      <Controller
        name="first_name"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="profile-form-first-name"
              className="block text-sm font-medium"
            >
              First Name <span className="text-red-500">*</span>
            </label>

            <input
              id="profile-form-first-name"
              type="text"
              {...field}
              disabled={formState.isSubmitting}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* Middle Name */}
      <Controller
        name="middle_name"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="profile-form-middle-name"
              className="block text-sm font-medium"
            >
              Middle Name
            </label>

            <input
              id="profile-form-middle-name"
              type="text"
              {...field}
              disabled={formState.isSubmitting}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* Last Name */}
      <Controller
        name="last_name"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="profile-form-last-name"
              className="block text-sm font-medium"
            >
              Last Name <span className="text-red-500">*</span>
            </label>

            <input
              id="profile-form-last-name"
              type="text"
              {...field}
              disabled={formState.isSubmitting}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      {/* Submit */}
      <Button
        type="submit"
        disabled={!formState.isValid || formState.isSubmitting}
      >
        {formState.isSubmitting ? (
          <>
            <LoaderCircle className="animate-spin" />
            Submitting
          </>
        ) : (
          "Update Profile"
        )}
      </Button>
    </form>
  );
}