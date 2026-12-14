import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";

// Ensure local E2E traffic and Playwright webServer readiness checks bypass HTTP proxies.
process.env.NO_PROXY = process.env.NO_PROXY
  ? `${process.env.NO_PROXY},127.0.0.1,localhost`
  : "127.0.0.1,localhost";
process.env.no_proxy = process.env.NO_PROXY;
delete process.env.http_proxy;
delete process.env.HTTP_PROXY;
delete process.env.https_proxy;
delete process.env.HTTPS_PROXY;

const localChromium = "/home/kunalkashyap8024/.local/bin/chromium";
const hasLocalChromium = fs.existsSync(localChromium);

const launchOptions = hasLocalChromium
  ? {
      executablePath: localChromium,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--no-proxy-server",
      ],
      env: {
        ...process.env,
        HOME: "/tmp",
        XDG_CONFIG_HOME: "/tmp/xdg",
        XDG_CACHE_HOME: "/tmp/xdg-cache",
      },
    }
  : undefined;

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3030";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  use: {
    baseURL,
    trace: "on-first-retry",
    ...(launchOptions ? { launchOptions } : {}),
  },
  projects: [
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "mobile-pixel-7",
      use: {
        ...devices["Pixel 7"],
      },
    },
  ],
  webServer: {
    command: "pnpm start -H 127.0.0.1 -p 3030",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ...(process.env.DATABASE_URL
        ? {}
        : { DATABASE_URL: "postgres://postgres@/tokrie?host=/tmp" }),
      BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3030",
      NEXT_PUBLIC_APP_URL:
        process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3030",
    },
  },
});
