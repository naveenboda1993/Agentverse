import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSetupStatus } from "@/lib/setup";
import { getSessionUser } from "@/lib/auth";
import { SetupPanel } from "@/components/setup/SetupPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Database Setup",
  robots: { index: false, follow: false },
};

export default async function SetupPage() {
  const status = await getSetupStatus();
  const user = await getSessionUser();
  const isAdmin = !!user && user.role === "admin";

  if (status.connected && status.systemSeeded && !isAdmin) {
    redirect("/admin/login");
  }

  return <SetupPanel status={status} isAdmin={isAdmin} />;
}
