export const siteConfig = {
  name: "AgentVerse Technologies",
  shortName: "AgentVerse",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://agentverseai.in",
  email: "agentverse26@gmail.com",
  tagline:
    "Building intelligent AI solutions that help businesses automate work, improve productivity, and grow faster.",
  description:
    "AgentVerse Technologies builds AI Agents, AI Assistants, intelligent automation, and custom software solutions that help businesses turn complex workflows into intelligent systems.",
  keywords: [
    "AI Agents",
    "AI Assistants",
    "Generative AI",
    "Agentic AI",
    "Business Automation",
    "AI Workflow Automation",
    "Custom AI Solutions",
    "AI Integration",
    "Enterprise Software",
    "Web Applications",
    "Mobile Applications",
    "SaaS Products",
    "AI company in Hyderabad",
    "AI agent development company Hyderabad",
    "AI chatbot development India",
    "WhatsApp chatbot development",
    "Business process automation n8n",
    "Web development company Hyderabad",
    "Mobile app development company Hyderabad",
  ] as string[],
  address: "Hyderabad, Telangana, India",
  location: {
    city: "Hyderabad",
    region: "Telangana",
    postalCode: "500100",
    country: "IN",
    countryName: "India",
  },
  // Home page title (≤ 60 chars). Used as an absolute title, without the brand template.
  homeTitle: "AI Agent & Automation Company in Hyderabad | AgentVerse",
  homeDescription:
    "AgentVerse is an AI agent, chatbot and business automation company in Hyderabad, India. We also build web and mobile apps. Book a free consultation.",
  // Bump when the static marketing pages (home, about, contact, ...) change, so sitemap lastmod stays truthful.
  staticPagesUpdatedAt: "2026-11-28",
  social: {
    linkedin: "https://www.linkedin.com/company/agentverse-ai",
    twitter: "https://x.com/agentverseai",
    facebook: "https://www.facebook.com/agentverseai",
  },
} as const;

export type NavItem = {
  label: string;
  href: string;
  children?: { label: string; href: string; description?: string }[];
};

