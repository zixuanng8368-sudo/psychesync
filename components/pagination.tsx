"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";

type PaginationProps = {
  count: number;
};

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
type PageSizeOptions = (typeof PAGE_SIZE_OPTIONS)[number];
const DEFAULT_PAGE_SIZE = 10;

function generatePagination(currentPage: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      "ellipsis",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

export default function Pagination({ count }: Readonly<PaginationProps>) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const rawPage = Number(searchParams.get("page"));
  const rawPageSize = Number(searchParams.get("pageSize"));

  const pageSize = PAGE_SIZE_OPTIONS.includes(rawPageSize as PageSizeOptions)
    ? rawPageSize
    : DEFAULT_PAGE_SIZE;

  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const currentPage = Math.min(Math.max(1, rawPage || 1), totalPages);

  function updateQuery(newPage: number, newPageSize?: number) {
    const params = new URLSearchParams(searchParams.toString());

    params.set("page", newPage.toString());

    if (newPageSize) {
      params.set("pageSize", newPageSize.toString());
    }

    replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function handlePageChange(page: number) {
    if (page === currentPage || page < 1 || page > totalPages) return;
    updateQuery(page);
  }

  function handlePageSizeChange(size: number) {
    // Reset to page 1 whenever page size changes
    updateQuery(1, size);
  }

  if (count <= 0) {
    return null;
  }

  const pages = generatePagination(currentPage, totalPages);

  return (
    <div className="mt-8 flex flex-col items-center mx-auto gap-4 sm:flex-row">
      {/* Page Size & Summary */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Showing</span>
        <select
          value={pageSize}
          onChange={(e) => handlePageSizeChange(Number(e.target.value))}
          className="
            h-8
            rounded-md
            border
            border-input
            bg-background
            px-2
            text-sm
            font-medium
            text-foreground
            outline-none
            focus:ring-2
            focus:ring-primary
          "
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>
          of <strong className="text-foreground">{count}</strong> items
        </span>
      </div>

      {/* Numeric Page Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={currentPage <= 1}
          onClick={() => handlePageChange(currentPage - 1)}
          aria-label="Previous Page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {pages.map((page, index) => {
          if (page === "ellipsis") {
            return (
              <span
                key={`ellipsis-${index}`}
                className="flex h-8 w-8 items-center justify-center text-muted-foreground"
                aria-hidden="true"
              >
                <MoreHorizontal className="h-4 w-4" />
              </span>
            );
          }

          const pageNumber = page as number;
          const isCurrent = pageNumber === currentPage;

          return (
            <Button
              key={pageNumber}
              type="button"
              variant={isCurrent ? "default" : "outline"}
              size="icon"
              className="h-8 w-8 text-xs font-medium"
              onClick={() => handlePageChange(pageNumber)}
              aria-label={`Go to page ${pageNumber}`}
              aria-current={isCurrent ? "page" : undefined}
            >
              {pageNumber}
            </Button>
          );
        })}

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={currentPage >= totalPages}
          onClick={() => handlePageChange(currentPage + 1)}
          aria-label="Next Page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
