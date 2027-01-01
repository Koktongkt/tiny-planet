// The villagers' stories in the running game: a chapter told in the talk box, the quest guide, a deed, and the keepsake shelf.
// The words and rules are unit tested (story-text, stories, story-guide, story-after). Guide: docs/characters/village-stories.md
import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames } from './helpers.js'

test.describe.configure({ timeout: 900_000 })
const story = page => page.evaluate(() => window.__sb.G.s.stories['gate-letter'])

test('Tanabe begins his story, it waits a night, and she mends the gate', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=home')
  // day 2 is his first. The other four could begin as well, so they are put off: this is about one of them.
  await page.waitForFunction(() => window.__stories && window.__talk?.find('postman')?.ready, null, { timeout: 300_000 })
  await page.evaluate(() => {
    const s = window.__sb.G.s; s.day = 2; s.inv.wood = 1
    for (const x of ['move', 'look', 'gather', 'craft', 'talk', 'garden', 'sleep']) s.tutorial.done[x] = true
    window.__stories.load()
  })
  await page.waitForFunction(() => window.__stories.waiting(window.__talk.find('postman')), null, { timeout: 60_000 })
  expect(await page.evaluate(() => window.__stories.waiting(window.__talk.find('postman')).fresh)).toBe(true)
  // he walks his round, so she stays at his side until he has noticed her
  await page.evaluate(() => { const beside = () => { if (window.__talk.open) return; requestAnimationFrame(beside)
    const o = window.__talk.find('postman'), P = window.__player, side = P.fwd.clone().cross(o.n).normalize()
    P.n.copy(o.n).addScaledVector(side, .035).normalize(); P.target = null; P.fwd.copy(o.n).addScaledVector(P.n, -o.n.dot(P.n)).normalize() }; beside() })
  await waitFrames(page, () => window.__talk.near?.key === 'postman', 360)
  await page.keyboard.press('e')
  const box = page.getByRole('dialog', { name: 'Talking with Mr. Tanabe' }), replies = box.locator('.tk-reply')
  await expect(box).toContainText('To the one who fixed the gate', { timeout: 60_000 })
  for (let i = 0; i < 8 && !(await replies.count()); i++) await page.keyboard.press('e')
  await expect(replies.last()).toHaveText('Not today', { timeout: 60_000 })
  await page.keyboard.press('1')
  for (let i = 0; i < 16 && await box.isVisible(); i++) { await page.keyboard.press('e'); await page.waitForTimeout(300) }
  expect(await story(page)).toMatchObject({ ch: 1, step: 0, day: 2 })
  const guide = page.locator('.g-quest')
  await expect(guide).toContainText('The one who fixed the gate', { timeout: 60_000 })
  await expect(guide).toContainText('More of this story tomorrow.')
  // the next morning the guide sends her home, and the gate offers itself before its own Open and Close
  await page.evaluate(() => { const s = window.__sb.G.s; s.day = 3; window.__stories.load(); const P = window.__player; P.n.copy(window.__sb.G.whereIs({ deed: 'gate' }).n); P.target = null; window.__snap = 1 })
  await expect(guide).toContainText('Put a new peg in your garden gate.', { timeout: 60_000 })
  await waitFrames(page, () => window.__sb.G.near?.id === 'story:gate' && !(window.__talk.near && window.__talk.nearD <= .4), 360)
  await page.keyboard.press('e')
  await waitFrames(page, () => window.__sb.G.s.stories['gate-letter'].ch === 2, 360)
  expect(await page.evaluate(() => window.__sb.G.s.inv.wood || 0)).toBe(0)
  w.check()
})

test('a finished story leaves its thing on the shelf, and she can touch it', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day')
  await page.waitForFunction(() => window.__stories && window.__home?.inside, null, { timeout: 300_000 })
  await page.evaluate(() => { const s = window.__sb.G.s, over = (ch, done, set = {}) => ({ ch, step: 0, got: [], day: done, asked: -1, set, done })
    s.day = 20; s.stories = { gloves: over(5, 9), blanket: over(4, 12, { stripe: 'lavender' }) }; window.__stories.load() })
  await page.waitForFunction(() => window.__shelf, null, { timeout: 120_000 })
  // she walks up to it first, which takes as many frames as it takes, and asks again if the cat was in the way
  await waitFrames(page, () => window.__sb.G.ui.panel === 'keepsakes' || (window.__shelf.look(), false), 480)
  const card = page.getByRole('dialog', { name: 'The keepsake shelf' })
  await expect(card).toContainText('2 of 29', { timeout: 60_000 })
  await page.getByRole('button', { name: 'The end of the wool, from Fuku' }).press('Enter')
  await expect(card).toContainText('It’s how you know that a thing is finished.')
  await expect(page.locator('.ks-spots button[aria-pressed="true"]')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
  expect(await page.evaluate(() => window.__home.pose?.goal ?? 0)).toBe(0) // the view goes back to her
  w.check()
})

