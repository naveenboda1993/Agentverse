-- =====================================================================
-- AgentVerse LMS — sample course (created as DRAFT)
-- Shows every lesson type. Add your recorded video links in
-- Admin → Courses, then set the course to "Published".
-- Idempotent: does nothing if the sample course already exists.
-- =====================================================================

SET NAMES utf8mb4;

SET @fresh := (SELECT COUNT(*) FROM courses WHERE slug = 'ai-agents-fundamentals') = 0;

INSERT INTO courses (title, slug, subtitle, description, what_you_learn, category, level, duration_label,
  instructor_name, instructor_bio, status, is_featured, certificate_enabled, sort_order, seo_title, meta_description)
SELECT 'AI Agents Fundamentals', 'ai-agents-fundamentals',
  'Understand, design and ship your first AI agent for a real business workflow.',
  '<p>A practical, beginner-friendly course on AI agents: what they are, how they reason and use tools, and how to design one that automates a real business process safely.</p><p>Every module ends with a short quiz, and the course finishes with a hands-on assignment reviewed by the AgentVerse team.</p>',
  'Explain how LLM-based agents plan, use tools and remember context\nDecide when a workflow needs an agent versus simple automation\nDesign an agent with clear goals, tools and guardrails\nPlan a pilot and measure business impact',
  'AI Agents', 'beginner', '2 hours', 'AgentVerse Team',
  'Engineers at AgentVerse Technologies who build AI agents and automation for SMEs and enterprises.',
  'draft', 1, 1, 1,
  'AI Agents Fundamentals — Free Course',
  'Free beginner course on AI agents: how they work, when to use them and how to design one for your business.'
FROM DUAL WHERE @fresh;

SET @course := (SELECT id FROM courses WHERE slug = 'ai-agents-fundamentals');

-- Module 1 -------------------------------------------------------------
INSERT INTO course_modules (course_id, title, description, sort_order)
SELECT @course, 'Getting started with AI agents', 'Core ideas and vocabulary.', 1 FROM DUAL WHERE @fresh;
SET @m1 := LAST_INSERT_ID();

INSERT INTO course_lessons (course_id, module_id, title, lesson_type, video_url, duration_minutes, content, is_preview, sort_order)
SELECT @course, @m1, 'Welcome & course overview', 'video', NULL, 5,
  '<p>Welcome! In this lesson we walk through what you will build during the course and how the lessons, quizzes and final assignment fit together.</p><p><em>Admin: paste your recorded video link (YouTube unlisted, Vimeo or Bunny Stream) in the lesson editor.</em></p>',
  1, 1 FROM DUAL WHERE @fresh;

INSERT INTO course_lessons (course_id, module_id, title, lesson_type, duration_minutes, content, is_preview, sort_order)
SELECT @course, @m1, 'What is an AI agent?', 'text', 10,
  '<h2>From chatbots to agents</h2><p>A chatbot answers questions. An <strong>AI agent</strong> works towards a goal: it plans steps, calls tools (APIs, databases, email), observes the results and decides what to do next.</p><h2>The agent loop</h2><ol><li><strong>Goal</strong> — what outcome the agent owns.</li><li><strong>Plan</strong> — break the goal into steps.</li><li><strong>Act</strong> — call a tool.</li><li><strong>Observe</strong> — read the result.</li><li><strong>Repeat or finish</strong>.</li></ol><h2>When not to use an agent</h2><p>If the steps never change, classic automation (n8n, Zapier, a script) is cheaper and more predictable. Agents shine when inputs are messy and decisions depend on context.</p>',
  0, 2 FROM DUAL WHERE @fresh;

INSERT INTO course_lessons (course_id, module_id, title, lesson_type, content, pass_score, sort_order)
SELECT @course, @m1, 'Quiz: agent basics', 'quiz',
  '<p>Answer all questions. You need 70% to pass — you can retry as often as you like.</p>', 70, 3 FROM DUAL WHERE @fresh;
SET @q1 := LAST_INSERT_ID();

INSERT INTO quiz_questions (lesson_id, question, options_json, correct_index, explanation, sort_order)
SELECT @q1, 'What most clearly separates an AI agent from a simple chatbot?',
  '["It uses a larger language model","It plans and takes actions with tools towards a goal","It always answers faster","It never makes mistakes"]',
  1, 'Agents pursue goals by planning and calling tools; model size is not the difference.', 1 FROM DUAL WHERE @fresh;
INSERT INTO quiz_questions (lesson_id, question, options_json, correct_index, explanation, sort_order)
SELECT @q1, 'A process has fixed steps that never change. What is usually the best fit?',
  '["A fully autonomous agent","Classic workflow automation","A bigger model","Manual work"]',
  1, 'Deterministic processes are cheaper and more reliable with classic automation.', 2 FROM DUAL WHERE @fresh;
INSERT INTO quiz_questions (lesson_id, question, options_json, correct_index, explanation, sort_order)
SELECT @q1, 'Which step comes right after an agent calls a tool?',
  '["Observe the result","Delete its memory","Ask for a new goal","Stop immediately"]',
  0, 'The agent observes the tool result and decides the next step.', 3 FROM DUAL WHERE @fresh;

-- Module 2 -------------------------------------------------------------
INSERT INTO course_modules (course_id, title, description, sort_order)
SELECT @course, 'Designing your first agent', 'From business problem to agent design.', 2 FROM DUAL WHERE @fresh;
SET @m2 := LAST_INSERT_ID();

INSERT INTO course_lessons (course_id, module_id, title, lesson_type, video_url, duration_minutes, content, sort_order)
SELECT @course, @m2, 'Goals, tools and guardrails', 'video', NULL, 15,
  '<p>In this recorded session we design an agent for lead qualification: its goal, the tools it may call, and the guardrails that keep it safe (approval steps, limits, logging).</p>',
  1 FROM DUAL WHERE @fresh;

INSERT INTO course_lessons (course_id, module_id, title, lesson_type, duration_minutes, content, sort_order)
SELECT @course, @m2, 'Planning a pilot', 'text', 10,
  '<h2>Start small</h2><p>Pick one workflow with clear volume and a measurable outcome (hours saved, response time, conversion).</p><h2>Define success up front</h2><ul><li>Baseline today''s numbers.</li><li>Decide what the agent may do alone and what needs human approval.</li><li>Run for 2–4 weeks, then review logs and results.</li></ul>',
  2 FROM DUAL WHERE @fresh;

INSERT INTO course_lessons (course_id, module_id, title, lesson_type, content, sort_order)
SELECT @course, @m2, 'Assignment: design an agent for your business', 'assignment',
  '<p>Pick one workflow in your business (or a company you know) and write a one-page agent design:</p><ol><li>The goal the agent owns and how you will measure success.</li><li>The tools/systems it needs access to.</li><li>Guardrails: what needs human approval, limits, and what gets logged.</li><li>A 2–4 week pilot plan.</li></ol><p>Submit as text, a link (Google Doc, Notion) or a PDF/DOCX file. Our team will review it and give feedback.</p>',
  3 FROM DUAL WHERE @fresh;
