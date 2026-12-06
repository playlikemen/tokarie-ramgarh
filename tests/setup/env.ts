import dotenv from "dotenv";
import { vi } from "vitest";

dotenv.config({ path: ".env.local" });
dotenv.config();

// Force tests to run against TEST_DATABASE_URL rather than dev DB
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  process.env.DATABASE_URL_UNPOOLED = process.env.TEST_DATABASE_URL;
}
if (!process.env.BETTER_AUTH_SECRET) {
  process.env.BETTER_AUTH_SECRET = "test-secret-key-at-least-32-chars-long";
}
if (!process.env.BETTER_AUTH_URL) {
  process.env.BETTER_AUTH_URL = "http://localhost:3000";
}
if (!process.env.NEXT_PUBLIC_APP_URL) {
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
}

// Next.js cache APIs require Next's async request/cache storage; no-op in Vitest
vi.mock("next/cache", () => ({
  cacheLife: () => {},
  cacheTag: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
  revalidatePath: () => {},
  refresh: () => {},
}));
