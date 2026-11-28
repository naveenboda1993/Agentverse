import { siteConfig } from "./site";

type Breadcrumb = { name: string; href: string };

export function organizationSchema({ telephone }: { telephone?: string } = {}) {
  const { city, region, postalCode, country } = siteConfig.location;
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    alternateName: siteConfig.shortName,
    url: siteConfig.url,
    email: siteConfig.email,
    ...(telephone ? { telephone } : {}),
    logo: `${siteConfig.url}/logos/agentverse-logo.png`,
    image: `${siteConfig.url}/og-default.png`,
    description: siteConfig.homeDescription,
    address: {
      "@type": "PostalAddress",
      addressLocality: city,
      addressRegion: region,
      postalCode,
      addressCountry: country,
    },
    areaServed: [
      { "@type": "City", name: "Hyderabad" },
      { "@type": "Country", name: "India" },
      "Worldwide",
    ],
    knowsAbout: [
      "AI agent development",
      "AI chatbot development",
      "WhatsApp chatbots",
      "Business process automation",
      "n8n automation",
      "Web development",
      "Mobile app development",
      "Custom software development",
    ],
    sameAs: [siteConfig.social.linkedin, siteConfig.social.twitter, siteConfig.social.facebook],
    contactPoint: {
      "@type": "ContactPoint",
      email: siteConfig.email,
      ...(telephone ? { telephone } : {}),
      contactType: "customer support",
      areaServed: "IN",
      availableLanguage: "English",
    },
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    publisher: { "@id": `${siteConfig.url}/#organization` },
  };
}

export function webPageSchema(title: string, description: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: `${siteConfig.url}${path}`,
    isPartOf: { "@type": "WebSite", name: siteConfig.name, url: siteConfig.url },
  };
}

export function breadcrumbSchema(items: Breadcrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.url}${item.href}`,
    })),
  };
}

export function serviceSchema(name: string, description: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    url: `${siteConfig.url}${path}`,
    provider: {
      "@type": "ProfessionalService",
      "@id": `${siteConfig.url}/#organization`,
      name: siteConfig.name,
      url: siteConfig.url,
    },
    serviceType: name,
    areaServed: [
      { "@type": "City", name: "Hyderabad" },
      { "@type": "Country", name: "India" },
      "Worldwide",
    ],
  };
}

export function blogPostingSchema({
  title,
  description,
  path,
  publishedTime,
  modifiedTime,
  author = siteConfig.name,
  authorBio,
  authorUrl,
  image,
}: {
  title: string;
  description: string;
  path: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  authorBio?: string;
  authorUrl?: string;
  image?: string;
}) {
  const isOrg = !author || author === siteConfig.name || author === "AgentVerse Team";
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    url: `${siteConfig.url}${path}`,
    ...(image ? { image } : {}),
    datePublished: publishedTime,
    ...(modifiedTime ? { dateModified: modifiedTime } : {}),
    author: isOrg
      ? { "@type": "Organization", name: siteConfig.name, url: siteConfig.url }
      : {
          "@type": "Person",
          name: author,
          ...(authorBio ? { description: authorBio } : {}),
          ...(authorUrl ? { url: authorUrl } : {}),
          worksFor: { "@type": "Organization", name: siteConfig.name },
        },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      logo: { "@type": "ImageObject", url: `${siteConfig.url}/logos/agentverse-logo.png` },
    },
  };
}

export function faqPageSchema(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function jobPostingSchema({
  title,
  description,
  department,
  location,
  employmentType,
  publishedAt,
  expiresAt,
}: {
  title: string;
  description: string;
  department?: string;
  location?: string;
  employmentType?: string;
  publishedAt?: string;
  expiresAt?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description,
    ...(department ? { occupationalCategory: department } : {}),
    datePosted: publishedAt,
    ...(expiresAt ? { validThrough: expiresAt } : {}),
    employmentType: employmentType || "FULL_TIME",
    hiringOrganization: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: location || "Remote" },
    },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
  );
}
