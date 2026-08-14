import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-deep text-xl font-bold text-white">
            A
          </div>
          <h1 className="text-2xl font-semibold text-ink">AgentVerse Admin</h1>
          <p className="mt-1 text-sm text-muted">Sign in to manage your content</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
