import type { Project } from "./projects";

type Slug = Project["slug"];

export interface Tool {
  name: string;
  /** Projects on this page that use it, checked against their package files. */
  usedIn: Slug[];
}

const all: Slug[] = ["acadpath", "v2", "bookstore", "vendor"];

export const stack: { group: string; tools: Tool[] }[] = [
  {
    group: "Backend",
    tools: [
      { name: "Node.js", usedIn: all },
      { name: "TypeScript", usedIn: all },
      { name: "Express", usedIn: ["acadpath", "bookstore", "vendor"] },
      { name: "NestJS", usedIn: ["v2"] },
      { name: "Zod", usedIn: ["acadpath", "bookstore", "vendor"] },
      { name: "BullMQ", usedIn: ["v2", "bookstore"] },
      { name: "WebSockets", usedIn: ["acadpath", "v2"] },
      { name: "JWT", usedIn: ["acadpath", "v2", "bookstore"] },
    ],
  },
  {
    group: "Databases",
    tools: [
      { name: "PostgreSQL", usedIn: all },
      { name: "Prisma", usedIn: all },
      { name: "Redis", usedIn: ["v2", "bookstore"] },
    ],
  },
  {
    group: "Frontend",
    tools: [
      { name: "React", usedIn: ["acadpath", "v2"] },
      { name: "Next.js", usedIn: ["v2"] },
      { name: "Tailwind CSS", usedIn: ["acadpath", "v2"] },
      { name: "TanStack Query", usedIn: ["acadpath"] },
      { name: "Redux Toolkit", usedIn: ["acadpath"] },
    ],
  },
  {
    group: "Infrastructure and tools",
    tools: [
      { name: "Docker", usedIn: ["acadpath", "v2", "bookstore"] },
      { name: "GitHub Actions", usedIn: ["v2"] },
      { name: "Playwright", usedIn: ["acadpath", "v2"] },
      { name: "Vitest", usedIn: ["acadpath", "v2"] },
      { name: "S3 storage", usedIn: ["acadpath", "v2"] },
    ],
  },
  {
    group: "AI integration",
    tools: [
      { name: "OpenRouter", usedIn: ["acadpath", "v2"] },
      { name: "Tool calling", usedIn: ["acadpath"] },
      { name: "Validated JSON output", usedIn: ["acadpath", "v2"] },
      { name: "Document extraction", usedIn: ["acadpath", "v2"] },
    ],
  },
];
