-- =====================================================================
-- AgentVerse Technologies — Seed Data (Sample / Demo Content)
-- Import AFTER database/schema.sql
-- phpMyAdmin -> Import -> database/seed.sql
--
-- Default admin login (change after first login):
--   Email:    admin@agentverseai.in
--   Password: Agentverse@2026
-- =====================================================================

SET NAMES utf8mb4;
USE agentverse;

-- ---------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------
INSERT INTO roles (id, name, slug, description) VALUES
  (1, 'Administrator', 'admin', 'Full access to every CMS module'),
  (2, 'Editor', 'editor', 'Can publish and edit content'),
  (3, 'Author', 'author', 'Can create and edit own content'),
  (4, 'Viewer', 'viewer', 'Read-only access');

-- ---------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------
INSERT INTO permissions (role_id, resource, action) VALUES
  (1, 'all', '*'),
  (2, 'posts', 'crud'), (2, 'pages', 'crud'), (2, 'faqs', 'crud'),
  (2, 'services', 'crud'), (2, 'industries', 'crud'), (2, 'careers', 'crud'),
  (2, 'leads', 'read'), (2, 'media', 'crud'),
  (3, 'posts', 'create'), (3, 'posts', 'read'), (3, 'posts', 'update'),
  (4, 'posts', 'read'), (4, 'leads', 'read');

-- ---------------------------------------------------------------------
-- Admin user  (password_hash below is bcrypt of the public default: Agentverse@2026)
-- /setup replaces it right after seeding (ADMIN_INITIAL_PASSWORD or a generated one),
-- and any login that still uses it is forced to change it before using the CMS.
-- ---------------------------------------------------------------------
INSERT INTO users (id, role_id, name, email, password_hash, is_active) VALUES
  (1, 1, 'AgentVerse Admin', 'admin@agentverseai.in', '$2b$12$ASSz9LJjoSFscVV9773SmeBwN84nguhTo9OMh2R.ec7JhkeZF3EoS', 1);

-- ---------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------
INSERT INTO settings (setting_key, setting_value, setting_group, is_public) VALUES
  ('site_name', 'AgentVerse Technologies', 'general', 1),
  ('tagline', 'Build Smarter. Automate Faster. Grow with AI.', 'general', 1),
  ('contact_email', 'agentverse26@gmail.com', 'general', 1),
  ('contact_phone', '', 'general', 1),
  ('headquarters', 'India', 'general', 1),
  ('newsletter_blurb', 'Get practical AI insights and updates. No spam.', 'general', 1),
  ('footer_about', 'We build AI Agents, AI Assistants, and custom software that help businesses automate work, improve productivity, and grow faster.', 'general', 1),
  ('meta_keywords', 'AI Agents, AI Assistants, Generative AI, Business Automation, AI Integration, Custom Software', 'general', 0),
  ('contact_form_enabled', '1', 'general', 0),
  ('newsletter_enabled', '1', 'general', 0),
  ('ga_measurement_id', 'G-V2ZJ955MTX', 'analytics', 0),
  ('clarity_id', '', 'analytics', 0),
  ('plausible_domain', '', 'analytics', 0)
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);

-- ---------------------------------------------------------------------
-- Services
-- ---------------------------------------------------------------------
INSERT INTO services (id, title, slug, icon, short_description, description, status, sort_order) VALUES
(1, 'AI Agents', 'ai-agents', 'agent',
 'Autonomous and semi-autonomous AI systems that understand goals, use tools, and complete multi-step workflows.',
'## What is an AI Agent?\n\nAn **AI Agent** is a software system that can understand a goal, reason about the required steps, use available tools, and execute actions within defined permissions.\n\nUnlike a chatbot that only replies to messages, an AI Agent plans, retrieves information, calls tools, and acts on your business systems.\n\n## What we build\n\n- Autonomous agents that execute multi-step workflows end to end\n- Semi-autonomous agents that pause for human approval at key decisions\n- Multi-agent systems where specialised agents collaborate on complex tasks\n- Agent frameworks with memory, tools, and guardrails\n\n## Example workflows\n\n- Support agent: triages tickets, retrieves knowledge, drafts replies, updates the CRM\n- Sales agent: qualifies leads, enriches profiles, schedules meetings, updates the pipeline\n- Operations agent: processes invoices, matches purchase orders, and flags exceptions\n\n## Common use cases\n\n- Customer support automation\n- Sales and revenue operations\n- Back-office and document processing\n- Data extraction and reporting\n\n[Talk to our AI experts](/contact) about your workflow.',
 'published', 1),

