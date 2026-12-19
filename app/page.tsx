import { Hero, type HeroIndexLine } from "@/components/hero/Hero";
import { WorkSection } from "@/components/projects/WorkSection";
import { About } from "@/components/about/About";
import { Approach } from "@/components/about/Approach";
import { StackSection } from "@/components/stack/StackSection";
import { LeapSection } from "@/components/leap/LeapSection";
import { Contact } from "@/components/contact/Contact";
import { categories, projects, visibleCategories, type CategoryId } from "@/data/projects";
import { profile } from "@/data/profile";

function countLabel(id: CategoryId) {
  const n = projects.filter((p) => p.category === id && !p.placeholder).length;
  if (n === 0) return "First projects in progress";
  return `${n} ${n === 1 ? "project" : "projects"}`;
}

const label = (id: CategoryId) => categories.find((c) => c.id === id)!.label;

/** One index line per work tab; a hidden tab's line is hidden with it. */
const allHeroLines: HeroIndexLine[] = [
  { text: "Building software.", tab: "software", label: label("software"), detail: countLabel("software") },
  { text: "Exploring intelligence.", tab: "ai", label: label("ai"), detail: countLabel("ai") },
  { text: "Keeping it reliable.", tab: "ai-infra", label: label("ai-infra"), detail: countLabel("ai-infra") },
  { text: "Making data useful.", tab: "data", label: label("data"), detail: countLabel("data") },
];
const heroLines = allHeroLines.filter((l) => visibleCategories.some((c) => c.id === l.tab));

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  worksFor: { "@type": "Organization", name: profile.company },
  address: { "@type": "PostalAddress", addressCountry: "IN" },
  url: profile.siteUrl,
  sameAs: profile.socials.map((s) => s.href),
  jobTitle: profile.headline,
  email: profile.email ? `mailto:${profile.email}` : undefined,
  knowsAbout: ["Full-stack development", "React", "FastAPI", "Large language models", "Retrieval-augmented generation", "Healthcare software"],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero lines={heroLines} />
      <WorkSection />
      <About />
      <Approach />
      <StackSection />
      <LeapSection />
      <Contact />
    </>
  );
}
