import { test, expect } from '@playwright/test'
import { boot } from './helpers.js'

test('phone mixer independently controls wildlife and footsteps', async ({ page }) => {
  test.setTimeout(300000)
  await boot(page)
  await page.locator('.tp-menubtn').tap()
  await page.getByRole('button', { name: 'Settings', exact: true }).tap()
  const animals = page.getByRole('slider', { name: 'Animals' })
  await animals.fill('0')
  await expect(animals).toHaveValue('0')
  await expect(page.getByRole('slider', { name: 'Footsteps' })).toHaveValue('1')
  await page.waitForFunction(() => {
    const e = window.__audio?.E
    return e && e.buses.animals.gain.value < .001 && e.wildlife.gain.value < .001 &&
      e.buses.footsteps.gain.value === 1 && e.amb.gain.value === 1
  })
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tp-audio-layers-v1')).animals)).toBe(0)
  await animals.fill('1')
  await page.waitForFunction(() => window.__audio.E.wildlife.gain.value > .99)
})
