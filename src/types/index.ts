export type Role = "admin" | "editor" | "author" | "viewer";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: Date;
};

export type Service = {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  icon: string;
  status: string;
  sort_order: number;
  updated_at?: Date;
  seo_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_image?: string;
};

export type Industry = {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  status: string;
  sort_order: number;
  updated_at?: Date;
  seo_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_image?: string;
};

export type Faq = {
  id: number;
  question: string;
  answer: string;
  category: string;
  order_index: number;
  is_published: boolean;
};

export type Post = {
  id: number;
  updated_at?: Date | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  author_bio?: string;
  category: string;
  category_slug: string;
  tags: string[];
  status: string;
  featured_image?: string;
  published_at: Date | null;
  reading_time: number;
  is_featured: boolean;
  seo_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_image?: string;
};

export type EducationalArticle = {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  status: string;
  published_at: Date | null;
  reading_time: number;
  seo_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_image?: string;
};

export type CaseStudy = {
  id: number;
  title: string;
  slug: string;
  client: string;
  industry: string;
  summary: string;
  challenge: string;
  solution: string;
  technology: string;
  architecture: string;
  implementation: string;
  results: string;
  lessons: string;
  status: string;
  published_at: Date | null;
  seo_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_image?: string;
};

export type ContactSubmission = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string | null;
  message: string;
  budget: string | null;
  timeline: string | null;
  status: string;
  created_at: Date;
};

export type CareerJob = {
  id: number;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  experience: string;
  skills: string;
  description: string;
  responsibilities: string;
  requirements: string;
  application_deadline: Date | null;
  is_active: boolean;
};

export type Media = {
  id: number;
  filename: string;
  path: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string | null;
  created_at: Date;
};
