"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";

export default function SearchPractitioner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSearch = searchParams.get("search") ?? "";

  const [search, setSearch] = useState(currentSearch);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (search.trim()) {
        params.set("search", search.trim());
      } else {
        params.delete("search");
      }

      // Searching should always start from page 1.
      params.set("page", "1");

      const nextUrl = params.toString()
        ? `${pathname}?${params.toString()}`
        : pathname;
      const currentUrl = `${window.location.pathname}${window.location.search}`;

      if (nextUrl !== currentUrl) {
        router.replace(nextUrl);
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [search, pathname, router, searchParams]);

  return (
    <div className="w-full max-w-sm">
      <Input
        type="search"
        placeholder="Search practitioner..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
    </div>
  );
}

