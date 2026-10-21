"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Option = string | { label: string; value: string };

type FilterProps = {
  name: string;
  options: readonly Option[];
  placeholder?: string;
  resetPage?: boolean;
};

export default function Filter({
  name,
  options,
  placeholder = "Filter",
  resetPage = true,
}: Readonly<FilterProps>) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  function handleFilter(value: string) {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }

    if (resetPage && params.has("page")) {
      params.set("page", "1");
    }

    const queryString = params.toString();
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

    replace(targetUrl, { scroll: false });
  }

  return (
    <select
      value={searchParams.get(name) ?? ""}
      onChange={(event) => handleFilter(event.target.value)}
      className="
        h-7
        rounded-md
        border
        border-input
        bg-background
        px-3
        text-sm
        outline-none
        focus:ring-2
        focus:ring-primary
      "
    >
      <option value="">{placeholder}</option>

      {options.map((option) => {
        const value = typeof option === "string" ? option : option.value;
        const label = typeof option === "string" ? option : option.label;

        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </select>
  );
}
