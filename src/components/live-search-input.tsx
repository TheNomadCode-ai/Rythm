"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type LiveSearchInputProps = {
  initialQuery: string;
};

export function LiveSearchInput({ initialQuery }: LiveSearchInputProps) {
  const [value, setValue] = useState(initialQuery);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setValue(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = value.trim();
      const currentQuery = searchParams.get("q")?.trim() ?? "";

      if (trimmed === currentQuery) {
        return;
      }

      if (trimmed) {
        params.set("q", trimmed);
      } else {
        params.delete("q");
      }

      router.replace(`${pathname}?${params.toString()}`);
    }, 250);

    return () => clearTimeout(timeout);
  }, [value, pathname, router, searchParams]);

  return (
    <div className="mt-5 flex gap-2">
      <input
        name="q"
        placeholder="Search by song, album, or artist"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="w-full border px-3 py-2 text-base outline-none"
      />
      <span className="inline-flex items-center border px-4 py-2 text-sm">Live</span>
    </div>
  );
}