(2, 'AI Assistants', 'ai-assistants', 'assistant',
 'Intelligent assistants for employees, customers, and internal teams that answer questions and complete tasks.',
'## What is an AI Assistant?\n\nAn **AI Assistant** is an AI system designed to help a person or team complete tasks. It answers questions, retrieves information, drafts content, and connects to business data.\n\n## What we build\n\n- Employee assistants that answer HR, IT, and policy questions\n- Customer-facing assistants integrated into websites and WhatsApp\n- Knowledge assistants connected to your documents and databases\n- Assistants that escalate to humans when needed\n\n## Example workflows\n\n- Onboarding assistant: answers policy questions and guides new hires\n- Support assistant: resolves common issues and routes complex cases\n- Data assistant: answers questions about company metrics\n\n## Benefits\n\n- Faster answers for employees and customers\n- Consistent, on-brand responses\n- Fewer repetitive tickets and emails\n\n[Build your AI assistant](/contact).',
 'published', 2),

(3, 'Generative AI', 'generative-ai', 'spark',
 'LLM-powered applications for content, code, documents, and data — designed for real business use.',
'## What is Generative AI?\n\n**Generative AI** refers to systems that create new content — text, images, code, and structured data — using large language models and other generative models.\n\nWe apply Generative AI to practical business problems with proper controls, evaluation, and guardrails.\n\n## What we build\n\n- Content generation pipelines with human review\n- Document generation and summarisation tools\n- Code generation and code review assistants\n- Search and retrieval systems powered by LLMs (RAG)\n- Custom fine-tuned models where data privacy requires it\n\n## Example workflows\n\n- Marketing: briefs, drafts, and campaign variants\n- Legal: contract summaries and clause extraction\n- Engineering: commit messages, tests, and documentation\n\n## Why work with us\n\nWe design Generative AI solutions that are measurable, safe, and integrated into how your team already works.\n\n[Discuss your Generative AI project](/contact).',
 'published', 3),

(4, 'Business Automation', 'business-automation', 'workflow',
 'Intelligent workflow automation that connects your existing systems and removes repetitive work.',
'## What is Business Automation?\n\n**Business automation** uses software and AI to handle repetitive processes automatically — approvals, data entry, notifications, document handling, and integrations between systems.\n\n## What we build\n\n- AI-powered workflow automation across CRM, email, calendar, databases, and documents\n- Automated document processing with intelligent data extraction\n- Approval workflows and notification pipelines\n- Integrations between SaaS tools you already use\n\n## Example workflows\n\n- Invoice processing: extract, match, route, and approve\n- Lead routing: score, assign, and notify the right salesperson\n- Report generation: compile data and distribute on schedule\n\n## Benefits\n\n- Fewer manual, error-prone steps\n- Faster cycle times for core processes\n- Your team focuses on higher-value work\n\n[Automate your workflow](/contact).',
 'published', 4),

(5, 'Software Development', 'software-development', 'code',
 'Enterprise web, mobile, and SaaS development with modern, scalable engineering practices.',
'## What we build\n\nWe design and build production-grade software products:\n\n- **Web applications** — fast, accessible, SEO-ready web apps\n- **Mobile applications** — iOS and Android apps\n- **SaaS products** — multi-tenant platforms with billing and onboarding\n- **Enterprise software** — internal tools, portals, and dashboards\n- **API platforms** — secure, documented APIs\n\n## How we work\n\n- TypeScript, React, Next.js, and modern cloud-ready stacks\n- Clean architecture with service and data-access layers\n- Automated testing, code review, and CI/CD\n- SQL databases designed with proper relational structures\n\n## Why companies choose us\n\nWe combine product thinking with engineering discipline, so you get software that is maintainable, secure, and built to scale.\n\n[Build your software](/contact).',
 'published', 5),

(6, 'Web Development', 'web-development', 'globe',
 'High-performance websites and web applications built for speed, SEO, accessibility, and conversion.',
'## What we build\n\n- Corporate and marketing websites that rank and convert\n- Web applications with complex business logic\n- E-commerce and booking experiences\n- Headless CMS architectures\n- Design systems and component libraries\n\n## Engineering standards\n\n- Server-side rendering for speed and SEO\n- Lighthouse 90+ scores on performance, accessibility, and best practices\n- Semantic HTML, structured data, and answer-engine-optimised content\n- Mobile-first, accessible, and responsive design\n\n## Result\n\nWebsites that load fast, work everywhere, and turn visitors into customers.\n\n[Discuss your web project](/contact).',
 'published', 6),

