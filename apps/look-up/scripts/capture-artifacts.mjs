import { chromium, devices } from 'playwright'
import { mkdir } from 'node:fs/promises'

const OUT = '/opt/cursor/artifacts'
const BASE = 'http://127.0.0.1:5188/tech-demos/look-up/'

await mkdir(OUT, { recursive: true })

const desktop = await chromium.launch()
const page = await desktop.newPage({ viewport: { width: 1280, height: 800 } })
await page.goto(BASE, { waitUntil: 'networkidle' })
await page.screenshot({ path: `${OUT}/look-up-start.png` })

const mobile = await chromium.launch()
const ctx = await mobile.newContext({
  ...devices['iPhone 13'],
  locale: 'en-US',
})
const mpage = await ctx.newPage()
await mpage.goto(`${BASE}?sim=1`, { waitUntil: 'networkidle' })
await mpage.evaluate(() => localStorage.setItem('look-up-cal-intro-v1', '1'))
await mpage.reload({ waitUntil: 'networkidle' })
await mpage.getByRole('button', { name: /Start sky view/i }).click()
await mpage.waitForTimeout(3500)
await mpage.screenshot({ path: `${OUT}/look-up-ar-sim.png` })

const dpage = await desktop.newPage({ viewport: { width: 1280, height: 800 } })
await dpage.goto(`${BASE}?sim=1`, { waitUntil: 'networkidle' })
await dpage.evaluate(() => localStorage.setItem('look-up-cal-intro-v1', '1'))
await dpage.reload({ waitUntil: 'networkidle' })
await dpage.getByRole('button', { name: /Start sky view/i }).click()
await dpage.waitForTimeout(2000)
await dpage.getByRole('button', { name: '3D globe' }).click()
await dpage.waitForTimeout(1500)
await dpage.screenshot({ path: `${OUT}/look-up-desktop-globe.png` })

const cardPage = await ctx.newPage()
await cardPage.goto(`${BASE}?sim=1`, { waitUntil: 'networkidle' })
await cardPage.evaluate(() => localStorage.setItem('look-up-cal-intro-v1', '1'))
await cardPage.reload({ waitUntil: 'networkidle' })
await cardPage.getByRole('button', { name: /Start sky view/i }).click()
await cardPage.waitForTimeout(2500)
const label = cardPage.locator('.sky-label').first()
if (await label.count()) await label.click()
else await cardPage.locator('.ar-hit').click()
await cardPage.waitForTimeout(500)
await cardPage.screenshot({ path: `${OUT}/look-up-sat-card.png` })

await mpage.close()
await dpage.close()
await page.close()
await cardPage.close()
await desktop.close()
await mobile.close()
console.log('artifacts ok')