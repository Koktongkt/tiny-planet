// The Cloud pocket pages on a desktop: the list stays open with the picked page beside it. The journal counts a first
// chat, a note taken at the board gets its own page while the rest stay one hint, and the satchel, the recipes and the
// workbench lead to each other. Phones have their own test (satchel.mobile.spec.js).
import { test, expect } from '@playwright/test'
import { PROFILES } from '../../src/talk/profiles.js'
import { watchErrors, boot } from './helpers.js'
const ready = (page) => page.waitForFunction(() => window.__scReady && window.__sb && window.__sc && window.__game.G.making, null, { timeout: 150_000, polling: 250 })

test('journal: people met, board notes, satchel to recipes', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home&give=reed:2,wood:1'); await ready(page)
  const pocket = page.locator('.pp'), side = pocket.locator('.pp-side'), row = id => pocket.locator(`.pp-view [data-id="${id}"]`)
  const button = (name, root = pocket) => root.getByRole('button', { name, exact: true }), dock = name => pocket.locator('.pk-dock').getByRole('button', { name })
  /** Opens every tab at the current size and lists what spills out of the panel or off the screen. */
  const spills = () => page.evaluate(async () => {
    const box = e => e.getBoundingClientRect(), bad = []
    for (const tab of ['Satchel', 'Guide', 'Recipes', 'Journal']) {
      document.querySelector(`.pk-dock button[title=${tab}]`).click(); await new Promise(r => setTimeout(r))
      const stage = box(document.querySelector('.pk-page'))
      for (const e of document.querySelectorAll('.pp-view > :not(.pk-scroll), .pp-view > * button, .pp-side > *')) { const b = box(e); if (b.width && (b.left < stage.left - 1 || b.right > stage.right + 1)) bad.push(tab + ': ' + (e.className || e.textContent)) }
      for (const e of document.querySelectorAll('.pp .pk-scroll')) if (e.scrollWidth > e.clientWidth + 1) bad.push(tab + ' scrolls sideways')
      for (const e of document.querySelectorAll('.pk-dock button, .pk-x')) { const b = box(e); if (b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight) bad.push(tab + ' off screen: ' + e.title + e.ariaLabel) }
    }
    return bad
  })
  await page.keyboard.press('j'); await expect(pocket).toHaveAttribute('data-sec', 'journal')

  // People: a first chat counts her as met
  await button('Neighbours').click()
  const total = Object.keys(PROFILES).length
  await expect(pocket.locator('.pp-note')).toContainText(`0 of ${total} met`)
  await page.evaluate(() => window.__sb.meet('baker'))
  await expect(pocket.locator('.pp-note')).toContainText(`1 of ${total} met`)
  await row('baker').click(); await expect(side.locator('h2')).toContainText('Kiko')

  // Quests: today's notes are one hint until she takes one at the board
  await pocket.getByRole('button', { name: /^Quests/ }).click()
  const notes = await page.evaluate(() => window.__game.G.s.errands.list.filter(e => !e.accepted && !e.done && e.wants.length).map(e => e.id))
  expect(notes.length).toBeGreaterThan(0)
  await expect(row('board')).toBeVisible(); await expect(row(notes[0])).toHaveCount(0)
  await page.evaluate((id) => window.__sb.acceptErrand(id), notes[0])
  await row(notes[0]).click(); await expect(side.locator('.pp-steps')).toContainText('Take it to')
  if (notes.length === 1) await expect(row('board')).toHaveCount(0)

  for (const size of [{ width: 1920, height: 1080 }, { width: 1024, height: 600 }, { width: 768, height: 1024 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(size); await page.waitForTimeout(200)
    expect(await spills(), `${size.width}x${size.height}`).toEqual([])
  }

  // Satchel: "Recipes" on reed lists what uses it, and the fishing rod opens at the workbench
  await dock('Satchel').click(); await row('reed').click()
  await button('Recipes', side).click()
  await expect(pocket.locator('.pp-only')).toContainText('recipes')
  await row('rod').click(); await button('Workshop', side).click()
  await expect(page.locator('.mk-title h2')).toHaveText('Fishing rod')
  // The workbench's own dock leads back to the other pages.
  await page.locator('.mk .pk-dock').getByRole('button', { name: 'Journal' }).click(); await expect(pocket).toHaveAttribute('data-sec', 'journal')
  await page.keyboard.press('Escape'); await expect(pocket).toHaveCount(0)
  w.check()
})
