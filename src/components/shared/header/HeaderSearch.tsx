"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

// Navbar product search: submits to the public browse page, which performs
// the actual backend query (search/filter/pagination server-side).
export default function HeaderSearch({
  className = "",
}: {
  className?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <search
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        router.push(
          q ? `/listings?search=${encodeURIComponent(q)}` : "/listings",
        );
      }}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search products…"
          aria-label="Search products"
          className="h-10 w-full min-w-0 rounded-lg border bg-background pl-9 pr-3 text-sm"
        />
      </div>
    </search>
  );
}
