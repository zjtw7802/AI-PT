import { test, expect } from '@playwright/test'
import { waitForAppReady } from './helpers'

test.describe('Outline Page', () => {
  test('renders outline page with undo/redo buttons', async ({ page }) => {
    await page.goto('/outline')
    await waitForAppReady(page)

    await expect(page.locator('nav')).toBeVisible()
    await expect(page.locator('button[title*="撤销"]')).toBeVisible()
    await expect(page.locator('button[title*="重做"]')).toBeVisible()
  })

  test('undo button is initially disabled', async ({ page }) => {
    await page.goto('/outline')
    await waitForAppReady(page)
    await expect(page.locator('button[title*="撤销"]')).toBeDisabled()
  })

  test('can navigate to preview page', async ({ page }) => {
    await page.goto('/outline')
    await waitForAppReady(page)

    const genBtn = page.locator('button').filter({ hasText: '生成 PPT' }).first()
    await expect(genBtn).toBeVisible()
    await genBtn.click()
    await expect(page).toHaveURL(new RegExp('/preview'), { timeout: 10_000 })
  })
})

test.describe('Preview Page', () => {
  test('renders preview from direct navigation', async ({ page }) => {
    await page.goto('/preview')
    await waitForAppReady(page)
    await expect(page.locator('nav')).toBeVisible()
    await expect(page.locator('main, [class*="flex-1"]').first()).toBeVisible()
  })
})
