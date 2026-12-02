import type { Metadata } from "next";
import { getSessionUser, CMS_ROLES } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { videoAppUrl } from "@/lib/video/session";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  // Only CMS roles are bounced into /admin; a "viewer" would otherwise loop
  // between /admin and /admin/login.
  if (user && (CMS_ROLES as readonly string[]).includes(user.role)) redirect("/admin");
  // Video creators sign in here too, then work on the video studio subdomain.
  if (user && user.role === "video" && !user.mustChangePassword) redirect(videoAppUrl());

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
