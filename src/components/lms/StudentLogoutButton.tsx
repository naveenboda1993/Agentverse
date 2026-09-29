"use client";

import { useRouter } from "next/navigation";

export function StudentLogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  async function logout() {
    await fetch("/api/students/logout", { method: "POST" });
    router.push("/courses");
    router.refresh();
  }
  return (
    <button type="button" onClick={logout} className={className || "btn-outline"}>
      Sign out
    </button>
  );
}
