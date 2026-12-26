import type { ShotName } from "@/components/scene/shots";

const GH = "https://github.com/Anas-Abdul-El";
const V1 = `${GH}/acadPath-backend/blob/main`;
const V2 = `${GH}/acadpath-v2/blob/main/backend`;
const BOOKS = `${GH}/books-store-with-caching/blob/main`;
const VENDOR = `${GH}/Multi-Vendor-Order-api/blob/main`;

export interface Decision {
  title: string;
  text: string;
  source: { label: string; href: string };
}

export interface Project {
  slug: "acadpath" | "v2" | "bookstore" | "vendor";
  name: string;
  /** Lines of the opening title. */
  title: string[];
  summary: string;
  shots: { open: ShotName; body: ShotName };
  problem: string;
  solution: string;
  /** What a request passes through, in order. */
  path: { name: string; note: string }[];
  decisions: Decision[];
  challenge: { title: string; text: string };
  tech: string[];
  links: { label: string; href: string }[];
}

export const projects: Project[] = [
  {
    slug: "acadpath",
    name: "AcadPath",
    title: ["A browser", "inside a browser"],
    summary:
      "AcadPath plans a university degree. It starts from the student’s transcript, and the way it gets hold of one is the most unusual thing I’ve built. My senior project.",
    shots: { open: "acadpath", body: "acadpathBody" },
    problem:
      "A transcript sits behind each university’s own portal and login. Collecting students’ portal passwords would create a bigger problem than the one being solved.",
    solution:
      "The server opens the portal in its own Chromium and streams the picture to the student, who signs in as usual. When the transcript appears on screen, AcadPath recognises it and reads the page.",
    path: [
      { name: "Student", note: "clicks and types on a live picture" },
      { name: "WebSocket", note: "opened with a single-use ticket" },
      { name: "Express", note: "one session per student" },
      { name: "Chromium", note: "an isolated context for each student" },
      { name: "Portal", note: "the only site it may visit" },
    ],
    decisions: [
      {
        title: "The password is never read",
        text: "Keystrokes go straight to the remote page. Nothing in the session reads or stores them.",
        source: { label: "session.ts", href: `${V1}/src/libs/portal/session.ts` },
      },
      {
        title: "A ticket, not a token, opens the socket",
        text: "Browsers can’t send an auth header with a WebSocket, and a token in a URL can end up in logs. An authenticated request hands out a random ticket that works once, for one minute.",
        source: { label: "socket.ts", href: `${V1}/src/libs/portal/socket.ts` },
      },
      {
        title: "A replayed refresh token ends the session",
        text: "Each refresh swaps the stored hash only if it still matches the old one. A token that was already swapped out means someone is reusing it, so the whole session is closed.",
        source: { label: "refresh-token.service.ts", href: `${V1}/src/services/auth/refresh-token.service.ts` },
      },
      {
        title: "The model reads, the code decides",
        text: "In what-if planning, AI only turns a sentence into a validated request. Prerequisites, credit limits and offered terms are worked out by an ordinary scheduler.",
        source: { label: "scheduler.ts", href: `${V1}/src/services/me/what-if/scheduler.ts` },
      },
    ],
    challenge: {
      title: "Someone else drives a browser on my server",
      text: "Left open, a student could point it at the database or the cloud metadata address and read the answer on screen. So pages may only navigate within the university’s domains, and every request is refused if its host resolves to a private address. Sessions are capped, and close when nobody is watching.",
    },
    tech: ["Express 5", "TypeScript", "PostgreSQL", "Prisma", "Playwright", "WebSockets", "Zod", "OpenRouter", "React", "Docker"],
    links: [
      { label: "Open AcadPath", href: "https://acad-path-frontend.vercel.app" },
      { label: "Backend code", href: `${GH}/acadPath-backend` },
      { label: "Frontend code", href: `${GH}/acadPath-frontend` },
    ],
  },
  {
    slug: "v2",
    name: "AcadPath v2",
    title: ["Never trust", "an address"],
    summary:
      "The same product rebuilt on NestJS and Next.js, with slow work moved into queues and tests around the risky parts. Still in progress.",
    shots: { open: "v2", body: "v2Body" },
    problem:
      "To find a major’s courses, AI suggests web pages and the server fetches them. That means the server visits addresses that no person chose.",
    solution:
      "One guarded fetch function handles every outside URL. The extraction runs in a background job, so the student’s request returns at once.",
    path: [
      { name: "Request", note: "returns as soon as the job is queued" },
      { name: "BullMQ", note: "one job per major" },
      { name: "Model", note: "suggests source pages" },
      { name: "Guarded fetch", note: "checks each address" },
      { name: "PostgreSQL", note: "courses and their sources" },
    ],
    decisions: [
      {
        title: "Check the address the socket will use",
        text: "Resolving a name first and fetching later leaves a gap in which DNS can change its answer. Here the check runs inside the connection’s own lookup, so there is no gap.",
        source: { label: "safe-fetch.ts", href: `${V2}/src/web/safe-fetch.ts` },
      },
      {
        title: "Asking twice does the work once",
        text: "The job id is the major’s id. A second request while one is waiting changes nothing.",
        source: { label: "catalog.queue.ts", href: `${V2}/src/catalog/catalog.queue.ts` },
      },
      {
        title: "Some failures shouldn’t be retried",
        text: "If the AI provider is down, the job tries again after 30 and 60 seconds. If a file can’t be read, trying again won’t help, so it stops and tells the student why.",
        source: { label: "catalog.processor.ts", href: `${V2}/src/catalog/catalog.processor.ts` },
      },
    ],
    challenge: {
      title: "One address, many spellings",
      text: "An internal IPv4 address can hide inside an IPv6 one and slip past a simple blocklist. The policy unwraps those forms and judges the address inside. Unit tests and end-to-end tests run on every pull request.",
    },
    tech: ["NestJS", "TypeScript", "PostgreSQL", "Prisma", "BullMQ", "Redis", "Vitest", "Docker Compose", "GitHub Actions", "Next.js"],
    links: [{ label: "Code", href: `${GH}/acadpath-v2` }],
  },
  {
    slug: "bookstore",
    name: "Bookstore API",
    title: ["All of it,", "or none of it"],
    summary:
      "A REST API for a bookstore, built to practise strict layers, caching and background jobs. Checkout is the centre of it.",
    shots: { open: "bookstore", body: "bookstoreBody" },
    problem:
      "Checkout touches the order, its items, the stock and the cart. If it stops halfway, the shop is left with an order that has no items, or stock that vanished without a sale.",
    solution:
      "Everything happens in one database transaction. The client sends only a delivery address. Items, quantities and prices are read again on the server.",
    path: [
      { name: "Route", note: "checks the token and validates input" },
      { name: "Controller", note: "translates HTTP" },
      { name: "Service", note: "rules, cache and queues" },
      { name: "Repository", note: "the only layer that knows Prisma" },
      { name: "PostgreSQL", note: "commits or rolls back" },
    ],
    decisions: [
      {
        title: "The repository reports, the service decides",
        text: "The checkout returns a named result such as “out of stock” instead of throwing. Only the service turns that into an HTTP status.",
        source: { label: "order.repo.ts", href: `${BOOKS}/src/repo/order.repo.ts` },
      },
      {
        title: "Cached reads, cleared on write",
        text: "Reads check Redis before PostgreSQL. Changing a cart or an order drops its cached entries, so the next read comes from the database.",
        source: { label: "clearCache.ts", href: `${BOOKS}/src/utils/clearCache.ts` },
      },
      {
        title: "Email never holds up a request",
        text: "Messages go to a queue and a worker sends them, with up to five attempts and a longer wait after each.",
        source: { label: "email.job.ts", href: `${BOOKS}/src/jobs/email.job.ts` },
      },
    ],
    challenge: {
      title: "What a transaction doesn’t solve",
      text: "All-or-nothing is not the same as one-at-a-time. Two people buying the last copy together can both pass the stock check, because it reads first and writes later. Closing that gap needs a conditional update or a row lock, which this version doesn’t have.",
    },
    tech: ["Express 5", "TypeScript", "PostgreSQL", "Prisma", "Redis", "BullMQ", "Zod", "Docker Compose"],
    links: [{ label: "Code", href: `${GH}/books-store-with-caching` }],
  },
  {
    slug: "vendor",
    name: "Multi-Vendor Order API",
    title: ["One order,", "many shops"],
    summary:
      "A small API with one interesting problem: a customer pays once, and several stores each need their own order.",
    shots: { open: "vendor", body: "vendorBody" },
    problem:
      "A cart can hold products from several stores. The customer wants one total. Each store should see only its part.",
    solution:
      "One master order holds the customer and the money. It splits into a sub-order per store, each with its own status, all written in a single transaction.",
    path: [
      { name: "Validate", note: "Zod checks the body" },
      { name: "Load products", note: "active ones only" },
      { name: "Check stores", note: "each product must belong to its store" },
      { name: "Master order", note: "totals and fees" },
      { name: "Sub-orders", note: "one per store" },
    ],
    decisions: [
      {
        title: "Prices are copied, not referenced",
        text: "Each line keeps the unit price from the moment of checkout, so a later price change can’t rewrite an old order.",
        source: { label: "order.service.ts", href: `${VENDOR}/src/modules/orders/order.service.ts` },
      },
      {
        title: "Serializable isolation",
        text: "The strictest level PostgreSQL offers: overlapping orders must behave as if they ran one after another, or one of them fails.",
        source: { label: "order.service.ts", href: `${VENDOR}/src/modules/orders/order.service.ts` },
      },
    ],
    challenge: {
      title: "A mistake, documented",
      text: "Creating an order is registered as a GET route. It should be a POST, and the project’s own documentation says so.",
    },
    tech: ["Express 5", "TypeScript", "PostgreSQL", "Prisma", "Zod"],
    links: [{ label: "Code", href: `${GH}/Multi-Vendor-Order-api` }],
  },
];

export const alsoBuilt = [
  { name: "BookNest", text: "A Next.js bookstore app", href: "https://book-nest-mu-ten.vercel.app" },
  { name: "SunSize", text: "A Flutter calculator for home solar systems", href: `${GH}/sunsize` },
  { name: "CLI portfolio", text: "An earlier portfolio you use by typing", href: "https://cli-portfolio-9lsd.vercel.app/" },
];
