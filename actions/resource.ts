/**
 * Resource actions and mutations.
 * Active implementations are managed via @/data-mutate/resource to support client-side file handling.
 */
export {
  createResource,
  updateResource,
  deleteResource,
  type CreateResourceState,
  type UpdateResourceState,
  type DeleteResourceState,
} from "@/data-mutate/resource";
