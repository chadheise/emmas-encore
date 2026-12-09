// Regenerates public/ icons from the brand art in src/lib/art.ts: `node scripts/make-icons.mts`
// Needs Node 22.18+ (TypeScript type-stripping) and Playwright with Chromium.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { iconSvg } from '../src/lib/art.ts'

const out = new URL('../public/', import.meta.url)
writeFileSync(new URL('favicon.svg', out), iconSvg('fav'))

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
const page = await browser.newPage()
// Home-screen icons are full-bleed squares: iOS and Android apply their own rounding/masks.
for (const [file, size] of [
  ['pwa-192.png', 192],
  ['pwa-512.png', 512],
  ['apple-touch-icon.png', 180],
] as const) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${iconSvg('png', { rounded: false })}`)
  await page.screenshot({ path: new URL(file, out).pathname, omitBackground: true })
}
await browser.close()
console.log('icons written to public/')
