import { test, expect } from '@playwright/test'

// Keep the real inline loader, CSS and iPhone touch path. Stub only the two
// expensive renderers so we can exercise failures and inspect event ordering.
for (const motion of ['no-preference', 'reduce']) {
  test('touch garden releases before the game resumes with motion ' + motion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion })
    await page.addInitScript(() => {
      if (window !== parent) return
      window.sequence = []
      addEventListener('tp:title-exit', () => {
        window.sequence.push(document.querySelector('#garden') ? 'still attached' : 'resume')
      })
      addEventListener('tp:revealed', () => window.sequence.push('reveal'))
    })
    await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, r => r.fulfill({
      contentType: 'text/javascript', body: 'window.__loader.stage("ready", 1)'
    }))
    await page.route('**/garden.html*', r => r.fulfill({
      contentType: 'text/html', body: `<script>
        const ld = parent.document.querySelector('#ld')
        parent.__loader.connect({
          start() {},
          enter() { parent.sequence.push('push') },
          dispose() {
            parent.sequence.push('dispose')
            parent.iris = parent.getComputedStyle(ld, '::after').clipPath
            throw new Error('already lost context')
          }
        })
      </script>`
    }))
    await page.goto('?nosave&t=day')
    await page.locator('#go').tap()
    await expect(page.locator('#ld')).toHaveCount(0)
    const result = await page.evaluate(() => ({
      events: window.sequence, clip: window.iris,
      releases: performance.getEntriesByName('tp:garden-released').length
    }))
    expect(result.releases).toBe(1)
    expect(result.events).toEqual([...(motion === 'reduce' ? [] : ['push']), 'dispose', 'resume', 'reveal'])
    if (motion !== 'reduce') {
      expect(parseFloat(result.clip.replace('circle(', ''))).toBeGreaterThanOrEqual(100 * Math.SQRT1_2)
    }
  })
}
