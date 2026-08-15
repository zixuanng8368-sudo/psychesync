"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";

export default function SearchService() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);

    if (term) {
      params.set("search", term);
    } else {
      params.delete("search");
    }

    replace(`${pathname}?${params.toString()}`);
  }, 300);

  return (
    <div className="w-full max-w-sm">
      <input
        type="text"
        className="
          rounded-md
            border
            border-input
            bg-background
            px-3
            py-2
            text-sm
            outline-none
            focus:ring-2
            focus:ring-primary
          "
        placeholder="Search services..."
        onChange={(event) => handleSearch(event.target.value)}
        defaultValue={searchParams.get("search")?.toString()}
      />
    </div>
  );
}