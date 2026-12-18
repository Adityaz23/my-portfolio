import type { Copy } from "./types";

export interface TimelineEntry {
  period: Copy;
  title: string;
  org: string;
  /** A short paragraph… */
  body?: Copy;
  /** …or 2–3 tight bullets (action verb + what + tech). */
  points?: string[];
  current?: boolean;
  /** Entire entry is a placeholder: shown in dev only. */
  draftEntry?: boolean;
}

/** Newest first. Keep it in step with the résumé — recruiters cross-check. */
export const timeline: TimelineEntry[] = [
  {
    period: "Oct 2026 – Present",
    title: "Software Development Intern",
    org: "Fluvina · MobiHealth",
    points: [
      "Building a multi-tenant US dental EHR in React, TypeScript, FastAPI and PostgreSQL, including consent tracking and periodontal charting; production deploys from my branch.",
      "Built AI SOAP notes on the OpenAI API that turn clinician dictation into structured notes; now extending voice input to hands-free perio charting.",
      "Delivered the first two phases of claims and billing; now integrating Fidara Health's claims engine through APIs and HTTPS webhooks.",
    ],
    current: true,
  },
  {
    period: "Dec 2025 – Mar 2026",
    title: "Teaching Assistant, Backend Node.js",
    org: "PS Softech",
    body: "Led Node.js training for 400+ developers on REST APIs, database design, async programming and error handling; ran code reviews and taught Docker and CI/CD with GitHub Actions.",
  },
  {
    period: "Aug – Oct 2025",
    title: "Web Developer Intern",
    org: "Indo-German Express",
    body: "Reduced page-load failures by 20% by fixing API response handling and frontend rendering defects; built 3+ full-stack features connecting React to REST APIs, including OAuth login and unit tests.",
  },
  {
    period: "Ongoing",
    title: "Independent projects",
    org: "Self-directed",
    body: "Video Transcriber and Books on the LLM side; a realtime chat app and a doctor–receptionist app on the full-stack side. AI infrastructure work is next.",
  },
  {
    period: "2021 – 2025",
    title: "B.Tech, Computer Science & Engineering",
    org: "ITM University, Gwalior",
    body: "CGPA 7.89. Placed 8th of 65+ teams at Smart India Hackathon with a working prototype built in 36 hours.",
  },
];

export const principles: { title: string; body: string }[] = [
  {
    title: "Validate at the boundary",
    body: "Requests are checked against a schema before business logic sees them — Zod on the chat app's Express routes. Bugs are cheaper at the edge.",
  },
  {
    title: "Logs that answer questions",
    body: "Structured logging from the first commit, Winston in the chat API. Debugging starts with knowing what actually happened.",
  },
  {
    title: "Retrieval before prompting",
    body: "In a RAG system, most bad answers start with bad context. Chunking and what gets retrieved deserve as much attention as the prompt.",
  },
  {
    title: "Small modules, clear seams",
    body: "Code split by responsibility so each part can change on its own — the reason the doctor–receptionist backend is organised as NestJS modules.",
  },
  {
    title: "Honest about scale",
    body: "My production work is at internship scale. I study system design deliberately — load, failure, data modelling — rather than claiming experience I don't have.",
  },
  {
    title: "Know where a number came from",
    body: "A metric is only useful if you understand how it was produced and what it leaves out. I'd rather quote fewer numbers and stand behind each one.",
  },
];