test('she knocks on Ume’s door at night, and two people answer', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=night&out&at=forest')
  await page.waitForFunction(() => window.__stories?.spots.knock, null, { timeout: 300_000 })
  await page.evaluate(() => {
    const s = window.__sb.G.s; s.day = 9
    for (const x of ['move', 'look', 'gather', 'craft', 'talk', 'garden', 'sleep']) s.tutorial.done[x] = true
    s.stories = { 'dark-bit': { ch: 2, step: 1, got: [], day: 8, asked: -1, set: {} } }; window.__stories.load()
    const P = window.__player; P.n.copy(window.__stories.spots.knock.n); P.target = null; window.__snap = 1
  })
  await expect(page.locator('.g-quest')).toContainText('See what Granny Ume makes of it.', { timeout: 60_000 })
  await waitFrames(page, () => window.__sb.G.near?.id === 'story:knock', 1800)
  await page.keyboard.press('e')
  const box = page.getByRole('dialog', { name: 'Talking with Granny Ume' }), replies = box.locator('.tk-reply')
  await expect(box).toContainText('THAT’S THE END!', { timeout: 60_000 })
  await expect(box).toContainText('Natsu')
  for (let i = 0; i < 8 && !(await replies.count()); i++) await page.keyboard.press('e')
  await page.keyboard.press('1')
  for (let i = 0; i < 16 && await box.isVisible(); i++) { await page.keyboard.press('e'); await page.waitForTimeout(300) }
  expect(await page.evaluate(() => window.__sb.G.s.stories['dark-bit'])).toMatchObject({ ch: 3, step: 0, day: 9 })
  // they are only on their steps for the talk
  await waitFrames(page, () => !window.__npcs.find(n => n.key === 'old lady').scene && !window.__camShot, 360)
  w.check()
})

test('all the lids come off Sota’s jars, and she draws a face for Goro’s family', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=dusk&out&at=home')
  await page.waitForFunction(() => window.__stories?.spots.lids && window.__talk?.find('cap boy'), null, { timeout: 300_000 })
  const go = place => page.evaluate(place => { const P = window.__player; P.n.copy(window.__stories.spots[place].n); P.target = null; window.__snap = 1 }, place)
  await page.evaluate(() => {
    const s = window.__sb.G.s, over = { ch: 4, step: 0, got: [], day: 18, asked: -1, set: {}, done: 18 }; s.day = 20; s.inv.stone = 1
    for (const x of ['move', 'look', 'gather', 'craft', 'talk', 'garden', 'sleep']) s.tutorial.done[x] = true
    s.stories = { goro: over, club: { ch: 3, step: 1, got: [], day: 19, asked: -1, set: {} } }; window.__stories.load()
  })
  await go('lids')
  await expect(page.locator('.g-quest')).toContainText('Take the lids off, one at a time.', { timeout: 60_000 })
  // Four lid pairs. The last pair opens the dialogue asynchronously. A fifth
  // E can select the first reply before we have checked Sota's opening line.
  const box = page.getByRole('dialog', { name: 'Talking with Sota' })
  for (let i = 0; i < 4; i++) {
    await waitFrames(page, () => !window.__talk.open && window.__sb.G.near?.id === 'story:lids' && !window.__act?.kind, 1800)
    await page.keyboard.press('e')
  }
  await expect(box).toContainText('Mum’s slipper', { timeout: 60_000 })
  await waitFrames(page, () => !!document.querySelector('.tk-replies:not(.tk-wait)'), 360)
  await box.getByRole('button', { name: 'Put your hand on the lid with his' }).press('Enter', { timeout: 60_000 })
  await expect(box).toContainText('On three. You count.', { timeout: 60_000 })
  // his talk is over, and the next one begins by itself: they go
  for (let i = 0; i < 40 && !await box.getByText('It’s really quiet.').first().isVisible(); i++) {
    await page.keyboard.press('e')
    await page.waitForTimeout(400)
  }
  for (let i = 0; i < 16 && await box.isVisible(); i++) { await page.keyboard.press('e'); await page.waitForTimeout(300) }
  expect(await page.evaluate(() => window.__sb.G.s.stories.club)).toMatchObject({ ch: 3, step: 3 })
  // Goro's wall next door: a stone a day, with the face she gives it
  await go('wall')
  await waitFrames(page, () => window.__sb.G.near?.id === 'story:kin' && !(window.__talk.near && window.__talk.nearD <= .4), 1800)
  await page.keyboard.press('e')
  const card = page.getByRole('dialog', { name: 'Draw a face' })
  await expect(card).toBeVisible({ timeout: 60_000 })
  const at = await card.locator('.dr-stone').boundingBox(), to = (x, y) => [at.x + at.width * x, at.y + at.height * y]
  await page.mouse.move(...to(.35, .6)); await page.mouse.down(); await page.mouse.move(...to(.5, .7), { steps: 3 }); await page.mouse.move(...to(.65, .6), { steps: 3 }); await page.mouse.up()
  await expect(card.locator('.dr-stone path')).toHaveCount(1)
  await card.getByRole('button', { name: 'That’s the face' }).click()
  await expect(card).toHaveCount(0)
  const faces = await page.evaluate(() => window.__sb.G.s.stories.goro.set.faces)
  expect(Object.values(faces)[0][0].length).toBeGreaterThan(2)
  w.check()
})