(7, 'Mobile Development', 'mobile-development', 'phone',
 'Native-quality mobile applications for iOS and Android built with modern cross-platform frameworks.',
'## What we build\n\n- Consumer and enterprise mobile apps\n- Cross-platform apps with native performance\n- Offline-first mobile experiences\n- Apps integrated with AI and business backends\n\n## Technology\n\n- React Native and modern cross-platform tooling\n- Secure authentication, push notifications, and analytics\n- Clean, maintainable architecture\n\n## Approach\n\nWe ship fast, test on real devices, and iterate based on analytics.\n\n[Discuss your mobile app](/contact).',
 'published', 7),

(8, 'AI Integration', 'ai-integration', 'plug',
 'Connect AI capabilities to your existing software, data, and infrastructure — safely and securely.',
'## What is AI Integration?\n\n**AI integration** connects large language models and AI services to the software your business already uses — CRMs, ERPs, databases, documents, and APIs.\n\n## What we do\n\n- Embed AI into existing web and mobile products\n- Connect AI agents to your tools and data sources\n- Build secure API layers around LLM providers\n- Add retrieval (RAG) to your knowledge bases\n- Implement evaluation, monitoring, and guardrails\n\n## Security\n\nWe follow secure integration practices: no secrets in frontend code, proper access control, and audit logging.\n\n[Integrate AI into your software](/contact).',
 'published', 8);

-- ---------------------------------------------------------------------
-- Industries
-- ---------------------------------------------------------------------
INSERT INTO industries (id, title, slug, short_description, description, status, sort_order) VALUES
(1, 'Healthcare', 'healthcare',
 'AI that helps healthcare teams document faster, answer patients, and automate operations — safely.',
'## The problem\n\nHealthcare teams lose hours on documentation, appointment scheduling, and repetitive queries. Patients expect faster, clearer answers.\n\n## The AI opportunity\n\nAI can assist with clinical documentation, automate appointment workflows, answer routine patient questions, and surface insights from records — while keeping human oversight where it matters.\n\n## Solutions we build\n\n- AI-assisted clinical documentation\n- Patient support assistants\n- Appointment and follow-up automation\n- Medical record search and summarisation\n- Compliance-aware AI workflows\n\n## Example workflow\n\nPatient request → Intent understanding → Retrieve relevant knowledge → Draft response → Human review → Send.\n\n## Benefits\n\n- Staff focus on care, not paperwork\n- Consistent patient communication\n- Faster operations and fewer no-shows\n\n> We do not provide clinical decision-making tools. All AI outputs are designed for human review.\n\n[Discuss a healthcare AI project](/contact)',
 'published', 1),

(2, 'Finance', 'finance',
 'AI for document processing, reporting, compliance support, and customer service in financial services.',
'## The problem\n\nFinance teams process high volumes of documents, reconcile data, and answer repetitive customer questions — work that is slow and error-prone.\n\n## The AI opportunity\n\nIntelligent document processing, automated reporting, and AI assistants can reduce manual effort while keeping strict controls and audit trails.\n\n## Solutions we build\n\n- Invoice and statement processing\n- Automated report generation\n- AI customer service assistants\n- Compliance-check support workflows\n- Data extraction from unstructured documents\n\n## Example workflow\n\nInvoice received → Extract data → Match to order → Flag exceptions → Route for approval → Post.\n\n## Benefits\n\n- Faster processing cycles\n- Fewer manual errors\n- Clear audit trails for every automated step\n\n[Discuss a finance AI project](/contact)',
 'published', 2),

(3, 'Retail', 'retail',
 'AI for customer support, product discovery, inventory workflows, and e-commerce operations.',
'## The problem\n\nRetailers manage high-volume customer queries, product catalogues, and stock operations with thin margins and limited time.\n\n## The AI opportunity\n\nAI assistants answer customer questions, recommend products, and automate order and inventory workflows.\n\n## Solutions we build\n\n- AI customer support assistants\n- Product discovery and recommendation\n- Order status and returns automation\n- Inventory reporting\n- Loyalty programme automation\n\n## Example workflow\n\nCustomer asks about order → Agent checks order database → Provides status and next steps → Escalates if needed.\n\n## Benefits\n\n- 24/7 customer coverage\n- Faster responses and fewer lost orders\n- Consistent brand experience\n\n[Discuss a retail AI project](/contact)',
 'published', 3),

