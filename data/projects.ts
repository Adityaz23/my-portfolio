import { draft, type Copy } from "./types";

/* ------------------------------------------------------------------ */
/* Categories — these drive the three tabs in Selected Work.           */
/* ------------------------------------------------------------------ */

export type CategoryId = "software" | "ai" | "ai-infra" | "data";

export interface Category {
  id: CategoryId;
  label: string;
  /** Used in the hero index and on cards. */
  short: string;
  blurb: string;
  /** false hides the tab, its hero index line and its projects. Nothing is deleted. */
  visible: boolean;
}

export const categories: Category[] = [
  {
    id: "software",
    label: "Software Development",
    short: "Software",
    blurb:
      "Full-stack applications: interfaces, APIs, validation, databases and the plumbing between them.",
    visible: true,
  },
  {
    id: "ai",
    label: "LLM Engineering",
    short: "LLM",
    blurb:
      "Retrieval pipelines, embeddings and model integrations — LLMs treated as one component in a larger system.",
    visible: true,
  },
  {
    id: "ai-infra",
    label: "AI Infrastructure",
    short: "AI infra",
    blurb:
      "The layer under LLM features: retrieval, routing, failover, and the human checks that keep output safe to ship.",
    visible: true,
  },
  {
    id: "data",
    label: "Data Science / Analytics",
    short: "Data",
    blurb:
      "SQL, Python and exploratory analysis. This shelf is being filled as I work through real datasets.",
    // Hidden for now. Set to true to bring the tab, its hero line and its slots back.
    visible: false,
  },
];

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export type ProjectStatus = "built" | "in-progress" | "planned";

export const statusLabel: Record<ProjectStatus, string> = {
  built: "Built",
  "in-progress": "In development",
  planned: "Planned",
};

/** One stage of the architecture shown on the project's plate. */
export interface PipelineStep {
  stage: string;
  tool: string;
}

export interface CaseStudySection {
  id:
    | "problem"
    | "motivation"
    | "architecture"
    | "implementation"
    | "challenges"
    | "solutions"
    | "results"
    | "learned";
  title: string;
  /** Paragraphs. Strings starting with "- " render as list items. */
  body: Copy[];
}

export interface Project {
  slug: string;
  title: string;
  category: CategoryId;
  summary: string;
  status: ProjectStatus;
  year: string | null;
  stack: string[];
  /** null = repository link not confirmed yet; the UI says so instead of linking. */
  repo: string | null;
  demo: string | null;
  /** Optional screenshot in /public/projects. Without it, the architecture plate is shown. */
  image?: { src: string; alt: string; width: number; height: number };
  pipeline: PipelineStep[];
  /** Placeholder slots render as reserved spaces and have no case-study page. */
  placeholder?: boolean;
  caseStudy: CaseStudySection[];
}

/** Case-study outline, in reading order. */
const section = (
  id: CaseStudySection["id"],
  body: Copy[],
): CaseStudySection => ({ id, title: sectionTitles[id], body });

export const sectionTitles: Record<CaseStudySection["id"], string> = {
  problem: "The problem",
  motivation: "Why I built it",
  architecture: "Architecture & decisions",
  implementation: "Implementation",
  challenges: "What was hard",
  solutions: "How I solved it",
  results: "Results",
  learned: "What I learned",
};

