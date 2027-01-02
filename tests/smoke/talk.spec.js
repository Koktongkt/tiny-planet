import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames } from './helpers.js'
import chats from '../../src/talk/chats/daikichi.js'
import chatsOfMasaru from '../../src/talk/chats/masaru.js'
import { asks } from '../../src/talk/chats/pick.js'

test('a villager talks, waits while she learns or gives, takes her answer and remembers it', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=village&give=mushroom:3')
  // Daikichi is the first villager to load. The ninth took longer than this on a slow runner.
  await page.waitForFunction(() => window.__sb && window.__npcs?.find(o => o.key === 'cook')?.ready, null, { timeout: 240_000 })
  // she has heard every talk of Daikichi's that asks nothing, so the next one waits for an answer
  const heard = chats.filter(c => !asks(c) || c.after).map(c => c.id)
  await page.evaluate(ids => {
    const s = window.__sb.G.s, f = window.__sb.Fr.friendOf(s.friends, 'cook'); s.day = Math.max(s.day, 8); f.chats = Object.fromEntries(ids.map(id => [id, [s.day - 6, -1]]))
    const o = window.__npcs.find(o => o.key === 'cook'), P = window.__player, d = o.obj.position.clone().normalize(), side = P.fwd.clone().cross(d).normalize()
    P.n.copy(d).addScaledVector(side, .035).normalize(); P.target = null; P.fwd.copy(d).sub(P.n).addScaledVector(P.n, -d.clone().sub(P.n).dot(P.n)).normalize(); window.__snap = 1
  }, heard)
  await page.waitForFunction(() => window.__talk.near?.key === 'cook', null, { timeout: 90_000 })
  await expect(page.getByRole('button', { name: /^Talk to / })).toBeVisible({ timeout: 90_000 })
  await page.keyboard.press('e') // the button follows her head, so it never holds still for a click
  const box = page.getByRole('dialog', { name: 'Talking with Daikichi' }), replies = box.locator('.tk-reply')
  await expect(box).toBeVisible()
  for (let i = 0; i < 8 && !(await replies.count()); i++) await page.keyboard.press('e') // shows the line, or turns the page
  await waitFrames(page, () => !document.querySelector('.tk-wait'), 30) // the line types itself out frame by frame
  await expect(replies.first()).toBeVisible()
  await expect(box.locator('.tk-more')).toHaveCount(0)
  const said = await replies.nth(1).textContent({ timeout: 60_000 }), pages = await page.evaluate(() => window.__talk.lines.pages.length)
  // a lesson, and a gift: each opens on its own, and she comes back to the same question
  const things = page.locator('.tk-things'), card = page.getByRole('dialog', { name: 'Learn from Daikichi' }), chat = await page.evaluate(() => window.__talk.lines.chat)
  const asked = async () => { await expect(replies.nth(1)).toHaveText(said, { timeout: 60_000 }); expect(await page.evaluate(() => window.__talk.lines.chat)).toBe(chat) }
  await things.getByRole('button', { name: 'Learn, ready now' }).press('Enter')
  await expect(card.getByRole('button', { name: 'Give one' })).toBeVisible({ timeout: 120_000 })
  await expect(box).toBeHidden()
  expect(await page.evaluate(() => window.__npcs.find(o => o.key === 'cook').w.talking)).toBe(true) // he waits
  await page.keyboard.press('Escape')
  await asked()
  await page.keyboard.press('g')
  await page.locator('.tpg-item', { hasText: 'Mushroom' }).click({ timeout: 120_000 })
  await page.locator('.tpg-picker .pk-pill').click()
  await expect(box.locator('.tk-more')).toHaveText(/Continue/, { timeout: 120_000 })
  await expect(things.getByRole('button', { name: 'Give a gift' })).toHaveCount(0)
  for (let i = 0; i < 2 && !(await replies.count()); i++) await page.keyboard.press('e')
  await asked()
  await page.keyboard.press('2')
  await expect(box.locator('.tk-yours')).toHaveText(said)
  const now = await page.evaluate(() => ({ page: window.__talk.page, pages: window.__talk.lines.pages.length, chat: window.__talk.lines.chat, day: window.__sb.G.s.day, chats: window.__sb.G.s.friends.list.cook.chats }))
  expect(now.page).toBe(pages); expect(now.pages).toBeGreaterThan(pages)
  expect(now.chats[now.chat]).toEqual([now.day, 1])
  await box.getByRole('button', { name: 'Close' }).click()
  await expect(box).toBeHidden()
  expect(await page.evaluate(() => [window.__talk.open, window.__talk.aside])).toEqual([null, null])
  w.check()
})

test('the shopkeeper talks over his counter in his own words, like everybody else', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=village')
  await page.waitForFunction(() => window.__sb && window.__talk.keeper?.ready && window.__talk.keeper.obj, null, { timeout: 240_000 })
  // he leaves the counter for his rounds, so she keeps to his side until he can hear her
  await waitFrames(page, () => {
    const T = window.__talk, k = T.keeper, P = window.__player
    if (T.near?.key === 'masaru') return true
    const q = k.obj.getWorldQuaternion(k.obj.quaternion.clone()), front = P.fwd.clone().set(0, 0, 1).applyQuaternion(q)
    P.n.copy(k.n).addScaledVector(front, .06).normalize(); P.target = null; window.__snap = 1
    return false
  }, 600)
  await page.evaluate(() => { const k = window.__talk.keeper; k.w.talking = true }) // hold him there
  await waitFrames(page, () => document.querySelector('.tp-ui') && window.__talk.near?.key === 'masaru', 60)
  await page.waitForTimeout(3000) // his file is fetched the first time she comes near
  await page.evaluate(() => window.__talk.start(window.__talk.keeper))
  const lines = await page.evaluate(() => window.__talk.lines)
  expect(chatsOfMasaru.map(c => c.id)).toContain(lines.chat)
  w.check()
})
