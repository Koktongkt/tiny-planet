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
  // the quest card opens by itself for a few seconds, which a slow page can outrun: note what it says when it is drawn
  await page.evaluate(() => { window.__cards = []; new MutationObserver(all => { for (const m of all) for (const el of m.addedNodes) if (el.matches?.('.qn')) window.__cards.push(el.innerText) }).observe(document.body, { childList: true, subtree: true }) })
  await page.keyboard.press('1')
  for (let i = 0; i < 16 && await box.isVisible(); i++) { await page.keyboard.press('e'); await page.waitForTimeout(300) }
  expect(await story(page)).toMatchObject({ ch: 1, step: 0, day: 2 })
  await waitFrames(page, () => window.__cards.length === 1, 360)
  expect(await page.evaluate(() => window.__cards[0])).toMatch(/New story[^]*The one who fixed the gate[^]*Tomorrow: Put a new peg in your garden gate\./)
  const guide = page.locator('.g-quest')
  const toggle = guide.locator('.qg-main')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(guide).toContainText('The one who fixed the gate', { timeout: 60_000 })
  await expect(guide).toContainText('More of this story tomorrow.')
  // the next morning the guide sends her home, and the gate offers itself before its own Open and Close
  await page.evaluate(() => { const s = window.__sb.G.s; s.day = 3; window.__stories.load(); const P = window.__player; P.n.copy(window.__sb.G.whereIs({ deed: 'gate' }).n); P.target = null; window.__snap = 1 })
  await expect(guide).toContainText('Put a new peg in your garden gate.', { timeout: 60_000 })
  await waitFrames(page, () => window.__sb.G.near?.id === 'story:gate' && !(window.__talk.near && window.__talk.nearD <= .4), 360)
  await page.keyboard.press('e')
  await waitFrames(page, () => window.__sb.G.s.stories['gate-letter'].ch === 2, 360)
  expect(await page.evaluate(() => window.__sb.G.s.inv.wood || 0)).toBe(0)
  // a thank-you from his own hands, which the card shows as well
  expect(await page.evaluate(() => window.__sb.G.s.inv.pine_tea)).toBe(1)
  await waitFrames(page, () => window.__cards.length === 2, 360)
  expect(await page.evaluate(() => window.__cards[1])).toMatch(/Part 2 of 4 done[^]*Pine Needle Tea[^]*from Tanabe/)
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
  await page.locator('.g-quest .qg-main').click()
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
  await page.locator('.g-quest .qg-main').click()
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

test('a quiet minute by the lake, and Ren paints one of her photos for the wall', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=dusk&out&at=lake')
  await page.waitForFunction(() => window.__stories?.spots.still && window.__sc, null, { timeout: 300_000 })
  await page.evaluate(() => {
    const s = window.__sb.G.s; s.day = 30
    for (const x of ['move', 'look', 'gather', 'craft', 'talk', 'garden', 'sleep']) s.tutorial.done[x] = true
    s.stories = { twelfth: { ch: 1, step: 0, got: [], day: 29, asked: -1, set: {} } }; window.__stories.load()
    const P = window.__player; P.n.copy(window.__stories.spots.still.n); P.target = null; window.__snap = 1
  })
  await page.locator('.g-quest .qg-main').click()
  await expect(page.locator('.g-quest')).toContainText('Sit by the lake, and do nothing.', { timeout: 60_000 })
  await waitFrames(page, () => window.__sb.G.near?.id === 'story:still' && !(window.__talk.near && window.__talk.nearD <= .4), 1800)
  await page.keyboard.press('e')
  // the quiet minute is 32 s of game time, at most .1 s a frame: over 15 real minutes on a slow runner. So its clock is put just
  // before each thing that happens, and the thing itself still comes by itself.
  const clock = t => page.evaluate(t => { window.__stories.lake.t = t }, t)
  await waitFrames(page, () => window.__stories.lake.r && window.__stories.lake.t > 0, 360)
  await clock(19.8)
  await waitFrames(page, () => window.__stories.lake.on != null, 360) // the colour comes up
  await clock(32.3)
  await waitFrames(page, () => window.__sb.G.s.stories.twelfth.step === 1, 360)
  // the story is over. A photo of this very place, given to Ren in the album, hangs over her desk in the morning.
  await page.evaluate(async () => {
    Object.assign(window.__sb.G.s.stories.twelfth, { ch: 4, step: 0, done: 30 }); window.__stories.load()
    const next = () => new Promise(requestAnimationFrame), C = window.__sc
    C.photo(true); while (!C.PH.v) await next()
    await C.shutter({ download: false }); C.photo(false)
  })
  await page.keyboard.press('j')
  const book = page.locator('.pp')
  await book.getByRole('button', { name: 'Photos' }).press('Enter', { timeout: 60_000 })
  await expect(book).toContainText('Ren would like one of these to paint.')
  await book.locator('.pp-album button').press('Enter')
  await book.getByRole('button', { name: 'Give it to Ren to paint' }).press('Enter')
  await expect(book).toContainText('Ren is painting this one tonight.', { timeout: 60_000 })
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape')
  await expect(book).toHaveCount(0)
  await page.evaluate(() => { window.__sb.G.s.day = 31; window.__stories.load(); window.__home.enter() })
  await waitFrames(page, () => !!window.__home.roomObj?.getObjectByName('story-painting'), 1800)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tinyplanet.painting')).next.url)).toMatch(/^data:image\/jpeg;base64,.{9000}/)
  w.check()
})

test('Margaret goes home off the end of the pier, and Mina’s list is on its board', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=harbour')
  await page.waitForFunction(() => window.__stories?.spots['margaret pier'], null, { timeout: 300_000 })
  const stand = async place => {
    await page.evaluate(place => {
      const P = window.__player; P.n.copy(window.__stories.spots[place].n); P.h = 0; P.target = null; window.__snap = 1; window.__want = 'story:' + place
    }, place)
    await waitFrames(page, () => window.__sb.G.near?.id === window.__want && !(window.__talk.near && window.__talk.nearD <= .4), 1800)
  }
  await page.evaluate(() => {
    const s = window.__sb.G.s, over = (ch, set = {}) => ({ ch, step: 0, got: [], day: 20, asked: -1, set, done: 20 }); s.day = 30
    for (const x of ['move', 'look', 'gather', 'craft', 'talk', 'garden', 'sleep']) s.tutorial.done[x] = true
    s.stories = { margaret: { ch: 0, step: 1, got: [], day: 30, asked: -1, set: {} }, buoy: over(5, { sound: 'snow' }) }; window.__stories.load()
  })
  await page.locator('.g-quest .qg-main').click()
  await expect(page.locator('.g-quest')).toContainText('Let her go at the end of the pier.', { timeout: 60_000 })
  await stand('margaret pier')
  await page.keyboard.press('e')
  await waitFrames(page, () => window.__stories.show.on?.what === 'margaret', 360)
  await waitFrames(page, () => !!window.__camShot && !window.__sb.G.near, 360) // the view is hers, and nothing floats in front of it
  await page.evaluate(() => { const { on } = window.__stories.show; on.t = on.long - .2 }) // (the whole swim is minutes on a slow runner)
  await waitFrames(page, () => window.__sb.G.s.stories.margaret.ch === 1 && !window.__stories.show.on && !window.__camShot, 720)
  // another story is over already: its list is up, and there is a third buoy
  await stand('list')
  await page.keyboard.press('e')
  const paper = page.locator('.sp')
  await expect(paper).toContainText('Take somebody', { timeout: 60_000 })
  w.check()
})
