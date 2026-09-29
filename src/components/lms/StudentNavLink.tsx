"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** "Sign in" for visitors, "My Learning" for signed-in learners. */
export function StudentNavLink({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/students/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { student: null }))
      .then((d: { student: unknown }) => {
        if (!cancelled) setSignedIn(!!d.student);
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (signedIn === null) return <span className={className} aria-hidden="true" style={{ visibility: "hidden" }}>My Learning</span>;
  const next = pathname && pathname !== "/login" && pathname !== "/register" ? pathname : "/dashboard";
  return signedIn ? (
    <Link href="/dashboard" className={className} onClick={onNavigate}>
      My Learning
    </Link>
  ) : (
    <Link href={`/login?next=${encodeURIComponent(next)}`} className={className} onClick={onNavigate}>
      Sign in
    </Link>
  );
}
