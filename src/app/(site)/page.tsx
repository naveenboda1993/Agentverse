export const dynamic = "force-dynamic";

import { Hero } from "@/components/home/Hero";
import { TrustSection } from "@/components/home/TrustSection";
import { AgentsSection } from "@/components/home/AgentsSection";
import { ServicesPreview } from "@/components/home/ServicesPreview";
import { HowWeBuildSection } from "@/components/home/HowWeBuildSection";
import { IndustriesPreview } from "@/components/home/IndustriesPreview";
import { CaseStudiesPreview, LearnPreview, BlogPreview } from "@/components/home/BlogPreview";
import { FaqPreview, CtaSection } from "@/components/home/FaqSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustSection />
      <AgentsSection />
      <ServicesPreview />
      <HowWeBuildSection />
      <IndustriesPreview />
      <CaseStudiesPreview />
      <LearnPreview />
      <BlogPreview />
      <FaqPreview />
      <CtaSection />
    </>
  );
}
