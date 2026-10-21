"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import { X } from "lucide-react";

type SearchBarProps = {
  placeholder?: string;
};

export default function SearchBar({
  placeholder = "Search...",
}: Readonly<SearchBarProps>) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const currentSearch = searchParams.get("search") ?? "";

  const [prevSearch, setPrevSearch] = useState(currentSearch);
  const [value, setValue] = useState(currentSearch);

  if (currentSearch !== prevSearch) {
    setPrevSearch(currentSearch);
    setValue(currentSearch);
  }

  const updateUrl = (term: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const cleaned = term.trim();

    if (cleaned) {
      params.set("search", cleaned);
    } else {
      params.delete("search");
    }

    if (params.has("page")) {
      params.set("page", "1");
    }

    const query = params.toString();
    replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const handleSearch = useDebouncedCallback((term: string) => {
    updateUrl(term);
  }, 400);

  function handleClear() {
    setValue("");
    handleSearch.cancel();
    updateUrl("");
  }

  return (
    <div className="relative w-full max-w-sm">
      <input
        type="text"
        value={value}
        className="
          w-full
          rounded-md
          border
          border-input
          bg-background
          px-3
          py-1
          pr-9
          text-sm
          outline-none
          focus:ring-2
          focus:ring-primary
        "
        placeholder={placeholder}
        onChange={(event) => {
          const nextValue = event.target.value;
          setValue(nextValue);
          handleSearch(nextValue);
        }}
      />

      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="
            absolute
            right-2
            top-1/2
            -translate-y-1/2
            rounded-sm
            p-1
            text-muted-foreground
            hover:text-foreground
          "
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}