export const mainNav: NavItem[] = [
  {
    label: "Solutions",
    href: "/services",
    children: [
      {
        label: "AI Agents",
        href: "/services/ai-agents",
        description: "Autonomous and semi-autonomous AI systems",
      },
      {
        label: "AI Assistants",
        href: "/services/ai-assistants",
        description: "Employee and customer AI assistants",
      },
      {
        label: "Generative AI",
        href: "/services/generative-ai",
        description: "LLM-powered applications",
      },
      {
        label: "Business Automation",
        href: "/services/business-automation",
        description: "Intelligent workflow automation",
      },
      {
        label: "AI Integration",
        href: "/services/ai-integration",
        description: "Connect AI with existing software",
      },
      {
        label: "Software Development",
        href: "/services/software-development",
        description: "Enterprise web, mobile, and SaaS",
      },
    ],
  },
  {
    label: "Industries",
    href: "/industries",
    children: [
      { label: "Healthcare", href: "/industries/healthcare" },
      { label: "Finance", href: "/industries/finance" },
      { label: "Retail", href: "/industries/retail" },
      { label: "Education", href: "/industries/education" },
      { label: "Manufacturing", href: "/industries/manufacturing" },
      { label: "Startups", href: "/industries/startups" },
    ],
  },
  { label: "Resources", href: "/learn" },
  { label: "Blog", href: "/blog" },
  { label: "Courses", href: "/courses" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const serviceSlugs = [
  "ai-agents",
  "ai-assistants",
  "generative-ai",
  "business-automation",
  "software-development",
  "web-development",
  "mobile-development",
  "ai-integration",
] as const;

export const industrySlugs = [
  "healthcare",
  "finance",
  "retail",
  "education",
  "manufacturing",
  "startups",
] as const;

export const ctas = {
  talkToExpert: "Talk to an AI Expert",
  explore: "Explore AI Solutions",
  exploreAgents: "Explore AI Agents",
  automate: "Automate Your Workflow",
  build: "Build Your AI Solution",
  discuss: "Discuss Your Project",
} as const;

/**
 * Buyer-keyword SEO copy per service slug. Overrides the DB title/H1 so service pages target
 * real searches ("AI agent development company") instead of one-word labels.
 * A seo_title / meta_description set in the CMS (seo_metadata table) still wins.
 */
export const serviceSeo: Record<string, { title: string; h1: string; description: string }> = {
  "ai-agents": {
    title: "AI Agent Development Company in Hyderabad",
    h1: "AI Agent Development Services",
    description:
      "AI agent development company in Hyderabad. We build AI agents that handle leads, support and operations for businesses in India. Book a free consultation.",
  },
  "ai-assistants": {
    title: "AI Chatbot & WhatsApp Bot Development in India",
    h1: "AI Chatbot & Assistant Development",
    description:
      "Custom AI chatbots and WhatsApp bots for support, sales and lead capture, built in Hyderabad for businesses across India. Book a free consultation today.",
  },
  "generative-ai": {
    title: "Generative AI Development Company in Hyderabad",
    h1: "Generative AI & LLM App Development",
    description:
      "Generative AI and LLM app development in Hyderabad: RAG search, document AI and content tools built for production use. Book a free consultation today.",
  },
  "business-automation": {
    title: "Business Process Automation Services | n8n & AI",
    h1: "Business Process Automation with AI",
    description:
      "Business process automation with n8n and AI. We automate lead follow-up, CRM, email and documents for Indian SMEs from Hyderabad. Book a free consultation.",
  },
  "ai-integration": {
    title: "AI Integration Services in Hyderabad, India",
    h1: "AI Integration Services",
    description:
      "Add AI to your CRM, ERP, website and internal tools safely. AI integration services from AgentVerse in Hyderabad, India. Book a free consultation today.",
  },
  "software-development": {
    title: "Custom Software & SaaS Development in Hyderabad",
    h1: "Custom Software Development",
    description:
      "Custom software and SaaS development company in Hyderabad. We design, build and maintain web platforms with AI built in. Book a free consultation today.",
  },
  "web-development": {
    title: "Web Development Company in Hyderabad",
    h1: "Website & Web App Development",
    description:
      "Web development company in Hyderabad building fast, SEO-ready websites, e-commerce stores and web apps for businesses in India. Book a free consultation.",
  },
  "mobile-development": {
    title: "Mobile App Development Company in Hyderabad",
    h1: "iOS & Android App Development",
    description:
      "Mobile app development company in Hyderabad. We build iOS and Android apps with AI features for startups and SMEs across India. Book a free consultation.",
  },
};

/** Removes a trailing " | AgentVerse…" so the title template doesn't repeat the brand. */
export function stripBrand(title: string): string {
  return title.replace(/\s*[|\-–—]\s*AgentVerse(\s+Technologies)?\s*$/i, "").trim();
}

/**
 * Public author profiles, keyed by the CMS user name (lower-case). Adds a real display
 * name and bio for blog posts and BlogPosting schema without touching the users table.
 */
export const authorProfiles: Record<string, { name: string; bio: string; url?: string }> = {
  "agentverse admin": {
    name: "Naveen Kumar Boda",
    bio: "Founder of AgentVerse Technologies, with 11+ years in enterprise software. Builds AI agents, business automation and web platforms for companies across India.",
  },
};

export function resolveAuthor(raw?: string | null): { name: string; bio: string; url?: string } {
  const key = (raw || "").trim().toLowerCase();
  return authorProfiles[key] ?? { name: raw?.trim() || "AgentVerse Team", bio: "" };
}

/** Hyderabad/India-targeted SEO copy per industry slug. A CMS seo_title / meta_description still wins. */
export const industrySeo: Record<string, { title: string; h1: string; description: string }> = {
  healthcare: {
    title: "AI Solutions for Healthcare in Hyderabad & India",
    h1: "AI & Automation for Hospitals and Clinics",
    description:
      "AI chatbots, appointment automation and document AI for hospitals, clinics and diagnostic labs in Hyderabad and across India. Book a free consultation.",
  },
  finance: {
    title: "AI Solutions for Finance & Fintech in India",
    h1: "AI & Automation for Finance and Fintech",
    description:
      "AI agents for document processing, KYC, reconciliation and customer support for finance and fintech teams across India, from Hyderabad. Book a free call.",
  },
  retail: {
    title: "AI & E-commerce Automation for Retail in India",
    h1: "AI & Automation for Retail and E-commerce",
    description:
      "WhatsApp bots, AI product search and order automation for retail and e-commerce brands in Hyderabad and across India. Book a free consultation today.",
  },
  education: {
    title: "AI for Schools & Colleges in Hyderabad & India",
    h1: "AI for Schools, Colleges and EdTech",
    description:
      "AI chatbots for admissions, student support and fee follow-ups for schools, colleges and edtech in Hyderabad and across India. Book a free consultation.",
  },
  manufacturing: {
    title: "AI & Automation for Manufacturing in India",
    h1: "AI & Automation for Manufacturing",
    description:
      "AI agents for quality checks, inventory, purchase orders and reporting for manufacturers in Telangana and across India. Book a free consultation today.",
  },
  startups: {
    title: "AI & MVP Development for Startups in Hyderabad",
    h1: "AI Products and MVPs for Startups",
    description:
      "MVP, SaaS and AI product development for startups in Hyderabad and across India: from idea to launch in weeks. Book a free consultation with our team.",
  },
};
