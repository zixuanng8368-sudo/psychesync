import ClearSearchFilter from "@/components/clear-search-filter";
import Filter from "@/components/filter";
import Pagination from "@/components/pagination";
import ResourceList from "@/components/resources/resource-list";
import ResourceListSkeleton from "@/components/resources/resource-list-skeleton";
import SearchBar from "@/components/searchbar";
import { getPublishedResources } from "@/data-access/resource";
import { requireRole } from "@/lib/auth";
import { RESOURCE_TYPE } from "@/type/resource";
import { Suspense } from "react";

type ResourcesPageProps = {
  searchParams: Promise<{
    search?: string;
    resource_type?: string;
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
            Explore psychoeducational articles, self-help guides, and worksheets.
          </p>
        </div>
      </div>

      <Suspense fallback={null}>
        <div className="mb-6 flex gap-3 w-full justify-start items-center">
          <SearchBar placeholder="Search resources..." />
          <Filter
            name="resource_type"
            placeholder="Resource Type"
            options={RESOURCE_TYPE}
          />
          <ClearSearchFilter />
        </div>
      </Suspense>

      <Suspense fallback={<ResourceListSkeleton />}>
        <ResourceListContainer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type ResourceListContainerProps = {
  searchParams: ResourcesPageProps["searchParams"];
};

async function ResourceListContainer({
  searchParams,
}: Readonly<ResourceListContainerProps>) {
  await requireRole(["CLIENT"]);
  const params = await searchParams;

  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.max(1, Number(params.pageSize) || 10);
  const search = params.search ?? "";
  const resourceType = params.resource_type ?? "";
  const isFiltered = Boolean(search || resourceType);

  const {
    data: resources,
    count,
    error,
  } = await getPublishedResources({
    page,
    pageSize,
    search,
    resourceType,
  });

  if (error) {
    console.error("Failed to fetch resources:", error);

    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Failed to load resources. Refresh the page to try again.
        </p>
      </div>
    );
  }

  return (
    <>
      <ResourceList
        resources={resources ?? []}
        isPractitioner={false}
        isFiltered={isFiltered}
        basePath="/portal/resources"
      />

      <Pagination count={count ?? 0} />
    </>
  );
}