(4, 'Education', 'education',
 'AI assistants and automation for learning platforms, student support, and administrative operations.',
'## The problem\n\nEducation providers juggle student queries, content, and administrative tasks. Students expect instant, helpful answers.\n\n## The AI opportunity\n\nAI assistants guide students, automate admissions and support workflows, and help educators create learning content.\n\n## Solutions we build\n\n- Student support assistants\n- Admissions and enrolment automation\n- Study material assistants (RAG on course content)\n- Automated feedback and assessment support\n- Administrative workflow automation\n\n## Example workflow\n\nStudent asks about course → Assistant retrieves accurate course info → Answers and collects next step → Routes to advisor if needed.\n\n## Benefits\n\n- Faster student responses\n- Reduced administrative workload\n- Consistent information across channels\n\n[Discuss an education AI project](/contact)',
 'published', 4),

(5, 'Manufacturing', 'manufacturing',
 'AI for document processing, supplier workflows, maintenance support, and operational reporting.',
'## The problem\n\nManufacturers process purchase orders, invoices, and maintenance records, while managing complex supplier and plant operations.\n\n## The AI opportunity\n\nIntelligent document processing and workflow automation reduce back-office effort, while AI assistants make operational knowledge easy to access.\n\n## Solutions we build\n\n- Purchase order and invoice automation\n- Supplier communication workflows\n- Maintenance knowledge assistants\n- Compliance document processing\n- Production reporting automation\n\n## Example workflow\n\nPO received → Extract line items → Match with invoice → Flag discrepancies → Approve → Update ERP.\n\n## Benefits\n\n- Fewer processing errors\n- Faster supplier cycles\n- Critical knowledge available on demand\n\n[Discuss a manufacturing AI project](/contact)',
 'published', 5),

(6, 'Startups', 'startups',
 'From MVP to product-market fit: AI-native software, automation, and web products for startups.',
'## The problem\n\nStartups must ship fast, validate ideas, and automate operations with small teams.\n\n## The AI opportunity\n\nAI-native products, automated operations, and rapid web development help startups move faster and scale without hiring linearly.\n\n## Solutions we build\n\n- AI-native SaaS MVPs\n- Rapid web application development\n- Automation for sales, support, and operations\n- Integrations with the tools startups already use\n- Scalable architecture that grows with you\n\n## Example workflow\n\nLead captured → AI qualifies and enriches → Routes to sales → Follow-up automated → Pipeline updated.\n\n## Benefits\n\n- Ship products in weeks, not months\n- Automate early so you scale efficiently\n- Built on architecture that scales to enterprise\n\n[Discuss your startup idea](/contact)',
 'published', 6);

-- ---------------------------------------------------------------------
-- FAQs
-- ---------------------------------------------------------------------
INSERT INTO faqs (id, question, answer, category, order_index, is_published) VALUES
(1, 'What is an AI Agent?',
 'An AI Agent is a software system that can understand a goal, reason about the required steps, use available tools, and execute actions within defined permissions. Unlike a chatbot, it can complete multi-step workflows on your business systems.',
 'AI Agents', 1, 1),
(2, 'How is an AI Agent different from a chatbot?',
 'A chatbot responds to messages using conversation rules or retrieval. An AI Agent plans, retrieves information, calls tools, executes actions, and verifies results — for example, updating a CRM record or processing an invoice.',
 'AI Agents', 2, 1),
(3, 'What does AgentVerse Technologies do?',
 'AgentVerse Technologies is an AI and software solutions company. We build AI Agents, AI Assistants, Generative AI applications, business automation, and custom web, mobile, and SaaS products for businesses of all sizes.',
 'Company', 3, 1),
(4, 'Which industries do you serve?',
 'We serve healthcare, finance, retail, education, manufacturing, and startups — with AI and software solutions that adapt to each industry''s workflows and compliance needs.',
 'Company', 4, 1),
(5, 'How can AI automate my business?',
 'AI can automate repetitive processes such as customer support, document processing, data entry, lead routing, and reporting. We start with a workflow assessment, then build automation that connects to the systems you already use.',
 'Business', 5, 1),
(6, 'Do you build custom software or only AI?',
 'Both. We build custom web applications, mobile applications, and SaaS products, and we integrate AI where it creates real value — agents, assistants, and automation.',
 'Software', 6, 1),
