import Filter from "@/components/filter";
import SearchBar from "@/components/searchbar";
import Pagination from "@/components/pagination";
import ResourceList from "@/components/resources/resource-list";
import ResourceListSkeleton from "@/components/resources/resource-list-skeleton";
import { getPractitionerResources } from "@/data-access/resource";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { RESOURCE_STATUS, RESOURCE_TYPE } from "@/type/resource";
import ClearSearchFilter from "@/components/clear-search-filter";

type ResourcesPageProps = {
  searchParams: Promise<{
    search?: string;
    resource_type?: string;
    status?: string;
    page?: string;
    pageSize?: string;
  }>;
};

export default async function ResourcesPage({
  searchParams,
}: Readonly<ResourcesPageProps>) {
  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resource Library</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage, create, and publish psychoeducational articles and worksheets.
          </p>
        </div>
        <Link
          href="/dashboard/resources/new"
          className={`${buttonVariants({ variant: "default" })} gap-1.5`}
        >
          <Plus className="h-4 w-4" />
          Create New Resource
        </Link>
      </div>

      <Suspense fallback={null}>
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
          <SearchBar placeholder="Search resources..." />

          <div className="flex gap-3">
            <Filter
              name="resource_type"
              placeholder="Resource Type"
              options={RESOURCE_TYPE}
            />

            <Filter
              name="status"
              placeholder="Status"
              options={RESOURCE_STATUS}
            />
            <ClearSearchFilter />
          </div>
        </div>
      </Suspense>

      <Suspense fallback={<ResourceListSkeleton />}>
        <ResourceContainer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type ResourceContainerProps = {
  searchParams: ResourcesPageProps["searchParams"];
};

async function ResourceContainer({
  searchParams,
}: Readonly<ResourceContainerProps>) {
  const params = await searchParams;

  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.max(1, Number(params.pageSize) || 10);

  const search = params.search ?? "";
  const resourceType = params.resource_type ?? "";
  const status = params.status ?? "";

  const isFiltered = Boolean(search || resourceType || status);

  const {
    data: resources,
    count,
    error,
  } = await getPractitionerResources({
    page,
    pageSize,
    search,
    resourceType,
    status,
  });

  if (error) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Failed to load resources.
        </p>
      </div>
    );
  }

  return (
    <>
      <ResourceList
        resources={resources ?? []}
        isPractitioner={true}
        isFiltered={isFiltered}
        basePath="/dashboard/resources"
      />

      <Pagination count={count ?? 0} />
    </>
  );
}
