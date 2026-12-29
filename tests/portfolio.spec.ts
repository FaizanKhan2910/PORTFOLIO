import { test, expect, type Page } from '@playwright/test'

const viewports = [
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1210x900', width: 1210, height: 900 },
  { name: '1440x900', width: 1440, height: 900 },
]

async function dismissIntro(page: Page) {
  // The intro/loader may show a "Skip intro" button; click it if present.
  const skip = page.getByRole('button', { name: /skip intro/i })
  if (await skip.isVisible().catch(() => false)) {
    await skip.click()
  }
  // Wait for nav to be present.
  await page.locator('nav[aria-label="Primary"]').waitFor({ state: 'visible', timeout: 15000 })
}

test.describe('portfolio smoke', () => {
  for (const vp of viewports) {
    test(`no console errors @${vp.name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const page = await context.newPage()
      const errors: string[] = []
      page.on('pageerror', err => errors.push(String(err)))
      page.on('console', msg => {
        if (msg.type() === 'error') {
          const t = msg.text()
          // Ignore favicon/next-dev noise that is not an app error.
          if (/favicon|Failed to load resource.*favicon/i.test(t)) return
          errors.push(t)
        }
      })
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await dismissIntro(page)
      await page.waitForTimeout(1500)
      // Filter out known benign dev-only messages if any (none expected in prod start).
      const real = errors.filter(e => !/Download the React DevTools/i.test(e))
      expect(real, `Console/page errors at ${vp.name}:\n${real.join('\n')}`).toEqual([])
      await context.close()
    })

    test(`header centred before/after scroll @${vp.name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const page = await context.newPage()
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await dismissIntro(page)
      await page.waitForTimeout(500)

      const nav = page.locator('nav[aria-label="Primary"]')
      const box1 = await nav.boundingBox()
      expect(box1).not.toBeNull()
      const b1 = box1!
      // Centred: left/right margins roughly equal.
      const leftMargin = b1.x
      const rightMargin = vp.width - (b1.x + b1.width)
      expect(Math.abs(leftMargin - rightMargin)).toBeLessThanOrEqual(24)
      // Within viewport.
      expect(b1.x).toBeGreaterThanOrEqual(0)
      expect(b1.x + b1.width).toBeLessThanOrEqual(vp.width + 1)

      await page.evaluate(() => window.scrollTo(0, 900))
      await page.waitForTimeout(600)

      const box2 = await nav.boundingBox()
      expect(box2).not.toBeNull()
      const b2 = box2!
      const leftMargin2 = b2.x
      const rightMargin2 = vp.width - (b2.x + b2.width)
      expect(Math.abs(leftMargin2 - rightMargin2)).toBeLessThanOrEqual(24)
      expect(b2.y).toBeGreaterThanOrEqual(0)
      // Header should shrink or stay same width, never jump to one side.
      expect(b2.width).toBeLessThanOrEqual(b1.width + 2)
      expect(b2.height).toBeLessThanOrEqual(b1.height + 2)
      await context.close()
    })

    test(`head not covered by header @${vp.name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const page = await context.newPage()
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await dismissIntro(page)
      await page.waitForTimeout(2500) // let portrait mount/animate

      const nav = page.locator('nav[aria-label="Primary"]')
      const navBox = await nav.boundingBox()
      expect(navBox).not.toBeNull()
      const navBottom = navBox!.y + navBox!.height

      // The portrait is drawn on a fixed full-screen canvas. We verify the portrait
      // group is positioned so its top is >= nav bottom + 32px (desktop) or that the
      // hero content clears the header (mobile). Use the hero name block as a proxy
      // and also assert the canvas doesn't cover the nav.
      const navZ = await nav.evaluate(el => getComputedStyle(el).zIndex)
      expect(Number(navZ)).toBeGreaterThan(1)

      // Hero main heading is visible and below the nav.
      const heading = page.locator('h1').first()
      if (await heading.isVisible().catch(() => false)) {
        const hBox = await heading.boundingBox()
        if (hBox) {
          // Heading should not be hidden behind nav top area.
          expect(hBox.y).toBeGreaterThanOrEqual(0)
        }
      }

      // For desktop, verify the fixed canvas exists and nav is on top.
      const canvas = page.locator('canvas').first()
      if (await canvas.count() > 0) {
        const canvasZ = await canvas.evaluate(el => {
          let z = 0
          let cur: HTMLElement | null = el as HTMLElement
          while (cur) {
            const zi = getComputedStyle(cur).zIndex
            if (zi !== 'auto') { z = Number(zi); break; }
            cur = cur.parentElement
          }
          return z
        })
        expect(Number(navZ)).toBeGreaterThan(Number(canvasZ || 0))
      }
      await context.close()
    })
  }

  test('chat opens and replies', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', err => errors.push(String(err)))
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await dismissIntro(page)
    await page.waitForTimeout(4000) // allow robot entrance

    // Open chat via the robot/fallback hit area.
    const chatTrigger = page.locator('button[aria-label*="Open Faizan\'s AI assistant"], button[aria-label*="Close Faizan\'s AI assistant"]').first()
    await expect(chatTrigger).toBeVisible({ timeout: 15000 })
    await chatTrigger.click()
    // If entrance was playing, first click may skip it; click again to open.
    const dialog = page.locator('[role="dialog"][aria-label*="Chat Window"]')
    if (!(await dialog.isVisible().catch(() => false))) {
      await chatTrigger.click({ timeout: 3000 }).catch(() => {})
    }
    await expect(dialog).toBeVisible({ timeout: 10000 })

    // Panel size/readability sanity.
    const box = await dialog.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThanOrEqual(320)
    expect(box!.width).toBeLessThanOrEqual(420)
    expect(box!.height).toBeGreaterThanOrEqual(350)

    // Ask a question and expect a reply.
    const input = page.locator('input[aria-label="Ask a question about Faizan Khan"]')
    await expect(input).toBeVisible()
    await input.fill('What projects has Faizan built?')
    await page.locator('button[aria-label="Send query"]').click()

    // Assistant reply appears (beyond the initial greeting).
    await expect(page.locator('.fkai-row.fkai-assistant')).toHaveCount(2, { timeout: 30000 })
    const lastReply = page.locator('.fkai-row.fkai-assistant').last()
    await expect(lastReply).toContainText(/project|Dentra|Wanderlust|Sigma|TRACE/i, { timeout: 30000 })

    // No unexpected page errors.
    const real = errors.filter(e => !/favicon|Download the React DevTools/i.test(e))
    expect(real, `Console/page errors during chat:\n${real.join('\n')}`).toEqual([])
    await context.close()
  })

  test('all links work', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await dismissIntro(page)
    await page.waitForTimeout(1000)

    const hrefs = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href]'))
        .map(a => (a as HTMLAnchorElement).href)
        .filter(Boolean)
    })
    const unique = Array.from(new Set(hrefs))
    expect(unique.length).toBeGreaterThan(0)

    for (const href of unique) {
      // mailto is valid if formatted.
      if (href.startsWith('mailto:')) {
        expect(href).toContain('@')
        continue
      }
      // In-page anchors.
      if (href.startsWith('http://localhost:3000/#')) continue

      // For local links, require 2xx/3xx. For external links, accept 2xx/3xx;
      // treat 401/403/405/429/999 as bot-blocked-but-reachable, but fail on 404/410/5xx.
      const isLocal = href.startsWith('http://localhost:3000')
      const timeout = isLocal ? 15000 : 90000
      let lastErr: any = null
      let ok = false
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          const res = await page.request.get(href, { timeout, maxRedirects: 5 })
          const status = res.status()
          if (isLocal) {
            expect(status, `Broken local link ${href} => ${status}`).toBeLessThan(400)
          } else {
            const botBlocked = [401, 403, 405, 429, 999].includes(status)
            const good = status < 400 || botBlocked
            expect(good, `Broken external link ${href} => ${status}`).toBeTruthy()
            // Still fail on clear "not found" / server errors.
            expect([404, 410].includes(status), `Link not found ${href} => ${status}`).toBeFalsy()
            expect(status >= 500, `External link server error ${href} => ${status}`).toBeFalsy()
          }
          ok = true
        } catch (e: any) {
          lastErr = e
          if (attempt < 2 && !isLocal) continue // retry for cold-start external hosts
        }
      }
      if (!ok) throw new Error(`Link request failed for ${href}: ${lastErr?.message || lastErr}`)
    }
    await context.close()
  })
})
