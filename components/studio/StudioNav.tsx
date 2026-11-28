"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/studio", label: "Overview" },
  { href: "/studio/cognition", label: "Cognition" },
  { href: "/studio/identity", label: "Identity" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/studio") return pathname === "/studio";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudioNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Studio" className="mb-8 flex flex-wrap items-center justify-between gap-3">
      <Link href="/studio" className="group flex items-baseline gap-3">
        <span className="text-sm font-semibold tracking-[0.22em] text-foreground">CRAZYMAGE</span>
        <span className="text-[10px] uppercase tracking-[0.22em] text-muted transition-colors group-hover:text-accent-2">
          Studio
        </span>
      </Link>
      <ul className="flex items-center gap-1 text-xs">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "rounded px-3 py-1.5 uppercase tracking-wider transition-colors",
                  active
                    ? "bg-surface-2 text-foreground"
                    : "text-muted hover:bg-surface hover:text-foreground",
                ].join(" ")}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
