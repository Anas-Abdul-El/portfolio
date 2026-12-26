import type { ShotName } from "@/components/scene/shots";
import orderRepo from "./order-repo.txt?raw";
import orderService from "./order-service.txt?raw";
import refreshToken from "./refresh-token.txt?raw";
import safeFetch from "./safe-fetch.txt?raw";
import scheduler from "./scheduler.txt?raw";
import session from "./session.txt?raw";

/** Excerpts from my own repositories. The hall is drawn with whichever one is on screen. */
export const files = {
  refreshToken: { repo: "acadPath-backend", path: "src/services/auth/refresh-token.service.ts", text: refreshToken },
  session: { repo: "acadPath-backend", path: "src/libs/portal/session.ts", text: session },
  safeFetch: { repo: "acadpath-v2", path: "backend/src/web/safe-fetch.ts", text: safeFetch },
  orderRepo: { repo: "books-store-with-caching", path: "src/repo/order.repo.ts", text: orderRepo },
  orderService: { repo: "Multi-Vendor-Order-api", path: "src/modules/orders/order.service.ts", text: orderService },
  scheduler: { repo: "acadPath-backend", path: "src/services/me/what-if/scheduler.ts", text: scheduler },
} as const;

export type FileName = keyof typeof files;

export const fileFor: Record<ShotName, FileName> = {
  hero: "refreshToken",
  threshold: "refreshToken",
  approach: "refreshToken",
  acadpath: "session",
  acadpathBody: "session",
  v2: "safeFetch",
  v2Body: "safeFetch",
  bookstore: "orderRepo",
  bookstoreBody: "orderRepo",
  vendor: "orderService",
  vendorBody: "orderService",
  stack: "scheduler",
  interests: "scheduler",
  exit: "scheduler",
  contact: "scheduler",
};
