// "use server";

// import { createClient } from "@/lib/supabase/server";
// import { requireRole } from "@/lib/auth";
// import {
//   resourceSchema,
//   type ResourceFormValues,
// } from "@/type/resource";
// import {
//   deleteFile,
//   uploadFile,
// } from "@/lib/storage/resource-storage";

// export type CreateResourceState = {
//   success: boolean;
//   error: string | null;
// };

// export type UpdateResourceState = {
//   success: boolean;
//   error: string | null;
// };

// const RESOURCE_BUCKET = "resource-files";

// function getStoragePath(url: string | null) {
//   if (!url) {
//     return null;
//   }

//   try {
//     const parsed = new URL(url);
//     const marker =
//       `/storage/v1/object/public/${RESOURCE_BUCKET}/`;

//     const index = parsed.pathname.indexOf(marker);

//     if (index === -1) {
//       return null;
//     }

//     const rawPath = parsed.pathname.slice(
//       index + marker.length,
//     );

//     return decodeURIComponent(rawPath).replace(/^\/+/, "");
//   } catch {
//     return null;
//   }
// }

// export async function createResource(
//   values: ResourceFormValues,
// ): Promise<CreateResourceState> {
//   try {
//     const { userProfileId } = await requireRole(["PRACTITIONER"]);

//     const validation = resourceSchema.safeParse(values);

//     if (!validation.success) {
//       return {
//         success: false,
//         error: "Invalid resource data.",
//       };
//     }

//     const data = validation.data;

//     // Upload image
//     const imageResult = await uploadFile({
//       bucket: RESOURCE_BUCKET,
//       file: data.image,
//       folder: `images/${userProfileId}`,
//     });

//     if (
//       imageResult.error ||
//       !imageResult.path ||
//       !imageResult.url
//     ) {
//       console.error(imageResult.error);

//       return {
//         success: false,
//         error: "Failed to upload resource image.",
//       };
//     }

//     let filePath: string | null = null;
//     let fileUrl: string | null = null;

//     // Upload optional file
//     if (data.file) {
//       const fileResult = await uploadFile({
//         bucket: RESOURCE_BUCKET,
//         file: data.file,
//         folder: `files/${userProfileId}`,
//       });

//       if (
//         fileResult.error ||
//         !fileResult.path ||
//         !fileResult.url
//       ) {
//         console.error(fileResult.error);

//         await deleteFile({
//           bucket: RESOURCE_BUCKET,
//           path: imageResult.path,
//         });

//         return {
//           success: false,
//           error: "Failed to upload resource file.",
//         };
//       }

//       filePath = fileResult.path;
//       fileUrl = fileResult.url;
//     }

//     // Insert resource
//     const supabase = await createClient();

//     const { error: insertError } = await supabase
//       .from("resource")
//       .insert({
//         practitioner_id: userProfileId,
//         title: data.title,
//         description: data.description,
//         category: data.resourceCategory,
//         resource_type: data.resourceType,
//         status: data.status,
//         image_url: imageResult.url,
//         file_url: fileUrl,
//         content: data.content,
//       });

//     if (insertError) {
//       console.error(insertError);

//       await deleteFile({
//         bucket: RESOURCE_BUCKET,
//         path: imageResult.path,
//       });

//       if (filePath) {
//         await deleteFile({
//           bucket: RESOURCE_BUCKET,
//           path: filePath,
//         });
//       }

//       return {
//         success: false,
//         error: "Failed to create resource.",
//       };
//     }

//     return {
//       success: true,
//       error: null,
//     };
//   } catch (error) {
//     console.error(error);

//     return {
//       success: false,
//       error: "Something went wrong while creating the resource.",
//     };
//   }
// }

// export async function updateResource(
//   id: string,
//   values: ResourceFormValues,
// ): Promise<UpdateResourceState> {
//   let newImagePath: string | null = null;
//   let newFilePath: string | null = null;

//   try {
//     const { userProfileId } = await requireRole(["PRACTITIONER"]);

//     const validation = resourceSchema.safeParse(values);

//     if (!validation.success) {
//       return {
//         success: false,
//         error: "Invalid resource data.",
//       };
//     }

//     const data = validation.data;

//     const supabase = await createClient();

