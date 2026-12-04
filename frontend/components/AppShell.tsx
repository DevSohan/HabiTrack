"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Feature Discovery" },
  { href: "/service-area", label: "Service Area" },
  { href: "/score", label: "Score" },
  { href: "/suggestions", label: "Suggestions" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="sticky top-0 z-[1000] border-b border-black/10 bg-[rgba(252,250,246,0.88)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 md:px-6 lg:flex-row lg:items-center lg:justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold tracking-[0.18em] text-white">
              HT
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-950">HabiTrack</div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Spatial Service Explorer
              </div>
            </div>
          </Link>

          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-2 rounded-[1.75rem] border border-black/5 bg-white/70 p-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-[1.2rem] px-4 py-2.5 text-sm font-medium transition-all md:px-5 ${
                    active
                      ? "bg-slate-950 !text-white shadow-[0_8px_18px_rgba(15,23,42,0.18)]"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div>{children}</div>
    </div>
  );
}
