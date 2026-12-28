"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PUBLIC_NAV_LINKS } from "./nav-items";

type NavLinksProps = {
  dashboardPath: string;
  isAuthenticated: boolean;
};

export default function NavLinks({
  dashboardPath,
  isAuthenticated,
}: NavLinksProps) {
  const pathname = usePathname();
  const linkClass = (href: string) =>
    `whitespace-nowrap rounded-lg px-1 py-2 text-sm font-medium transition-colors hover:text-primary ${
      pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))
        ? "text-primary"
        : ""
    }`;
  return (
    <div className="hidden min-w-0 items-center gap-[clamp(1rem,2.5vw,2rem)] lg:flex">
      {PUBLIC_NAV_LINKS.map((item) => (
        <Link key={item.href} href={item.href} className={linkClass(item.href)}>
          {item.label}
        </Link>
      ))}
      {isAuthenticated && (
        <Link href={dashboardPath} className={linkClass(dashboardPath)}>
          Dashboard
        </Link>
      )}
    </div>
  );
}
