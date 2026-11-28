import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description:
    "How AgentVerse Technologies, an AI and software company in Hyderabad, India, collects, uses, stores and protects your personal information.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <section className="section pt-32">
      <div className="container-x max-w-3xl prose-av">
        <h1 className="text-4xl font-bold text-ink">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted">
          Last updated:{" "}
          {new Date().toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>

        <h2>1. Who we are</h2>
        <p>
          AgentVerse Technologies (the &ldquo;Company&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;)
          operates the website {siteConfig.url}. This policy explains what information we collect
          when you use our website and how we use it.
        </p>

        <h2>2. Information we collect</h2>
        <ul>
          <li>
            <strong>Contact form:</strong> name, email, phone, company, service of interest,
            message, budget, and timeline.
          </li>
          <li>
            <strong>Newsletter:</strong> your email address.
          </li>
          <li>
            <strong>Career applications:</strong> your name, contact details, portfolio URL, cover
            letter, and resume.
          </li>
          <li>
            <strong>Technical data:</strong> IP address and browser user-agent are stored with
            contact submissions for security and abuse prevention.
          </li>
          <li>
            <strong>Analytics:</strong> if analytics is enabled, anonymous usage data may be
            collected by third-party tools.
          </li>
        </ul>

        <h2>3. How we use your information</h2>
        <ul>
          <li>To respond to your enquiries and proposals.</li>
          <li>To send you insights you have subscribed to (you can unsubscribe anytime).</li>
          <li>To evaluate career applications.</li>
          <li>To prevent abuse and improve the website.</li>
        </ul>
        <p>We do not sell your personal information.</p>

        <h2>4. Career applications and resumes</h2>
        <p>
          Resumes are stored securely, are not publicly accessible, and are only shared with members
          of our hiring team. We retain applications for up to 12 months unless you ask us to delete
          them earlier.
        </p>

        <h2>5. Cookies and tracking</h2>
        <p>
          We use only strictly necessary cookies for our admin CMS session. If you enable analytics,
          third-party tools (such as Google Analytics or Plausible) may set their own cookies. You
          can control cookies in your browser settings.
        </p>

        <h2>6. Data security</h2>
        <p>
          We use secure engineering practices, including encryption in transit, hashed passwords,
          restricted access, and audit logging. No method of transmission over the Internet is 100%
          secure, so we cannot guarantee absolute security.
        </p>

        <h2>7. Your rights</h2>
        <p>
          You may request access to, correction of, or deletion of your personal data at any time by
          emailing <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
        </p>

        <h2>8. Changes to this policy</h2>
        <p>
          We may update this policy from time to time. The latest version will always be available
          on this page with the last-updated date.
        </p>

        <h2>9. Contact</h2>
        <p>
          For privacy questions, email <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
          .
        </p>
      </div>
    </section>
  );
}
