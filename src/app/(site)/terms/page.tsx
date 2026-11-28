import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Service",
  description:
    "Terms of service for using the AgentVerse Technologies website and services, including content, enquiries, courses and limitations of liability.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <section className="section pt-32">
      <div className="container-x max-w-3xl prose-av">
        <h1 className="text-4xl font-bold text-ink">Terms of Service</h1>
        <p className="mt-2 text-sm text-muted">
          Last updated:{" "}
          {new Date().toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>

        <h2>1. Acceptance of terms</h2>
        <p>
          By accessing the website {siteConfig.url}, you agree to these Terms of Service and our
          Privacy Policy. If you do not agree, please do not use the website.
        </p>

        <h2>2. Use of the website</h2>
        <p>
          You may use the website for lawful purposes only. You agree not to attempt to gain
          unauthorised access to any part of the website, its servers, or the admin CMS.
        </p>

        <h2>3. Information accuracy</h2>
        <p>
          The content on this website is provided for general information. We work to keep it
          accurate but do not guarantee that all information is complete, current, or error-free.
          Blog posts and learning content are educational and not professional advice.
        </p>

        <h2>4. Intellectual property</h2>
        <p>
          All content, design, logos, and code on this website are the property of AgentVerse
          Technologies unless otherwise stated. You may not copy, reproduce, or redistribute them
          without written permission.
        </p>

        <h2>5. No guarantee of results</h2>
        <p>
          Project outcomes depend on many factors. We do not guarantee specific results such as
          &ldquo;100% automation&rdquo; or a specific return on investment unless a written
          agreement states otherwise.
        </p>

        <h2>6. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, AgentVerse Technologies will not be liable for any
          indirect, incidental, or consequential damages arising from your use of the website.
        </p>

        <h2>7. Third-party links</h2>
        <p>
          The website may link to third-party websites. We are not responsible for the content or
          practices of those sites.
        </p>

        <h2>8. Changes to these terms</h2>
        <p>
          We may update these Terms of Service from time to time. Continued use of the website after
          changes are posted constitutes acceptance.
        </p>

        <h2>9. Contact</h2>
        <p>
          For questions about these terms, email{" "}
          <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
        </p>
      </div>
    </section>
  );
}
