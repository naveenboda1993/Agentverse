import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSeedState, getSetupStatus, type SetupStatus } from "@/lib/setup";
import { getSessionUser } from "@/lib/auth";
import { SetupPanel } from "@/components/setup/SetupPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Database Setup",
  robots: { index: false, follow: false },
};

/** Hide connection details from visitors who have not proven access yet. */
function redact(status: SetupStatus): SetupStatus {
  return {
    connected: status.connected,
    error: status.connected ? undefined : "details hidden — enter the setup secret and press Refresh",
    systemSeeded: status.systemSeeded,
    queryEnabled: status.queryEnabled,
    files: status.files,
  };
}

export default async function SetupPage() {
  const user = await getSessionUser();
  const isAdmin = !!user && user.role === "admin";

  if (!isAdmin) {
    const state = await getSeedState();
    if (state === "seeded") redirect("/admin/login");
  }

  const status = await getSetupStatus();
  const openBootstrap = process.env.NODE_ENV !== "production" && !process.env.SETUP_SECRET;
  const visible = isAdmin || openBootstrap ? status : redact(status);

  return <SetupPanel status={visible} isAdmin={isAdmin} />;
}
