import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatWidgetWrapper } from "@/components/chat/ChatWidgetWrapper";
import { siteConfig } from "@/lib/site";
import { getSiteSettings } from "@/lib/content";
import { whatsappNumber } from "@/lib/whatsapp";
import { JsonLd, organizationSchema, websiteSchema } from "@/lib/schema";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.homeTitle,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.homeDescription,
  keywords: siteConfig.keywords,
  icons: {
    icon: "/favicon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.homeTitle,
    description: siteConfig.homeDescription,
    url: siteConfig.url,
    images: [{ url: "/og-default.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.homeTitle,
    description: siteConfig.homeDescription,
    images: ["/og-default.png"],
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let settings: Record<string, string> = {};
  try {
    settings = await getSiteSettings();
  } catch {
    // Static prerenders must not fail if the DB is temporarily unavailable.
  }
const gaId = (settings.ga_measurement_id || process.env.NEXT_PUBLIC_GA_ID || "").replace(/[^a-zA-Z0-9-_]/g, "");
const clarityId = (settings.clarity_id || process.env.NEXT_PUBLIC_CLARITY_ID || "").replace(/[^a-zA-Z0-9-_]/g, "");
const plausibleDomain = (settings.plausible_domain || process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || "").replace(/[^a-zA-Z0-9._-]/g, "");

  return (
    <>
      <JsonLd data={organizationSchema({ telephone: settings.contact_phone || undefined })} />
      <JsonLd data={websiteSchema()} />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <ChatWidgetWrapper whatsapp={whatsappNumber(settings) || undefined} />

      {gaId && (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`,
            }}
          />
        </>
      )}
      {clarityId && (
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${clarityId}");`,
          }}
        />
      )}
      {plausibleDomain && (
        <script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.js" />
      )}
    </>
  );
}
