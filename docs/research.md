# Project research

Source: public repositories of [Anas-Abdul-El](https://github.com/Anas-Abdul-El), read on 2026-12-26.
Every statement below was checked against source code, not only the README. In all listed
repositories Anas is the only commit author.

## Selected for the site

### AcadPath
- **What it is:** academic planning for university students. Transcript import, degree progress, study plan, what-if scenarios, AI advisor, quizzes, admin area. His senior project.
- **Repositories:** [backend](https://github.com/Anas-Abdul-El/acadPath-backend) (first commit 2026-11-07), [frontend](https://github.com/Anas-Abdul-El/acadPath-frontend) (2026-10-27)
- **Live:** https://acad-path-frontend.vercel.app
- **Stack:** Express 5, TypeScript, Prisma 7, PostgreSQL (Neon), Playwright, `ws`, Zod, S3 client, OpenRouter; React + Vite; Docker, Render, Vercel.
- **Architecture:** route → controller → service → repository.
- **Decisions worth telling:**
  - *Remote portal browser* (`src/libs/portal/session.ts`): one shared headless Chromium, one isolated context per student, JPEG screencast over WebSocket, clicks and keys replayed. The password is typed into the remote page and is not read or stored.
  - *Transcript detector* (`src/utils/transcriptDetector.ts`): additive score of independent signals, threshold 5, login form counts −5. Scoring is a pure function.
  - *WebSocket tickets*: single use, 60 s, so the access token never appears in a URL.
  - *Network guard* (`network-guard.ts`): navigation limited to portal hosts; private addresses blocked after DNS resolution.
  - *Limits*: 5 sessions by default, 10 min idle, 30 min hard cap.
  - *Refresh token rotation* (`refresh-token.service.ts`): a replayed token ends the session; rotation is a compare-and-swap on the stored hash.
  - *What-if* (`what-if/`): the model only turns a sentence into a validated intent. Ordinary code schedules the courses.

### AcadPath v2
- **What it is:** a rebuild on NestJS and Next.js. **In progress**; the README lists features still to port.
- **Repository:** https://github.com/Anas-Abdul-El/acadpath-v2
- **Stack:** NestJS 12, Next.js 16, Prisma, BullMQ/Redis, Vitest, Docker Compose, GitHub Actions.
- **Decisions worth telling:**
  - *SSRF-safe fetch* (`backend/src/web/safe-fetch.ts`): the address check runs inside the socket's DNS lookup, which closes the DNS-rebinding gap. Redirects re-checked at each hop, 5 MB counted by bytes, one deadline.
  - *Address policy* (`address-policy.ts`): unwraps IPv4-mapped and NAT64 IPv6 addresses and judges the embedded host.
  - *Queue* (`catalog.queue.ts`): job id = major id, so a repeated request is a no-op. Retries after 30 s and 60 s; permanent failures skip retries.
  - CI runs lint, unit tests, e2e tests and builds, then Docker images.

### Bookstore API
- **Repository:** https://github.com/Anas-Abdul-El/books-store-with-caching (2026-09-01 to 2026-10-07). No live demo.
- **Stack:** Express 5, TypeScript, Prisma 7, PostgreSQL, Redis, BullMQ, Zod, Docker Compose.
- **Decisions worth telling:** checkout re-reads cart, stock and prices inside one transaction; the client sends only an address. The repository returns a result object and the service picks the HTTP status. Cached reads with explicit invalidation on writes. Emails go through a queue (5 attempts, exponential backoff).
- **Do not claim:** that it prevents overselling under concurrency. Stock is checked and then decremented at the default isolation level, with no lock or conditional update.

### Multi-Vendor Order API
- **Repository:** https://github.com/Anas-Abdul-El/Multi-Vendor-Order-api (2026-09-01). Small, single-day project. No live demo.
- **Stack:** Express 5, TypeScript, Prisma 7, PostgreSQL, Zod.
- **Decisions worth telling:** one master order, one sub-order per store, written in a Serializable transaction. Unit price is copied onto each line at checkout. Fees: 25 delivery + 10 per extra store + 5 platform.
- **Known flaw:** order creation is registered as `GET /api/orders`; the project's own docs say it should be `POST`.

## Mentioned briefly
- [BookNest](https://github.com/Anas-Abdul-El/bookNest), [live](https://book-nest-mu-ten.vercel.app)
- [SunSize](https://github.com/Anas-Abdul-El/sunsize): offline solar sizing calculator in Flutter, with unit tests. Course project (CSCI410).
- [CLI portfolio](https://github.com/Anas-Abdul-El/cli-portfolio), [live](https://cli-portfolio-9lsd.vercel.app/)

## Left out
Earlier learning projects (express-e-comm, Shoes-App, gym-SAAS, clothes-shop, Notic, ans-media, nextjs-caching, and others). They repeat ground the projects above cover better.

## Personal facts and where they come from
- Email, "Computer Science student", "open to remote software engineering roles": public GitHub profile.
- Tripoli, Lebanon: provided by Anas.
