import { test, expect } from '@playwright/test'
import { waitForAppReady } from './helpers'

test.describe('Guided Creation Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await waitForAppReady(page)
    const input = page.locator('input[placeholder*="描述你想做的 PPT"]')
    await input.fill('年度工作总结')
    await page.locator('form button[type="submit"]').click()
    await expect(page).toHaveURL(/\/create\/guided/)
    await waitForAppReady(page)
  })

  test('renders step progress and chat area', async ({ page }) => {
    await expect(page.getByText('输入目标', { exact: true }).first()).toBeVisible()
    await expect(page.locator('main').first()).toBeVisible()
  })

  test('can interact with AI chat by clicking options', async ({ page }) => {
    const optionBtn = page.getByText('业绩达成情况', { exact: true })
    await optionBtn.waitFor({ timeout: 15_000 })
    await optionBtn.click()

    const audienceOption = page.getByText('公司高层 / CEO', { exact: true })
    await audienceOption.waitFor({ timeout: 15_000 })
    await expect(audienceOption).toBeVisible()
  })

  test('can navigate through multiple steps', async ({ page }) => {
    test.setTimeout(90_000)

    const themeOption = page.getByText('业绩达成情况', { exact: true })
    await themeOption.waitFor({ timeout: 15_000 })
    await themeOption.click()

    const audienceOption = page.getByText('公司高层 / CEO', { exact: true })
    await audienceOption.waitFor({ timeout: 15_000 })
    await audienceOption.click()

    const durationOption = page.getByText('10 分钟（常规汇报）', { exact: true })
    await durationOption.waitFor({ timeout: 15_000 })
    await durationOption.click()

    const detailOption = page.getByText('包含具体数据图表', { exact: true })
    await detailOption.waitFor({ timeout: 15_000 })
    await expect(detailOption).toBeVisible()
  })

  test('full flow: guided to outline page', async ({ page }) => {
    test.setTimeout(120_000)

    const steps = [
      '业绩达成情况',
      '公司高层 / CEO',
      '10 分钟（常规汇报）',
      '包含具体数据图表',
      '正式商务',
    ]

    for (const optionText of steps) {
      const btn = page.getByText(optionText, { exact: true })
      await btn.waitFor({ timeout: 20_000 })
      await btn.click()
    }

    const generateBtn = page.getByRole('button', { name: '生成大纲' }).first()
    await generateBtn.waitFor({ timeout: 20_000 })
    await generateBtn.click()

    await expect(page).toHaveURL(/\/outline/, { timeout: 15_000 })
    await waitForAppReady(page)
  })
})