(7, 'How do you handle data security?',
 'We follow secure engineering practices: environment variables for secrets, no secrets in frontend code, input validation, secure authentication, access control, and audit logging. We never expose private data through public endpoints.',
 'Security', 7, 1),
(8, 'How long does an AI project take?',
 'It depends on scope. A focused automation workflow typically takes 2–4 weeks. A full AI product or custom software platform takes 1–3 months. We agree on milestones before we start.',
 'Business', 8, 1);

-- ---------------------------------------------------------------------
-- Blog categories
-- ---------------------------------------------------------------------
INSERT INTO post_categories (id, name, slug, description) VALUES
  (1, 'AI', 'ai', 'Articles about AI concepts, agents, and architecture'),
  (2, 'Business', 'business', 'How AI helps business teams work smarter'),
  (3, 'Software Development', 'software-development', 'Technical guides for building AI applications');

-- ---------------------------------------------------------------------
-- Blog tags
-- ---------------------------------------------------------------------
INSERT INTO post_tags (id, name, slug) VALUES
  (1, 'AI Agents', 'ai-agents'),
  (2, 'Chatbots', 'chatbots'),
  (3, 'RAG', 'rag'),
  (4, 'Agentic AI', 'agentic-ai'),
  (5, 'Automation', 'automation'),
  (6, 'LLM', 'llm'),
  (7, 'Next.js', 'nextjs');

-- ---------------------------------------------------------------------
-- Blog posts
-- ---------------------------------------------------------------------
INSERT INTO posts (id, author_id, category_id, title, slug, excerpt, content, featured_image, status, is_featured, published_at, reading_time) VALUES
(1, 1, 1, 'What are AI Agents? A practical introduction for business leaders',
 'what-are-ai-agents',
 'AI Agents are software systems that can understand goals, reason, use tools, and take action. Here is a plain-English introduction for business leaders.',
'An **AI Agent** is a software system that can understand a goal, reason about the required steps, use available tools, and execute actions within defined permissions.\n\nThat sentence is the whole idea in one line. This article unpacks what it means in practice.\n\n## Chatbots vs AI Agents\n\nA **chatbot** responds to messages. It follows conversation rules or retrieves pre-written answers. It does not change anything in your systems.\n\nAn **AI Agent** goes further. It can:\n\n- Understand a user request\n- Retrieve information from your data\n- Plan the steps required\n- Call tools (CRM, email, calendar, database)\n- Execute the action\n- Verify the result\n- Respond with what was done\n\n## The agent loop\n\nMost agents follow the same loop:\n\nUser request → Understand intent → Retrieve information → Plan → Use tools → Execute action → Verify result → Respond\n\n## What business value do agents create?\n\n- **Customer support**: resolve tickets, update records, follow up automatically\n- **Sales**: qualify leads, enrich profiles, schedule meetings\n- **Operations**: process invoices, match orders, flag exceptions\n- **Back office**: extract data from documents and route it correctly\n\n## What to watch out for\n\n- Agents need **guardrails** — defined permissions and human approval points\n- Agents need **evaluation** — test them before they touch real workflows\n- Agents need **observability** — know what they did and why\n\n## Where to start\n\nPick one repetitive, high-volume process. Define the goal, the tools it needs, and the boundaries. Then build a small agent that solves that one problem well.\n\n[Talk to our AI experts](/contact) about building your first AI Agent.',
 NULL, 'published', 1, '2026-07-10 09:00:00', 6),
(2, 1, 1, 'AI Agents vs RAG: what they are and when you need each',
 'ai-agents-vs-rag',
 'RAG helps AI answer accurately from your data. AI Agents take action. Understand the difference and how they work together.',
'## Short answer\n\n**RAG (Retrieval-Augmented Generation)** helps an AI answer questions accurately using your documents. An **AI Agent** plans and takes actions using tools. Many real systems use both.\n\n## What is RAG?\n\nRAG connects a large language model to a knowledge base. When you ask a question, the system:\n\n1. Converts the question into a search\n2. Retrieves relevant chunks from your documents\n3. Sends those chunks to the LLM as context\n4. Generates an answer grounded in that context\n\nRAG is ideal when the goal is **accurate answers** from your own information.\n\n## What is an AI Agent?\n\nAn AI Agent plans multi-step work and calls tools to get things done. It might update a CRM, send an email, or process a document.\n\n## When to use which\n\n| Goal | Best fit |\n| --- | --- |\n| Answer questions from company docs | RAG |\n| Complete multi-step business workflows | AI Agent |\n| Support agent that reads docs then updates the CRM | RAG + Agent |\n| Simple chatbot | Rules or RAG |\n\n## How they combine\n\nA customer support agent can use RAG to find the right answer, then use tools to update the ticket, notify the customer, and log the outcome.\n\n## Practical advice\n\n- Start with RAG when accuracy of answers is the goal\n- Add agent tools when the system must **do** something\n- Evaluate both: answer quality for RAG, task completion for agents\n\n[Learn more about AI Agents](/services/ai-agents).',
 NULL, 'published', 0, '2026-07-20 09:00:00', 5),
