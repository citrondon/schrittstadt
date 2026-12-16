// Use only the temporary Chromium context created below. This test crashes its own renderer.
import assert from 'node:assert/strict'
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const context = await browser.newContext({ viewport: { width: 1024, height: 720 } })
  context.setDefaultTimeout(10000)
  const base = 'http://127.0.0.1:18910/'
  const errors = []
  const open = async () => {
    const tab = await context.newPage()
    tab.on('pageerror', (err) => errors.push(err.message))
    await tab.goto(base)
    await tab.locator('#start:enabled').waitFor()
    return tab
  }
  let page = await open()
  const button = (name) => page.getByRole('button', { name, exact: true }).click()
  const read = () =>
    page.evaluate(async () => {
      const { openSave, sample } = await import('./game.js')
      const db = await openSave()
      const [rounds, run, city] = await db.read()
      db.close()
      return { count: rounds.length, active: run && sample(run), city }
    })
  await button('Manuell spielen')
  await button('Namen wählen')
  await page.locator('#town').fill('Testdorf')
  await button('Speichern')
  await button('Zum Ankleideraum')
  await button('Übernehmen')
  await button('Haus & Wappen gestalten')
  await button('Übernehmen')
  await button('Handy oder Uhr')
  await page.getByRole('button', { name: 'Handy koppeln', exact: true }).waitFor()
  await page.locator('#back10').click()
  await button('Manuell laufen')
  await page.locator('#start').click()
  // Advance only this test tab's elapsed training time. Let the real autosave timer fire.
  await page.evaluate(() => {
    const now = performance.now.bind(performance)
    performance.now = () => now() + 65000
  })
  let before
  for (let attempt = 0; attempt < 40; attempt++) {
    before = await read()
    if (before.active && before.city.meters >= 50) break
    await page.waitForTimeout(250)
  }
  assert.ok(before.active.speed > 0 && before.city.meters >= 50)
  const session = await context.newCDPSession(page)
  const crashed = page.waitForEvent('crash')
  session.send('Page.crash').catch(() => {})
  await crashed
  await page.close()
  page = await open()
  await page.getByRole('button', { name: 'Weiter', exact: true }).waitFor()
  const restored = await read()
  assert.equal(restored.count, 0)
  assert.ok(restored.city.meters >= before.city.meters)
  assert.equal(restored.active.meters, restored.city.meters)
  await page.locator('#other').click()
  await button('Runde speichern')
  await button('Quest · Weiter zum Park')
  await button('Park pflanzen')
  await button('Ortsschild enthüllen')
  await button('Zum Dorf')
  await page.reload()
  await page.locator('#start:enabled').waitFor()
  const saved = await read()
  assert.equal(saved.count, 1)
  assert.equal(saved.active, undefined)
  assert.equal(saved.city.meters, restored.city.meters)
  assert.equal(saved.city.founding.active, false)
  assert.equal(saved.city.awards.filter((a) => a === 'Stadtgründer').length, 1)
  assert.deepEqual(errors, [])
  console.log('First town, renderer crash, paused recovery, single award and reload OK')
} finally {
  await browser.close()
}
