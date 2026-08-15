"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface PaginationProps {
  totalPages: number;
}

export default function Pagination({
  totalPages,
}: Readonly<PaginationProps>) {
  const searchParams = useSearchParams();

  const currentPage = Number(searchParams.get("page")) || 1;

  function createPageURL(pageNumber: number) {
    const params = new URLSearchParams(searchParams.toString());

    params.set("page", String(pageNumber));

    return `?${params.toString()}`;
  }

  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      className="flex items-center justify-center"
      aria-label="Pagination"
    >
      <div className="inline-flex items-center">
        <PaginationArrow
          direction="left"
          href={createPageURL(currentPage - 1)}
          isDisabled={currentPage <= 1}
        />

        <span className="px-4 text-sm text-muted-foreground">
          Page {currentPage} of {totalPages}
        </span>

        <PaginationArrow
          direction="right"
          href={createPageURL(currentPage + 1)}
          isDisabled={currentPage >= totalPages}
        />
      </div>
    </nav>
  );
}

function PaginationArrow({
  href,
  direction,
  isDisabled,
}: {
  href: string;
  direction: "left" | "right";
  isDisabled: boolean;
}) {
  const className = clsx(
    "flex h-9 w-9 items-center justify-center rounded-md border",
    {
      "pointer-events-none text-muted-foreground opacity-50":
        isDisabled,

      "hover:bg-muted": !isDisabled,

      "mr-2": direction === "left",

      "ml-2": direction === "right",
    },
  );

  const icon =
    direction === "left" ? (
      <ChevronLeft className="h-4 w-4" />
    ) : (
      <ChevronRight className="h-4 w-4" />
    );

  return isDisabled ? (
    <span className={className}>{icon}</span>
  ) : (
    <Link
      href={href}
      className={className}
      aria-label={
        direction === "left"
          ? "Previous page"
          : "Next page"
      }
    >
      {icon}
    </Link>
  );
}