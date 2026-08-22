import { chromium } from 'playwright'

const url = process.env.QA_URL ?? 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ],
})
const page = await browser.newPage()
const pageErrors = []
const consoleErrors = []
page.on('pageerror', (e) => pageErrors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})
await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 })
await page.waitForTimeout(4000)
const info = await page.evaluate(() => ({
  errPanel: document.querySelector('[role=alert]')?.innerText?.slice(0, 800) || null,
  cta: document.querySelector('[data-testid=start-cta]')?.textContent || null,
  ctaDisabled: document.querySelector('[data-testid=start-cta]')?.disabled ?? null,
  canvas: !!document.querySelector('canvas'),
}))
const fatal =
  Boolean(info.errPanel) ||
  !info.canvas ||
  pageErrors.some((e) => !/Pointer Lock|user gesture/i.test(e))
console.log(JSON.stringify({ url, info, pageErrors, consoleErrors: consoleErrors.slice(0, 8), fatal }, null, 2))
await browser.close()
process.exit(fatal ? 1 : 0)