(3, 1, 3, 'Building AI applications with Next.js: a practical architecture',
 'building-ai-applications-with-nextjs',
 'A practical guide to structuring AI applications with Next.js — server components, API routes, streaming, and secure LLM calls.',
'Next.js is a strong choice for building AI applications because it gives you server-side rendering, route handlers, and streaming out of the box.\n\n## Architecture at a glance\n\n- **Server Components** render most UI\n- **Route Handlers** proxy LLM calls so API keys stay on the server\n- **Streaming responses** make AI output feel fast\n- **MySQL or Postgres** store application data\n\n## Keep secrets on the server\n\nNever call an LLM provider from the browser. Create a route handler that holds the API key in an environment variable and proxies the request.\n\n## Streaming\n\nUse the Web Streams API to stream tokens to the client. Users see responses appear instantly instead of waiting for the full completion.\n\n## Retrieval (RAG)\n\n- Store your content as vectors in a vector database\n- Embed the user question at request time\n- Retrieve relevant chunks and pass them as context\n- Send the final prompt to the LLM\n\n## Evaluation\n\nTrack real interactions. Sample conversations and grade them on helpfulness, accuracy, and safety. Build a small evaluation dataset from your own domain.\n\n## Security checklist\n\n- Validate and sanitise all inputs\n- Rate limit public endpoints\n- Never log API keys or prompt contents\n- Add human approval for destructive actions\n\n[Work with our engineers](/contact) on your next AI application.',
 NULL, 'published', 0, '2026-08-01 09:00:00', 7);

INSERT INTO post_tag_relations (post_id, tag_id) VALUES
  (1, 1), (1, 2), (1, 4),
  (2, 1), (2, 3),
  (3, 6), (3, 7);

-- ---------------------------------------------------------------------
-- Educational articles (Learning Hub)
-- ---------------------------------------------------------------------
INSERT INTO educational_articles (id, author_id, title, slug, category, excerpt, content, status, published_at, reading_time) VALUES
(1, 1, 'What is an AI Agent?', 'what-is-an-ai-agent', 'AI Agents',
 'A definition-first explanation of AI Agents: what they are, how they work, and where they fit.',
'## Definition\n\nAn **AI Agent** is a software system that can understand a goal, reason about the required steps, use available tools, and execute actions within defined permissions.\n\n## Simple explanation\n\nThink of an agent as a capable assistant with a task list and a set of tools. It plans what to do, uses the right tool for each step, checks the result, and keeps going until the goal is done.\n\n## Technical explanation\n\nAn agent combines a large language model (the reasoning brain), a set of tool definitions, and a control loop. The control loop iterates:\n\n1. Observe the current state and user goal\n2. Decide the next action\n3. Execute the action (tool call, data lookup, reply)\n4. Observe the new state\n5. Repeat until the goal is complete or a stopping condition is met\n\n## Architecture\n\n- **Model**: the LLM that plans and reasons\n- **Memory**: short-term context and long-term storage\n- **Tools**: functions the agent can call (APIs, database queries, email)\n- **Guardrails**: permission boundaries and safety rules\n- **Orchestrator**: the loop that coordinates steps\n\n## Use cases\n\n- Customer support resolution\n- Document processing\n- Sales follow-up\n- IT operations\n\n## Common mistakes\n\n- No guardrails: agents act beyond their permissions\n- No evaluation: agents look good in demos but fail in production\n- No observability: you cannot tell what the agent did\n\n## FAQ\n\n**Can an AI Agent replace my employees?** No. Agents automate defined tasks; people handle judgement, relationships, and exceptions.\n\n**Is an AI Agent safe?** Agents are as safe as their permissions and guardrails. Start narrow, add human approval, and monitor.\n\n[Explore AI Agents](/services/ai-agents) for your business.',
 'published', '2026-07-05 09:00:00', 6),
