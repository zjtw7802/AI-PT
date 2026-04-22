import { test, expect } from '@playwright/test'
import { waitForAppReady } from './helpers'

test.describe('Navigation Smoke Tests', () => {
  const routes = [
    { path: '/', title: 'Home', textMarker: '描述需求' },
    { path: '/history', title: 'History', textMarker: '历史记录' },
    { path: '/skills', title: 'Skills', textMarker: '技能' },
    { path: '/templates', title: 'Templates', textMarker: '模板' },
    { path: '/settings', title: 'Settings', textMarker: '设置' },
  ]

  for (const { path, title, textMarker } of routes) {
    test(`${title} page (${path}) loads without errors`, async ({ page }) => {
      const errors: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text())
      })

      await page.goto(path)
      await waitForAppReady(page)
      await expect(page.locator('nav')).toBeVisible()
      await expect(page.getByText(textMarker, { exact: false }).first()).toBeVisible({ timeout: 10_000 })

      const criticalErrors = errors.filter(e =>
        !e.includes('[MSW]') && !e.includes('favicon') && !e.includes('net::ERR')
      )
      expect(criticalErrors).toHaveLength(0)
    })
  }

  test('404 page renders for unknown routes', async ({ page }) => {
    await page.goto('/this-page-does-not-exist')
    await waitForAppReady(page)
    await expect(page.getByText('404').first()).toBeVisible({ timeout: 10_000 })
  })

  test('theme toggle works', async ({ page }) => {
    await page.goto('/')
    await waitForAppReady(page)

    const themeBtn = page.locator('button[aria-label="切换主题"]')
    await expect(themeBtn).toBeVisible()
    await themeBtn.click()
    await expect(page.getByText('浅色')).toBeVisible()
    await expect(page.getByText('深色')).toBeVisible()
  })
})
