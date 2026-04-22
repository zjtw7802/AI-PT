import { test, expect } from '@playwright/test'
import { waitForAppReady } from './helpers'

test.describe('Homepage', () => {
  test('renders hero section and smart input', async ({ page }) => {
    await page.goto('/')
    await waitForAppReady(page)

    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('h1')).toContainText('描述需求')

    const input = page.locator('input[placeholder*="描述你想做的 PPT"]')
    await expect(input).toBeVisible()
    await expect(input).toBeEditable()
  })

  test('shows three scenario cards', async ({ page }) => {
    await page.goto('/')
    await waitForAppReady(page)

    await expect(page.getByText('文档驱动').first()).toBeVisible()
    await expect(page.getByText('引导创建').first()).toBeVisible()
    await expect(page.getByText('美化升级').first()).toBeVisible()
  })

  test('smart input navigates to guided creation', async ({ page }) => {
    await page.goto('/')
    await waitForAppReady(page)

    const input = page.locator('input[placeholder*="描述你想做的 PPT"]')
    await input.fill('Q1 财务分析汇报')
    await page.locator('form button[type="submit"]').click()

    await expect(page).toHaveURL(/\/create\/guided/)
  })

  test('navbar is visible', async ({ page }) => {
    await page.goto('/')
    await waitForAppReady(page)
    await expect(page.locator('nav')).toBeVisible()
  })
})
