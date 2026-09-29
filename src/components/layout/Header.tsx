"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { mainNav, ctas } from "@/lib/site";
import { cn } from "@/lib/utils";
import { StudentNavLink } from "@/components/lms/StudentNavLink";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-line bg-white/90 shadow-sm backdrop-blur-md"
          : "bg-white/60 backdrop-blur-sm"
      )}
    >
      <div className="container-x flex h-16 items-center justify-between lg:h-[72px]">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {mainNav.map((item) => (
            <div
              key={item.href}
              className="relative"
              onMouseEnter={() => setOpenDropdown(item.href)}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(item.href) ? "text-deep" : "text-ink/80 hover:text-deep"
                )}
              >
                {item.label}
                {item.children && (
                  <svg
                    className="h-3.5 w-3.5 text-muted"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </Link>
              {item.children && openDropdown === item.href && (
                <div className="absolute left-0 top-full pt-2">
                  <div className="w-72 rounded-xl border border-line bg-white p-2 shadow-xl">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded-lg px-3.5 py-2.5 transition-colors hover:bg-mist"
                      >
                        <span className="block text-sm font-semibold text-ink">{child.label}</span>
                        {child.description && (
                          <span className="mt-0.5 block text-xs text-muted">
                            {child.description}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <StudentNavLink className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink/80 transition-colors hover:text-deep" />
          <Link href="/contact" className="btn-primary">
            {ctas.talkToExpert}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink lg:hidden"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          <span className="sr-only">Menu</span>
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {mobileOpen ? (
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-white lg:hidden">
          <nav className="container-x max-h-[calc(100vh-4rem)] overflow-y-auto py-4">
            {mainNav.map((item) => (
              <div key={item.href} className="border-b border-line/70 last:border-0">
                <Link
                  href={item.href}
                  onClick={() => {
                    setMobileOpen(false);
                    setOpenDropdown(null);
                  }}
                  className="block py-3.5 text-base font-semibold text-ink"
                >
                  {item.label}
                </Link>
                {item.children && (
                  <div className="pb-3 pl-3">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => {
                          setMobileOpen(false);
                          setOpenDropdown(null);
                        }}
                        className="block py-2 text-sm text-muted"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <StudentNavLink
              onNavigate={() => setMobileOpen(false)}
              className="btn-outline mt-5 w-full"
            />
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="btn-primary mt-3 w-full"
            >
              {ctas.talkToExpert}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