export const projects: Project[] = [
  /* ------------------------- LLM Engineering ------------------------ */
  {
    slug: "video-transcriber",
    title: "Video Transcriber",
    category: "ai",
    summary:
      "Turns a video into a transcript you can question. Long audio is chunked and transcribed — including Hinglish — then indexed for retrieval-augmented answers.",
    status: "built",
    year: null, // TODO: add the year
    stack: ["Python", "Faster-Whisper", "Sarvam API", "yt-dlp", "pydub", "ChromaDB", "Groq"],
    repo: "https://github.com/Adityaz23/Video-Transcriber",
    demo: "https://video-transcribe.streamlit.app/",
    pipeline: [
      { stage: "Fetch", tool: "yt-dlp" },
      { stage: "Chunk audio", tool: "pydub" },
      { stage: "Transcribe", tool: "Faster-Whisper · Sarvam" },
      { stage: "Index", tool: "ChromaDB" },
      { stage: "Answer", tool: "Groq LLM" },
    ],
    caseStudy: [
      section("problem", [
        "Finding one moment in a long video usually means scrubbing through the timeline. A lot of Indian content also switches between Hindi and English mid-sentence, so a transcription step tuned only for English isn't enough.",
      ]),
      section("motivation", [
        draft("Why did you build this? What were you trying to watch, search or learn from?"),
      ]),
      section("architecture", [
        "The project is a linear pipeline, and each stage hands a simpler artefact to the next:",
        "- yt-dlp downloads the source and extracts its audio.",
        "- pydub splits the audio into chunks, so long recordings are transcribed piece by piece rather than in a single pass.",
        "- Faster-Whisper transcribes each chunk; Hinglish audio is routed to the Sarvam API instead.",
        "- The transcript is embedded and stored in ChromaDB.",
        "- A question retrieves the most relevant transcript passages, and a Groq-hosted LLM answers using only that context.",
        draft("Add the key decisions: chunk size and why, which Whisper model size, how Hinglish is detected or selected, which Groq model."),
      ]),
      section("implementation", [
        draft("Walk through one request end to end. Mention anything non-obvious: how chunks map back to timestamps, how many passages are retrieved, prompt structure."),
      ]),
      section("challenges", [draft("What broke, was slow, or gave bad answers?")]),
      section("solutions", [draft("How did you fix each of those?")]),
      section("results", [
        draft("Only add numbers you measured — e.g. transcription time for a 1-hour video, or answer quality on a set of test questions."),
      ]),
      section("learned", [draft("What would you do differently next time?")]),
    ],
  },
  {
    slug: "books",
    title: "Books",
    category: "ai",
    summary:
      "Semantic search over a book collection: queries and books are compared as embeddings, results come from ChromaDB, and an LLM layer runs on Groq behind a Gradio interface.",
    status: "built",
    year: null, // TODO
    stack: ["Python", "Gradio", "ChromaDB", "Hugging Face embeddings", "Groq"],
    repo: "https://github.com/Adityaz23/books-recommendation",
    demo: "https://huggingface.co/spaces/Adityaz23/book-recommendation",
    pipeline: [
      { stage: "Book data", tool: "6,144 books" },
      { stage: "Embed", tool: "Hugging Face" },
      { stage: "Store & search", tool: "ChromaDB" },
      { stage: "Respond", tool: "Groq LLM" },
      { stage: "Interface", tool: "Gradio" },
    ],
    caseStudy: [
      section("problem", [
        "Keyword search only finds books that share your exact words. Searching by meaning lets a description of what you want match books that describe it differently.",
      ]),
      section("motivation", [draft("Why books? What did you want to be able to ask?")]),
      section("architecture", [
        "- Book records are converted to vectors with a Hugging Face embedding model.",
        "- Vectors are stored in ChromaDB, which handles similarity search.",
        "- A Groq-hosted LLM works with the retrieved results.",
        "- Gradio provides the interface, which keeps the project in a single Python codebase.",
        draft("Name the dataset, the embedding model, and exactly what the LLM does with results (re-rank, summarise, explain?)."),
      ]),
      section("implementation", [draft("Describe how text for each book is prepared before embedding, and how a query flows through.")]),
      section("challenges", [draft("What was hard?")]),
      section("solutions", [draft("How did you solve it?")]),
      section("results", [
        "- Natural-language search over 6,144 books, with category and mood filters.",
        "- 1,857 uncategorised books labelled with a zero-shot classifier that scored 78% accuracy on a 600-book test set.",
      ]),
      section("learned", [draft("What did this teach you about retrieval?")]),
    ],
  },

  /* ------------------------ AI Infrastructure ----------------------- */
  {
    slug: "policy-search",
    title: "Policy Search",
    category: "ai-infra",
    summary:
      "Retrieval-augmented answers over long policy documents. Keyword and vector search run side by side, their rankings are fused and reranked, and every answer cites its sources — or declines.",
    status: "in-progress", // TODO: confirm status (built / in-progress / planned)
    year: null, // TODO: add the year
    stack: [], // TODO: add the stack you used (parser, embedding model, vector store, full-text index, reranker, LLM)
    repo: null, // TODO: add the repository link
    demo: null, // TODO: add a demo link if there is one
    pipeline: [
      { stage: "Query rewrite", tool: "Clean & expand" },
      { stage: "Hybrid retrieval", tool: "BM25 + dense vector" },
      { stage: "Fuse rankings", tool: "Reciprocal rank fusion" },
      { stage: "Rerank", tool: "Cross-encoder" },
      { stage: "Answer", tool: "LLM with citations" },
    ],
    caseStudy: [
      section("problem", [
        "Policy documents are long, numbered and full of defined terms. A question like “what does clause 4.2 say about refunds?” needs the exact clause, not a passage that merely sounds similar, and an answer nobody can trace back to the source isn't one you can act on.",
      ]),
      section("motivation", [draft("Why did you build this? Which documents, and who needed the answers?")]),
      section("architecture", [
        "Query path:",
        "- The user's question is rewritten into a cleaner search query.",
        "- Hybrid retrieval runs two searches at once: BM25 keyword search and dense vector search.",
        "- Reciprocal rank fusion merges the two ranked lists into one.",
        "- A cross-encoder reranks the merged candidates against the question.",
        "- An LLM answers from the top passages and cites each one it used.",
        "Ingestion path:",
        "- Documents are parsed, then split into chunks that follow the document's own sections.",
        "- Each chunk is embedded and written to both a vector index and a full-text index.",
        "Key decisions:",
        "- Keyword search catches what vector search misses: exact terms such as clause numbers and defined terms.",
        "- Reciprocal rank fusion merges the two rankings by position, so the scores from BM25 and the vector index never need to be normalised against each other.",
        "- Chunks follow the document's sections instead of a fixed token count, so a clause is never split from its heading.",
        "- Every answer cites its sources. If no passage passes a relevance threshold, the system declines to answer instead of guessing.",
      ]),
      section("implementation", [
        draft("Walk through one query end to end: how the rewrite works, how many candidates each search returns, the RRF constant, the relevance threshold and how you picked it."),
      ]),
      section("challenges", [draft("What was hard? e.g. parsing tables or numbered lists, tuning the threshold, citation accuracy.")]),
      section("solutions", [draft("How did you solve each of those?")]),
      section("results", [draft("Only add numbers you measured — e.g. retrieval hit rate on a test set, or how often it correctly declined.")]),
      section("learned", [draft("What did this teach you about retrieval?")]),
    ],
  },
  {
    slug: "llm-gateway",
    title: "LLM Gateway",
    category: "ai-infra",
    summary:
      "One API in front of several model providers. Requests are routed by cost, latency and capability, and fail over to a second provider on timeouts, rate limits and server errors.",
    status: "in-progress", // TODO: confirm status (built / in-progress / planned)
    year: null, // TODO: add the year
    stack: [], // TODO: add the stack you used (language/framework, providers, store for limits and usage logs)
    repo: null, // TODO: add the repository link
    demo: null, // TODO: add a demo link if there is one
    pipeline: [
      { stage: "Client", tool: "One unified API" },
      { stage: "Gateway", tool: "Auth · rate limits" },
      { stage: "Router", tool: "Cost · latency · capability" },
      { stage: "Primary provider", tool: "First choice" },
      { stage: "Fallback provider", tool: "On timeout · 429 · 5xx" },
      { stage: "Normalise & log", tool: "One schema · usage" },
    ],
    caseStudy: [
      section("problem", [
        "Every model provider has its own API, its own limits and its own outages. An application that calls one provider directly inherits all of them: a rate limit or a bad hour at the provider becomes a bad hour for the product.",
      ]),
      section("motivation", [draft("Why did you build this? What was calling the models, and what went wrong without it?")]),
      section("architecture", [
        "- Clients call one unified API, whatever model ends up serving the request.",
        "- The gateway authenticates the caller and applies rate limits.",
        "- A router picks a provider based on cost, latency and the capability the request needs.",
        "- The request goes to the primary provider. On a timeout, a 429 or a 5xx it moves to a fallback provider.",
        "- A normaliser converts every provider's response into one schema, and usage is logged per request.",
        "Key decisions:",
        "- Each provider has its own circuit breaker, so a provider that keeps failing is skipped for a while instead of being retried on every request.",
        "- Retries draw from a budget, so a provider outage can't turn into a retry storm that makes things worse.",
        "- A streaming request falls back only before the first token. Once tokens have reached the client, switching providers would splice two different answers together.",
        "- Every provider's response is mapped to one schema, so clients never branch on which provider answered.",
      ]),
      section("implementation", [
        draft("Walk through one request end to end: how the router scores providers, the circuit-breaker thresholds, how the retry budget is sized, what is logged."),
      ]),
      section("challenges", [draft("What was hard? e.g. differences between providers' streaming formats, error codes, token counting.")]),
      section("solutions", [draft("How did you solve each of those?")]),
      section("results", [draft("Only add numbers you measured — e.g. fallback rate, added latency, cost difference.")]),
      section("learned", [draft("What would you do differently next time?")]),
    ],
  },
  {
    slug: "reply-agent",
    title: "Reply Agent",
    category: "ai-infra",
    summary:
      "Drafts replies to inbound messages with an LLM, then waits for a person. Nothing is sent until a reviewer approves, edits or rejects the draft, and every edit is kept as feedback.",
    status: "in-progress", // TODO: confirm status (built / in-progress / planned)
    year: null, // TODO: add the year
    stack: [], // TODO: add the stack you used (classifier, LLM, knowledge-base store, review UI, sending channel)
    repo: null, // TODO: add the repository link
    demo: null, // TODO: add a demo link if there is one
    pipeline: [
      { stage: "Inbound message", tool: "Received" },
      { stage: "Classify", tool: "Intent · priority" },
      { stage: "Context lookup", tool: "History + knowledge base" },
      { stage: "Draft reply", tool: "LLM" },
      { stage: "Human approval", tool: "Approve · edit · reject" },
      { stage: "Send", tool: "Idempotent · logged" },
    ],
    caseStudy: [
      section("problem", [
        "An LLM can draft a reasonable reply in seconds, but a wrong reply sent to a customer can't be taken back. The useful version of a reply agent saves the writing time without ever letting the model talk to anyone on its own.",
      ]),
      section("motivation", [draft("Why did you build this? Which inbox or channel, and who reviews the drafts?")]),
      section("architecture", [
        "- An inbound message is classified by intent and priority.",
        "- The agent looks up context: the conversation history and the knowledge base.",
        "- An LLM drafts a reply from that context.",
        "- A person approves, edits or rejects the draft.",
        "- Only an approved reply is sent. Sending is idempotent and logged.",
        "Key decisions:",
        "- The agent has no way to send anything itself. Sending is reachable only from the approval step.",
        "- When a reviewer edits a draft, the edit is stored next to the original as feedback, so you can see what the model got wrong.",
        "- Sending is idempotent, so approving the same draft twice can't send it twice.",
      ]),
      section("implementation", [
        draft("Walk through one message end to end: the classification labels, how context is retrieved, the prompt structure, how idempotency is enforced (e.g. a key per draft)."),
      ]),
      section("challenges", [draft("What was hard?")]),
      section("solutions", [draft("How did you solve each of those?")]),
      section("results", [draft("Only add numbers you measured — e.g. share of drafts approved without edits, time saved per reply.")]),
      section("learned", [draft("What did reviewer edits teach you about the model's drafts?")]),
    ],
  },
  /* ---------------------------- Software ---------------------------- */
  {
    slug: "realtime-chat",
    title: "Realtime Chat",
    category: "software",
    summary:
      "A full-stack chat application with a TypeScript API on Bun and Express, request validation with Zod, structured logging with Winston, and PostgreSQL for persistence.",
    status: "built", // TODO: confirm
    year: null,
    stack: ["TypeScript", "Next.js", "Bun", "Express", "PostgreSQL", "Zod", "Winston"],
    repo: null, // TODO: add the confirmed repository URL
    demo: null,
    pipeline: [
      { stage: "Client", tool: "Next.js" },
      { stage: "REST API", tool: "Express on Bun" },
      { stage: "Validate", tool: "Zod" },
      { stage: "Persist", tool: "PostgreSQL" },
      { stage: "Observe", tool: "Winston" },
    ],
    caseStudy: [
      section("problem", [
        "Chat looks simple and isn't: messages have to arrive in order, survive reloads and reject malformed input — all while the interface stays responsive.",
      ]),
      section("motivation", [draft("Why a chat app? What did you want to learn by building it?")]),
      section("architecture", [
        "- A Next.js frontend talks to a REST API written in TypeScript, running on Bun with Express.",
        "- Zod schemas validate request bodies at the API boundary, so handlers only receive data in the expected shape.",
        "- PostgreSQL stores users, conversations and messages.",
        "- Winston writes structured logs for the API.",
        draft("How are messages delivered in real time — WebSockets, Socket.IO, polling, SSE? Add the schema design and auth approach."),
      ]),
      section("implementation", [draft("Walk through sending one message from the input box to another user's screen.")]),
      section("challenges", [draft("What was hard?")]),
      section("solutions", [draft("How did you solve it?")]),
      section("results", [draft("Only verified results.")]),
      section("learned", [draft("What did you learn?")]),
    ],
  },
  {
    slug: "doctor-receptionist",
    title: "Doctor & Receptionist App",
    category: "software",
    summary:
      "A healthcare application with separate doctor and receptionist workflows. The frontend is built; the NestJS backend is being implemented now.",
    status: "in-progress",
    year: null,
    stack: ["NestJS", "TypeScript"], // TODO: add the frontend stack and database
    repo: null, // TODO
    demo: null,
    pipeline: [
      { stage: "Receptionist view", tool: "Frontend · built" },
      { stage: "Doctor view", tool: "Frontend · built" },
      { stage: "API", tool: "NestJS · in progress" },
      // Add a { stage: "Data", tool: "<database>" } step once it's decided.
    ],
    caseStudy: [
      section("problem", [
        "Front-desk staff and doctors need different views of the same patients and appointments. The application separates those roles instead of giving everyone one crowded screen.",
      ]),
      section("motivation", [draft("Who is this for, and why did you start it?")]),
      section("architecture", [
        "- The frontend for both roles is complete.",
        "- The backend is being written in NestJS, whose module structure maps naturally onto separate domains such as appointments and patients.",
        draft("Add your module list, database, and how roles and permissions are enforced."),
      ]),
      section("implementation", [draft("Update as the backend progresses.")]),
      section("challenges", [draft("What's been hard so far?")]),
      section("solutions", [draft("How are you approaching it?")]),
      section("results", [draft("Only once there's something verified to report.")]),
      section("learned", [draft("What has NestJS taught you so far?")]),
    ],
  },

  /* ------------------------------ Data ------------------------------ */
  // Placeholder slots. Replace one with a real project by removing
  // `placeholder: true` and filling in the fields — no fabricated datasets.
  {
    slug: "sql-analysis",
    title: "SQL analysis",
    category: "data",
    summary: "Reserved for a SQL project: a real dataset, the questions asked of it, and the queries that answered them.",
    status: "planned",
    year: null,
    stack: ["SQL", "PostgreSQL"],
    repo: null,
    demo: null,
    pipeline: [],
    placeholder: true,
    caseStudy: [],
  },
  {
    slug: "exploratory-analysis",
    title: "Exploratory data analysis",
    category: "data",
    summary: "Reserved for a Python EDA notebook: cleaning, distributions, and the findings worth reporting.",
    status: "planned",
    year: null,
    stack: ["Python", "Pandas", "NumPy"],
    repo: null,
    demo: null,
    pipeline: [],
    placeholder: true,
    caseStudy: [],
  },
  {
    slug: "dashboard",
    title: "Dashboard & statistics",
    category: "data",
    summary: "Reserved for a dashboard or statistical study that turns analysis into something a reader can act on.",
    status: "planned",
    year: null,
    stack: ["Python", "Data visualisation", "Statistics"],
    repo: null,
    demo: null,
    pipeline: [],
    placeholder: true,
    caseStudy: [],
  },
];

export const visibleCategories = categories.filter((c) => c.visible);

const isVisibleCategory = (id: CategoryId) => visibleCategories.some((c) => c.id === id);

/** Real projects in visible categories: these get cards, case-study pages and sitemap entries. */
export const publishedProjects = projects.filter((p) => !p.placeholder && isVisibleCategory(p.category));

/** Everything the Work section may show, including reserved slots, in visible categories only. */
export const visibleProjects = projects.filter((p) => isVisibleCategory(p.category));

export const getProject = (slug: string) => publishedProjects.find((p) => p.slug === slug);

export const projectsIn = (category: CategoryId) =>
  projects.filter((p) => p.category === category);
