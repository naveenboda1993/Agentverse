/**
 * Home-page copy shared by the website (src/components/home/*) and the
 * mobile app (GET /api/v1/home). Edit here and both stay in sync.
 */

export const homeIntro = {
  eyebrow: "AI Agents & Business Automation Company in Hyderabad",
  headline: ["Build Smarter.", "Automate Faster.", "Grow with AI."],
  text:
    "AgentVerse Technologies is a Hyderabad-based company that builds AI Agents, AI chatbots, " +
    "business automation, and custom web and mobile software for businesses across India and worldwide.",
};

export const homeHighlights = [
  { value: "AI-first", label: "engineering" },
  { value: "8+", label: "solution areas" },
  { value: "6", label: "industries served" },
];

/** "Why AgentVerse" cards. `slug` is the service each card links to. */
export const whatWeDo = [
  {
    slug: "ai-agents",
    title: "AI Agents",
    description:
      "AI systems that can understand goals, use tools, and complete multi-step workflows.",
  },
  {
    slug: "ai-assistants",
    title: "AI Assistants",
    description: "Intelligent assistants for employees, customers, and internal teams.",
  },
  {
    slug: "business-automation",
    title: "Business Automation",
    description: "Automate repetitive processes and connect existing business systems.",
  },
  {
    slug: "software-development",
    title: "Custom Software",
    description:
      "Build scalable web, mobile, and SaaS applications powered by modern technologies.",
  },
];

export const whatWeDoIntro = {
  title: "AI That Solves Real Business Problems",
  text:
    "We combine AI engineering with practical software delivery — so the technology actually fits how your business works.",
};

export const chatbotVsAgent = {
  title: "From AI That Answers to AI That Acts",
  text:
    "A traditional chatbot responds. An AI Agent plans, uses tools, and completes work inside your business systems.",
  chatbot: [
    "Replies to messages",
    "Follows fixed scripts",
    "Cannot access your data",
    "No actions taken",
  ],
  agent: [
    "Understands intent",
    "Retrieves information",
    "Plans the steps",
    "Uses tools",
    "Executes actions",
    "Verifies results",
  ],
};

export const processIntro = {
  title: "How We Build AI Solutions",
  text: "A disciplined, transparent process that moves from a real business problem to production AI software.",
};

export const processSteps = [
  {
    number: "01",
    title: "Discover",
    description:
      "We map your workflows, find the highest-impact automation opportunities, and define success metrics.",
  },
  {
    number: "02",
    title: "Design",
    description:
      "We design the AI solution and its architecture — agents, tools, data, permissions, and human approval points.",
  },
  {
    number: "03",
    title: "Build & Test",
    description:
      "We build in small, reviewable increments with automated tests, evaluations, and security checks.",
  },
  {
    number: "04",
    title: "Deploy & Improve",
    description:
      "We launch carefully, monitor real performance, and continuously improve based on measured results.",
  },
];
