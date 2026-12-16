import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const read = file => readFileSync(new URL('../../' + file, import.meta.url))
const html = read('index.html').toString()

test('Home Screen URLs stay under the installed site, including GitHub Pages', () => {
  const manifest = JSON.parse(read('public/site.webmanifest'))
  assert.match(html, /rel="manifest" href="\.\/site\.webmanifest"/)
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.background_color, '#000000')
  assert.equal(manifest.theme_color, '#000000')
  for (const field of ['id', 'scope', 'start_url']) assert.equal(manifest[field], './')
  for (const icon of manifest.icons) assert.ok(read('public/' + icon.src).length)
})

test('each iOS startup image is black, opaque and sized for its orientation', () => {
  const devices = new Map()
  for (const [, file, w, h, scale, orientation] of html.matchAll(/rel="apple-touch-startup-image" href="([^"]+)" media="\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d+)\) and \(orientation: (portrait|landscape)\)"/g)) {
    const key = w + 'x' + h + '@' + scale
    if (!devices.has(key)) devices.set(key, [])
    devices.get(key).push(orientation)
    const png = read('public/' + file)
    const width = scale * (orientation === 'portrait' ? w : h)
    const height = scale * (orientation === 'portrait' ? h : w)
    assert.equal(png.readUInt32BE(16), width, file)
    assert.equal(png.readUInt32BE(20), height, file)
    assert.equal(png[24], 1, file)
    assert.equal(png[25], 0, file)
    const parts = []
    for (let i = 8; i < png.length;) {
      const size = png.readUInt32BE(i)
      const type = png.toString('ascii', i+4, i+8)
      assert.notEqual(type, 'tRNS')
      if (type === 'IDAT') parts.push(png.subarray(i+8, i+8+size))
      i += size + 12
    }
    const rows = inflateSync(Buffer.concat(parts))
    assert.equal(rows.length, (1 + Math.ceil(width / 8)) * height)
    assert.ok(rows.equals(Buffer.alloc(rows.length)), file)
  }
  assert.ok(devices.size >= 23)
  for (const pair of devices.values()) assert.deepEqual(pair.sort(), ['landscape', 'portrait'])
})
