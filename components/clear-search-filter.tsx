"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ClearSearchFilter() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const hasSearchOrFilter =
    searchParams.has("search") ||
    searchParams.has("resource_type") ||
    searchParams.has("status");

  function handleClear() {
    const params = new URLSearchParams(searchParams);

    params.delete("search");
    params.delete("resource_type");
    params.delete("status");
    params.delete("page");

    const queryString = params.toString();

    replace(queryString ? `${pathname}?${queryString}` : pathname);
  }

  if (!hasSearchOrFilter) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleClear}
      className="gap-2"
    >
      <X className="h-4 w-4" />
      Clear Filter
    </Button>
  );
}

