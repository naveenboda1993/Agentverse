"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/auth";

const NAV = [
  {
    section: "Manage",
    items: [
      { href: "/admin", label: "Dashboard", icon: "▦" },
      { href: "/admin/blog", label: "Blog Posts", icon: "✎" },
      { href: "/admin/pages", label: "Pages", icon: "▤" },
      { href: "/admin/services", label: "Services", icon: "◈" },
      { href: "/admin/industries", label: "Industries", icon: "⌁" },
      { href: "/admin/case-studies", label: "Case Studies", icon: "▣" },
      { href: "/admin/learn", label: "Learning Hub", icon: "✐" },
      { href: "/admin/content-calendar", label: "Content Calendar", icon: "▦" },
      { href: "/admin/redirects", label: "Redirects", icon: "⇄" },
      { href: "/admin/faqs", label: "FAQs", icon: "?" },
      { href: "/admin/careers", label: "Job Listings", icon: "◎" },
      { href: "/admin/media", label: "Media Library", icon: "▣" },
      { href: "/admin/settings", label: "Settings", icon: "⚙" },
      { href: "/setup", label: "Database Setup", icon: "⇅" },
    ],
  },
  {
    section: "Academy (LMS)",
    items: [
      { href: "/admin/courses", label: "Courses", icon: "▶" },
      { href: "/admin/lms/submissions", label: "Submissions", icon: "✓" },
      { href: "/admin/lms/students", label: "Students", icon: "☻" },
    ],
  },
  {
    section: "Leads & Users",
    items: [
      { href: "/admin/leads", label: "Contact Leads", icon: "✉" },
      { href: "/admin/apps", label: "Mobile & Desktop Apps", icon: "▯" },
      { href: "/admin/applications", label: "Applications", icon: "◷" },
      { href: "/admin/video-jobs", label: "Video Jobs", icon: "▶" },
      { href: "/admin/users", label: "Users", icon: "☺" },
      { href: "/admin/audit", label: "Audit Log", icon: "≡" },
    ],
  },
];

export function AdminShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const nav = (
    <nav className="flex flex-1 flex-col gap-6 px-3">
      {NAV.map((group) => (
        <div key={group.section}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-azure/70">
            {group.section}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? "bg-deep text-white"
                      : "text-muted hover:bg-mist hover:text-ink"
                  }`}
                >
                  <span className="w-4 text-center">{item.icon}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-mist">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-dark lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-deep text-sm font-bold text-white">
            A
          </div>
          <div>
            <p className="text-sm font-semibold text-white">AgentVerse</p>
            <p className="text-[11px] text-azure">Admin Console</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-5">{nav}</div>
        <div className="border-t border-white/10 p-4">
          <p className="truncate text-xs font-medium text-white">{user.name}</p>
          <p className="truncate text-[11px] text-azure">{user.role}</p>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-dark">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <p className="text-sm font-semibold text-white">AgentVerse Admin</p>
              <button onClick={() => setOpen(false)} className="text-azure" aria-label="Close menu">
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-5">{nav}</div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-5">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink lg:hidden"
          >
            ☰ Menu
          </button>
          <Link href="/" target="_blank" className="text-sm font-medium text-deep hover:underline">
            View website ↗
          </Link>
          <button
            onClick={logout}
            className="rounded-lg border border-line px-3.5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            Sign out
          </button>
        </header>
        <main className="flex-1 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
