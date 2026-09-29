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
  ] as string[],
  address: "India",
  social: {
    linkedin: "https://www.linkedin.com/company/agentverse-technologies",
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
