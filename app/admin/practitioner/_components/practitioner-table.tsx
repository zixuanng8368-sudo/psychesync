import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";
import SearchPractitioner from "./search-practitioner";
import NewPractitionerButton from "./new-practitioner";
import DeletePractitionerDialog from "./delete-practitioner";
import EditPractitionerDialog from "./edit-practitioner";

const PAGE_SIZE = 10;

interface PractitionerTableProps {
  currentPage: number;
  search: string;
}

export default async function PractitionerTable({
  currentPage,
  search,
}: Readonly<PractitionerTableProps>) {
  await requireRole(["ADMIN"]);

  const supabase = await createClient();

  const trimmedSearch = search.trim();

  // Count matching practitioners so we can calculate pagination.
  let countQuery = supabase
    .from("users")
    .select("*", {
      count: "exact",
      head: true,
    })
    .eq("role", "PRACTITIONER");

  if (trimmedSearch) {
    countQuery = countQuery.or(
      `first_name.ilike.%${trimmedSearch}%,last_name.ilike.%${trimmedSearch}%`,
    );
  }

  const { count, error: countError } = await countQuery;

  if (countError) {
    throw new Error(`Failed to count practitioners: ${countError.message}`);
  }

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  // Prevent invalid URLs such as ?page=999 or ?page=0.
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);

  const from = (safePage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // Fetch practitioners together with their profile.
  let practitionersQuery = supabase
    .from("users")
    .select(
      `
      id,
      first_name,
      middle_name,
      last_name,
      practitioner_profile (
        practitioner_id,
        qualification,
        specialization,
        license_number,
        bio,
        created_at,
        updated_at
      )
    `,
    )
    .eq("role", "PRACTITIONER")
    .order("created_at", {
      ascending: false,
    })
    .range(from, to);

  if (trimmedSearch) {
    practitionersQuery = practitionersQuery.or(
      `first_name.ilike.%${trimmedSearch}%,last_name.ilike.%${trimmedSearch}%`,
    );
  }

  const { data: practitioners, error: practitionersError } =
    await practitionersQuery;

  if (practitionersError) {
    throw new Error(
      `Failed to fetch practitioners: ${practitionersError.message}`,
    );
  }

  const isEmpty = !practitioners || practitioners.length === 0;

  // No practitioners exist in the database.
  if (isEmpty && count === 0 && !trimmedSearch) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
          <SearchPractitioner />
          <NewPractitionerButton />
        </div>

        <div className="rounded-lg border h-[70vh] flex justify-center items-center">
          <div className="flex min-h-100 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold">
                No practitioners available
              </h2>

              <p className="max-w-md text-muted-foreground">
                Add your first practitioner so they can manage counselling cases
                and appointments.
              </p>
            </div>

            <NewPractitionerButton />
          </div>

          <div className="flex items-center justify-center border-t p-4">
            <span className="text-sm text-muted-foreground">Page 1 of 1</span>
          </div>
        </div>
      </div>
    );
  }

  // Search was performed but no practitioners matched.
  if (isEmpty && trimmedSearch) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
          <SearchPractitioner />
          <NewPractitionerButton />
        </div>

        <div className="rounded-lg border h-[70vh] flex justify-center items-center">
          <div className="flex min-h-100 flex-col items-center justify-center gap-3 px-6 text-center">
            <h2 className="text-2xl font-semibold">No practitioners found</h2>

            <p className="text-muted-foreground">
              No practitioners match{" "}
              <span className="font-medium text-primary">{trimmedSearch}</span>.
            </p>
          </div>

          <div className="flex items-center justify-center border-t p-4">
            <span className="text-sm text-muted-foreground">Page 1 of 1</span>
          </div>
        </div>
      </div>
    );
  }

  const previousPage = safePage - 1;
  const nextPage = safePage + 1;

  const previousParams = new URLSearchParams();
  previousParams.set("page", String(previousPage));

  if (trimmedSearch) {
    previousParams.set("search", trimmedSearch);
  }

  const nextParams = new URLSearchParams();
  nextParams.set("page", String(nextPage));

  if (trimmedSearch) {
    nextParams.set("search", trimmedSearch);
  }

  return (
    <div className="space-y-4">
      {/* Search and add practitioner controls */}
      <div className="flex justify-between">
        <SearchPractitioner />
        <NewPractitionerButton />
      </div>

      <div className="overflow-x-auto rounded-lg border h-[60vh]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Qualification</TableHead>
              <TableHead>Specialization</TableHead>
              <TableHead>License Number</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {practitioners.map((practitioner) => {
              // Extract profile safely regardless of whether Supabase returns an Object or Array
              const profile = Array.isArray(practitioner.practitioner_profile)
                ? practitioner.practitioner_profile[0]
                : practitioner.practitioner_profile;

              const fullName = [
                practitioner.first_name,
                practitioner.middle_name,
                practitioner.last_name,
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <TableRow key={practitioner.id}>
                  <TableCell className="font-medium">{fullName}</TableCell>

                  <TableCell>{profile?.qualification || "-"}</TableCell>

                  <TableCell>{profile?.specialization || "-"}</TableCell>

                  <TableCell>{profile?.license_number || "-"}</TableCell>

                  <TableCell>
                    {profile?.created_at
                      ? new Date(profile.created_at).toLocaleDateString()
                      : "-"}
                  </TableCell>

                  <TableCell>
                    <div className="flex justify-center gap-2">
                      <EditPractitionerDialog practitioner={practitioner} />
                      <DeletePractitionerDialog
                        practitionerId={practitioner.id}
                        practitionerName={fullName}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <Button asChild variant="outline" disabled={safePage <= 1}>
          <Link
            href={`?${previousParams.toString()}`}
            aria-disabled={safePage <= 1}
            tabIndex={safePage <= 1 ? -1 : undefined}
          >
            Previous
          </Link>
        </Button>

        <span className="text-sm text-muted-foreground">
          Page {safePage} of {totalPages}
        </span>

        <Button asChild variant="outline" disabled={safePage >= totalPages}>
          <Link
            href={`?${nextParams.toString()}`}
            aria-disabled={safePage >= totalPages}
            tabIndex={safePage >= totalPages ? -1 : undefined}
          >
            Next
          </Link>
        </Button>
      </div>
    </div>
  );
}