(2, 1, 'What is RAG? Retrieval-Augmented Generation explained', 'what-is-rag', 'RAG',
 'RAG gives LLMs accurate answers from your own documents. A simple, technical, and practical explanation.',
'## Definition\n\n**Retrieval-Augmented Generation (RAG)** is an architecture that supplies a large language model with relevant information retrieved from an external knowledge base before generating an answer.\n\n## Simple explanation\n\nInstead of asking the model to remember everything, RAG lets it look things up. You ask a question, the system searches your documents, then the model writes an answer using what it found.\n\n## Technical explanation\n\nThe RAG pipeline has two phases:\n\n**Indexing (offline)**\n1. Split documents into chunks\n2. Embed each chunk into a vector\n3. Store vectors in a vector database\n\n**Retrieval and generation (online)**\n1. Embed the user question\n2. Search for the most similar chunks\n3. Pass question + chunks to the LLM as context\n4. The LLM generates a grounded answer\n\n## Architecture\n\n- Document loader and splitter\n- Embedding model\n- Vector database\n- Retriever\n- LLM with grounding prompt\n\n## Use cases\n\n- Company knowledge bases\n- Support assistants\n- Legal and policy research\n- Product documentation Q&A\n\n## Common mistakes\n\n- Poor chunking: answers are scattered across chunks\n- No evaluation: retrieval quality is never measured\n- No citations: users cannot verify the answer\n\n## FAQ\n\n**Is RAG the same as an AI Agent?** No. RAG retrieves and answers. An agent plans and acts. Many systems use both.\n\n[Compare AI Agents vs RAG](/blog/ai-agents-vs-rag).',
 'published', '2026-07-12 09:00:00', 5),
(3, 1, 'What is Agentic AI?', 'what-is-agentic-ai', 'Agentic AI',
 'Agentic AI systems make decisions and take actions to achieve goals with limited human supervision. Learn the fundamentals.',
'## Definition\n\n**Agentic AI** refers to AI systems that can set intermediate goals, make decisions, and take actions in pursuit of an objective — with limited or intermittent human supervision.\n\n## Simple explanation\n\nA regular AI tool answers when asked. Agentic AI works toward a goal: you describe the outcome, and the system plans and executes the steps, asking for help only when needed.\n\n## Technical explanation\n\nAgentic systems extend the agent loop with more autonomy:\n\n1. A goal is defined (by a person or a higher-level system)\n2. The agent decomposes the goal into subtasks\n3. It selects tools and executes steps\n4. It evaluates progress against the goal\n5. It re-plans when results are unexpected\n6. It asks for human approval at defined checkpoints\n\n## Architecture\n\n- Goal and constraint definitions\n- Planning module\n- Tool and API access with scoped permissions\n- Memory across steps\n- Evaluation and re-planning loop\n- Human-in-the-loop checkpoints\n\n## Use cases\n\n- Multi-step research and report generation\n- Back-office process orchestration\n- Software engineering assistance\n- Autonomous operations monitoring\n\n## Common mistakes\n\n- Delegating too much autonomy too early\n- Missing human checkpoints for high-impact actions\n- No metrics for success or failure\n\n## FAQ\n\n**Is Agentic AI safe for my business?** Start with bounded autonomy: define permissions, add checkpoints, and monitor every action.\n\n[Talk to our AI experts](/contact) about Agentic AI for your company.',
 'published', '2026-07-18 09:00:00', 5);

-- ---------------------------------------------------------------------
-- Case studies (placeholders — replace with verified client data)
-- ---------------------------------------------------------------------
INSERT INTO case_studies (id, title, slug, client, industry, summary, challenge, solution, technology, architecture, implementation, results, lessons, status, published_at) VALUES
(1, 'AI Customer Support Automation', 'ai-customer-support-automation', 'Sample Client (placeholder)', 'Retail',
 'A customer support assistant that answered routine questions and updated order records automatically. Placeholder case study — results to be verified before publishing.',
'## Challenge\n\nThe client''s support team received hundreds of routine questions daily, many of which were simple order-status and policy questions. Response times were slow and staff spent most of their day on repetitive replies.\n\n(Placeholder challenge text — replace with verified client details.)',
'## Solution\n\nWe built an AI support assistant that understands intent, retrieves order information, drafts answers, and updates the order database. Complex cases are escalated to humans automatically.\n\n(Placeholder solution text.)',
 'Next.js, TypeScript, LLM API, MySQL, vector search',
 '## Architecture\n\nAssistant → Intent understanding → Order lookup (API) → Grounded response → Ticket update → Escalation when confidence is low.',
 '## Implementation\n\nRolled out in phases: knowledge base first, then live order lookups, then autonomous ticket updates with human approval.',
 '## Results\n\nMetrics to be added once real client data is available. We only publish measured results.',
 '## Lessons learned\n\nStart with the highest-volume, lowest-risk question type. Measure resolution rates and escalation quality from day one.',
 'published', '2026-08-05 09:00:00'),
