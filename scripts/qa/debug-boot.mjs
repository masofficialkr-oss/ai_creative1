import { chromium } from 'playwright'

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`)
})

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 60000 })

const t0 = Date.now()
await page.waitForFunction(
  () => {
    const b = document.querySelector('[data-testid="start-cta"]')
    return b && !b.disabled
  },
  { timeout: 20000 },
)
const readyMs = Date.now() - t0

await page.evaluate(() => document.querySelector('[data-testid="start-cta"]')?.click())
await page.waitForTimeout(3000)

const after = await page.evaluate(() => ({
  started: !document.querySelector('[data-testid="start-cta"]'),
  canvas: !!document.querySelector('canvas'),
  tray: !!document.querySelector('aside[aria-label="실적 수집함"]'),
  body: document.body.innerText.slice(0, 200),
}))

console.log(JSON.stringify({ readyMs, after, errors }, null, 2))
await browser.close()
process.exit(errors.some((e) => !/Pointer Lock|user gesture|ogg/i.test(e)) ? 1 : 0)
