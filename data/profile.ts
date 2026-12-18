/**
 * Personal details. Everything visitors read about you that isn't a project,
 * a technology, or a timeline entry lives here — including the résumé path,
 * email and site URL, so each is changed in exactly one place.
 */

export type SocialId = "github" | "linkedin" | "codeberg";

export interface Social {
  id: SocialId;
  label: string;
  handle: string;
  href: string;
}

export interface Profile {
  name: string;
  firstName: string;
  monogram: string;
  /** The one-line answer to "what do you do?" — hero, metadata and Open Graph. */
  headline: string;
  role: string;
  company: string;
  location: string;
  identities: string[];
  /** Static, hand-edited availability. Not a live indicator. */
  status: { label: string; open: boolean };
  /** Primary contact. Set to null to fall back to LinkedIn everywhere. */
  email: string | null;
  /** The résumé, served from /public. Recruiters see this filename when they download it. */
  resume: { href: string; fileName: string };
  /** Canonical origin for metadata, sitemap and Open Graph. See resolveSiteUrl below. */
  siteUrl: string;
  /** What you're working on now: one sentence, plus the stack as separate tags. */
  currently: { text: string; stack: string[] };
  intro: string;
  description: string;
  socials: Social[];
}

/**
 * The deployed origin. Set NEXT_PUBLIC_SITE_URL in the host's build settings once
 * the domain is decided (e.g. https://adityasoni.dev). Until then, the platform's own
 * default URL is used when it can be derived at build time:
 *  - Cloudflare Pages exposes CF_PAGES_URL (the deployment's *.pages.dev URL);
 *  - AWS Amplify exposes AWS_APP_ID and AWS_BRANCH (https://<branch>.<app-id>.amplifyapp.com).
 * TODO: set NEXT_PUBLIC_SITE_URL to the final domain.
 */
function resolveSiteUrl(): string {
  const env = process.env;
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.CF_PAGES_URL) return env.CF_PAGES_URL;
  if (env.AWS_APP_ID && env.AWS_BRANCH) return `https://${env.AWS_BRANCH}.${env.AWS_APP_ID}.amplifyapp.com`;
  return "http://localhost:3000";
}

export const profile: Profile = {
  name: "Aditya Kumar Soni",
  firstName: "Aditya",
  monogram: "AKS",
  headline: "Full-stack & AI engineer",
  role: "Software Development Intern",
  company: "Fluvina",
  location: "Gwalior, India",
  identities: ["Full-stack software engineer", "LLM application engineer", "Shipping healthcare software"],
  status: { label: "Open to software & AI engineering roles", open: true },
  email: "soniadityakumar651@gmail.com",
  resume: {
    href: "/Aditya-Kumar-Soni-Resume.pdf",
    fileName: "Aditya-Kumar-Soni-Resume.pdf",
  },
  siteUrl: resolveSiteUrl(),
  currently: {
    text: "Building a multi-tenant US dental EHR at Fluvina, with voice-driven perio charting, AI SOAP notes and Fidara Health claims integration.",
    stack: ["React", "TypeScript", "FastAPI", "PostgreSQL"],
  },
  intro:
    "I'm Aditya, a full-stack engineer. At Fluvina I build MobiHealth, a production healthcare platform: React and TypeScript on the front end, FastAPI and PostgreSQL behind it, and LLM features like voice-to-SOAP clinical notes.",
  description:
    "Aditya Kumar Soni, full-stack & AI engineer in India. Builds a production healthcare platform with React, TypeScript, FastAPI, PostgreSQL and LLM features.",
  socials: [
    {
      id: "github",
      label: "GitHub",
      handle: "Adityaz23",
      href: "https://github.com/Adityaz23",
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      handle: "aditya-soni",
      href: "https://www.linkedin.com/in/aditya-soni-83225a22b/",
    },
    {
      id: "codeberg",
      label: "Codeberg",
      handle: "AdizCode",
      href: "https://codeberg.org/AdizCode",
    },
  ],
};

export const social = (id: SocialId) =>
  profile.socials.find((s) => s.id === id) as Social;