//     // Get the existing resource.
//     // The practitioner ID check also verifies ownership.
//     const { data: resource, error: resourceError } =
//       await supabase
//         .from("resource")
//         .select(`
//           id,
//           practitioner_id,
//           image_url,
//           file_url
//         `)
//         .eq("id", id)
//         .eq("practitioner_id", userProfileId)
//         .single();

//     if (resourceError || !resource) {
//       return {
//         success: false,
//         error:
//           "Resource not found or you are not allowed to edit it.",
//       };
//     }

//     let imageUrl = resource.image_url;
//     let fileUrl = resource.file_url;

//     // Upload new image
//     if (data.image) {
//       const imageResult = await uploadFile({
//         bucket: RESOURCE_BUCKET,
//         file: data.image,
//         folder: `images/${userProfileId}`,
//       });

//       if (
//         imageResult.error ||
//         !imageResult.path ||
//         !imageResult.url
//       ) {
//         console.error(imageResult.error);

//         return {
//           success: false,
//           error: "Failed to upload image.",
//         };
//       }

//       newImagePath = imageResult.path;
//       imageUrl = imageResult.url;
//     }

//     // Upload new file
//     if (data.file) {
//       const fileResult = await uploadFile({
//         bucket: RESOURCE_BUCKET,
//         file: data.file,
//         folder: `files/${userProfileId}`,
//       });

//       if (
//         fileResult.error ||
//         !fileResult.path ||
//         !fileResult.url
//       ) {
//         console.error(fileResult.error);

//         // Roll back newly uploaded image.
//         if (newImagePath) {
//           await deleteFile({
//             bucket: RESOURCE_BUCKET,
//             path: newImagePath,
//           });
//         }

//         return {
//           success: false,
//           error: "Failed to upload file.",
//         };
//       }

//       newFilePath = fileResult.path;
//       fileUrl = fileResult.url;
//     }

//     // Update database
//     const { error: updateError } = await supabase
//       .from("resource")
//       .update({
//         title: data.title,
//         description: data.description,
//         category: data.resourceCategory,
//         resource_type: data.resourceType,
//         status: data.status,
//         image_url: imageUrl,
//         file_url: fileUrl,
//         content: data.content,
//         updated_at: new Date().toISOString(),
//       })
//       .eq("id", id)
//       .eq("practitioner_id", userProfileId);

//     if (updateError) {
//       console.error(updateError);

//       // Roll back newly uploaded files.
//       if (newImagePath) {
//         await deleteFile({
//           bucket: RESOURCE_BUCKET,
//           path: newImagePath,
//         });
//       }

//       if (newFilePath) {
//         await deleteFile({
//           bucket: RESOURCE_BUCKET,
//           path: newFilePath,
//         });
//       }

//       return {
//         success: false,
//         error: "Failed to update resource.",
//       };
//     }

//     // Delete old image after successful update.
//     if (data.image) {
//       const oldImagePath = getStoragePath(
//         resource.image_url,
//       );

//       if (oldImagePath) {
//         const { error: deleteError } = await deleteFile({
//           bucket: RESOURCE_BUCKET,
//           path: oldImagePath,
//         });

//         if (deleteError) {
//           console.error(deleteError);
//         }
//       }
//     }

//     // Delete old file after successful update.
//     if (data.file && resource.file_url) {
//       const oldFilePath = getStoragePath(
//         resource.file_url,
//       );

//       if (oldFilePath) {
//         const { error: deleteError } = await deleteFile({
//           bucket: RESOURCE_BUCKET,
//           path: oldFilePath,
//         });

//         if (deleteError) {
//           console.error(deleteError);
//         }
//       }
//     }

//     return {
//       success: true,
//       error: null,
//     };
//   } catch (error) {
//     console.error(error);

//     // Roll back newly uploaded files if an unexpected
//     // error occurs.
//     if (newImagePath) {
//       await deleteFile({
//         bucket: RESOURCE_BUCKET,
//         path: newImagePath,
//       });
//     }

//     if (newFilePath) {
//       await deleteFile({
//         bucket: RESOURCE_BUCKET,
//         path: newFilePath,
//       });
//     }

//     return {
//       success: false,
//       error: "Something went wrong while updating the resource.",
//     };
//   }
// }

