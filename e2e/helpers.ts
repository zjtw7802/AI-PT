import { type Page } from '@playwright/test'

/**
 * Wait for the app to fully boot (Zustand hydration + MSW ready).
 * We look for the Navbar brand text, which only renders after
 * HydrationGate passes and the root component mounts.
 */
export async function waitForAppReady(page: Page) {
  // Wait for the nav to appear (indicates app is hydrated + rendered)
  await page.waitForSelector('nav', { timeout: 15_000 })
}