(2, 'Document Processing Automation', 'document-processing-automation', 'Sample Client (placeholder)', 'Finance',
 'Intelligent document processing that extracted invoice data and routed exceptions to finance. Placeholder case study — verify before publishing.',
'## Challenge\n\nThe finance team manually entered data from invoices and statements, which was slow and error-prone. (Placeholder.)',
'## Solution\n\nA document AI pipeline that extracts fields, validates them against the ERP, and routes matched and exception invoices to the right queues. (Placeholder.)',
 'Document AI, extraction models, MySQL, workflow engine',
 '## Architecture\n\nDocument → Extract → Validate → Match → Approve → Post. Exceptions route to humans with context.',
 '## Implementation\n\nPiloted on one document type, then expanded. Accuracy thresholds agreed with finance before launch.',
 '## Results\n\nTo be confirmed with real client data.',
 '## Lessons learned\n\nDefine clear exception handling before going live. Human reviewers need the extracted data plus the original document in one view.',
 'draft', NULL);

-- ---------------------------------------------------------------------
-- Career jobs
-- ---------------------------------------------------------------------
INSERT INTO career_jobs (id, title, department, location, employment_type, experience, skills, description, responsibilities, requirements, application_deadline, is_active) VALUES
(1, 'AI Solutions Engineer', 'Engineering', 'Remote / India', 'Full-time', '3+ years', 'TypeScript, Python, LLM APIs, RAG, MySQL',
 'Join AgentVerse to design and build AI agents, assistants, and automation workflows for real business problems. (Sample/demo job.)',
'- Build AI agents and assistants with guardrails and evaluation\n- Integrate LLMs with customer systems (CRM, databases, APIs)\n- Design retrieval (RAG) pipelines\n- Write clean, tested, documented code',
'- 3+ years building web applications\n- Hands-on experience with LLM APIs and prompt engineering\n- Strong TypeScript and SQL skills\n- Understanding of security and privacy fundamentals',
 '2026-12-31', 1),
(2, 'Full-Stack Developer (Next.js)', 'Engineering', 'Remote / India', 'Full-time', '2+ years', 'Next.js, React, TypeScript, MySQL',
 'Build fast, SEO-friendly web products and SaaS platforms for our clients. (Sample/demo job.)',
'- Build responsive Next.js applications\n- Design MySQL schemas and APIs\n- Implement accessible, performant UI\n- Work closely with the AI engineering team',
'- 2+ years of full-stack experience\n- Strong TypeScript and React skills\n- Experience with SQL databases\n- Attention to detail and code quality',
 '2026-12-31', 1),
(3, 'Senior Backend Engineer (AI Products)', 'Engineering', 'Remote / India', 'Full-time', '5+ years', 'Node.js, Python, Microservices, Vector DBs, LLMs',
 'Lead the backend architecture of AI products — APIs, data pipelines, and agent orchestration. (Sample/demo job.)',
'- Architect scalable APIs and data pipelines\n- Build agent orchestration and evaluation tooling\n- Design secure integration layers\n- Mentor the engineering team',
'- 5+ years of backend engineering\n- Production experience with LLM-based systems\n- Strong database design skills\n- Cloud deployment experience',
 '2026-12-31', 1);

-- ---------------------------------------------------------------------
-- Content calendar (SEO planning)
-- ---------------------------------------------------------------------
INSERT INTO content_calendar (content_title, target_keyword, content_type, category, publish_date, status, aeo_status, geo_status) VALUES
('AI Agents vs RPA', 'AI agents vs RPA', 'blog', 'AI', '2026-09-01', 'idea', 'not_started', 'not_started'),
('AI Agent memory', 'AI agent memory', 'educational', 'AI Agents', '2026-09-15', 'idea', 'not_started', 'not_started'),
('How AI automates document processing', 'AI document processing', 'blog', 'Business', '2026-10-01', 'idea', 'not_started', 'not_started'),
('Vector databases explained', 'vector database', 'educational', 'AI Development', '2026-10-15', 'idea', 'not_started', 'not_started');
