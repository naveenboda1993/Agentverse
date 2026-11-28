import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { getAppConfig } from "@/lib/api/apps";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Download the AgentVerse App",
  description:
    "Get the AgentVerse app for Android, iPhone, iPad, Windows, macOS and Linux. Read our AI insights, explore services and continue your courses.",
  path: "/download",
});

type DesktopFile = { label: string; detail: string; file: string };

/**
 * File names follow artifactName in apps/desktop/package.json. Windows is one
 * installer for x64 and ARM (nsis.artifactName). electron-builder writes Linux
 * x64 as x86_64 (AppImage, rpm) and amd64 (deb).
 */
function desktopFiles(version: string): { os: string; files: DesktopFile[] }[] {
  const name = (os: string, arch: string, ext: string) => `AgentVerse-${version}-${os}-${arch}.${ext}`;
  return [
    {
      os: "Windows",
      files: [
        {
          label: "Windows installer",
          detail: "Windows 10 and 11 · Intel, AMD and ARM",
          file: `AgentVerse-${version}-win-setup.exe`,
        },
      ],
    },
    {
      os: "macOS",
      files: [
        { label: "Apple silicon", detail: "M1 and newer · .dmg", file: name("mac", "arm64", "dmg") },
        { label: "Intel Mac", detail: ".dmg", file: name("mac", "x64", "dmg") },
      ],
    },
    {
      os: "Linux",
      files: [
        { label: "AppImage", detail: "Any distribution · x64", file: name("linux", "x86_64", "AppImage") },
        { label: "Debian / Ubuntu", detail: ".deb · x64", file: name("linux", "amd64", "deb") },
        { label: "Fedora / RHEL", detail: ".rpm · x64", file: name("linux", "x86_64", "rpm") },
      ],
    },
  ];
}

export default async function DownloadPage() {
  const config = await getAppConfig();
  const base = config.desktop.updateUrl.replace(/\/$/, "");
  const desktop = desktopFiles(config.desktop.latestVersion);

  const appSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "AgentVerse",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Android, iOS, iPadOS, Windows, macOS, Linux",
    url: `${siteConfig.url}/download`,
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  };

  return (
    <>
      <JsonLd data={appSchema} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Download the app", href: "/download" },
        ])}
      />
      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Apps
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            Download the AgentVerse app
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Read our latest AI insights, explore services and get notified about new articles on
            your phone. The desktop app gives you the full AgentVerse site, including your courses
            and the admin panel, in its own window.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-xl font-bold text-ink">Mobile and tablet</h2>
            <p className="mt-2 text-sm text-muted">
              Company updates, services, blog and a quick contact form. No account needed.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {config.android.available ? (
                <a href={config.android.updateUrl} className="btn-primary" rel="noopener">
                  Get it on Google Play
                </a>
              ) : (
                <span className="btn-outline cursor-default opacity-70">Android: coming soon</span>
              )}
              {config.ios.available ? (
                <a href={config.ios.updateUrl} className="btn-outline" rel="noopener">
                  Download on the App Store
                </a>
              ) : (
                <span className="btn-outline cursor-default opacity-70">iPhone &amp; iPad: coming soon</span>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-xl font-bold text-ink">Desktop</h2>
            <p className="mt-2 text-sm text-muted">
              Everything on the website, with your login, notifications and automatic updates.
              {config.desktop.available ? ` Version ${config.desktop.latestVersion}.` : ""}
            </p>
            {!config.desktop.available ? (
              <p className="mt-5 rounded-xl border border-line px-4 py-3 text-sm text-muted">
                Coming soon for Windows, macOS and Linux.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {desktop.map((group) => (
                  <div key={group.os}>
                    <h3 className="mb-2 text-sm font-semibold text-ink">{group.os}</h3>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {group.files.map((f) => (
                        <li key={f.file}>
                          <a
                            href={`${base}/${f.file}`}
                            className="block rounded-xl border border-line px-4 py-3 hover:border-deep"
                            download
                          >
                            <span className="block text-sm font-semibold text-deep">{f.label}</span>
                            <span className="block text-xs text-muted">{f.detail}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-5 text-xs text-muted">
              File uploads (images, resumes, assignments) are done in your web browser. The desktop
              app opens the page in your browser when you need to upload.
            </p>
          </div>
        </div>
        <div className="container-x mt-8 text-sm text-muted">
          Questions about the apps? <Link href="/contact" className="font-medium text-deep hover:underline">Contact us</Link>.
        </div>
      </section>
    </>
  );
}
