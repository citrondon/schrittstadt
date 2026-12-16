// Only run in an ephemeral browser profile on an isolated local test server.
import assert from 'node:assert/strict'
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const base = 'http://127.0.0.1:18910/'
  page.setDefaultTimeout(7500)
  await page.goto(base)
  const button = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.route('**/setup/**', (route) =>
    route.fulfill({
      json: {
        adb: true,
        device: '192.168.1.23:1111',
        host: '192.168.1.8',
        pairing: [],
        connect: [],
        reachable: true,
      },
    }),
  )
  await button('Mit Smartwatch')
  await button('Verbindung prüfen')
  await button('Zum Live-Test')
  await page.locator('#stride').waitFor()
  await page.locator('.close').click()
  await page.locator('#watch').click()
  await page.locator('#stride').fill('73.2')
  await page.locator('#weight').fill('78')
  await button('Handy koppeln')
  await page.locator('#back10').click()
  assert.equal(await page.locator('#stride').inputValue(), '73.2')
  assert.equal(await page.locator('#weight').inputValue(), '78')
  await page.locator('.close').click()
  await page.reload()
  await page.locator('#start:enabled').waitFor()
  const result = await page.evaluate(async () => {
    const { openSave, newRun } = await import('./game.js')
    const { backupData, migrate } = await import('./city.js')
    const { upgradeWorld } = await import('./journey.js')
    const a = await openSave(crypto.randomUUID()),
      b = await openSave(crypto.randomUUID())
    const old = newRun(3)
    old.elapsed = 60000
    const active = newRun(4)
    active.elapsed = 10000
    const city = upgradeWorld(migrate([old], active), [old])
    await a.finish(old, city)
    await a.save(active, city)
    const fresh = upgradeWorld(migrate([]), [])
    await b.save(null, fresh)
    let aborted = false
    try {
      await a.restore([{ invalid: () => {} }], null, fresh, 73.2)
    } catch {
      aborted = true
    }
    if (!aborted || (await a.read())[0].length !== 1) throw Error('Partial import')
    await a.restore([], null, fresh, 73.2)
    const [backup] = await a.backup()
    backupData(backup)
    await a.restore(backup.rounds, backup.active, backup.city, 70)
    const [history, run, restored] = await a.read()
    const [other, otherRun, otherCity] = await b.read()
    a.close()
    b.close()
    const { checks } = await import('./phoneSetup.js')
    const state = {
      active: true,
      paired: true,
      pairedNow: true,
      pairAge: 7000,
      samplePhone: true,
      age: 90000,
      sample: { steps: 38 },
    }
    return {
      stride: backup.stride,
      history: history.length,
      elapsed: run.elapsed,
      meters: restored.meters,
      independent: !other.length && !otherRun && otherCity.meters === 0,
      stale: Object.fromEntries(checks(state)),
      saved: Object.fromEntries(checks({ active: true, paired: true })),
      watch: Object.fromEntries(checks({ ...state, samplePhone: false, age: 100 })),
    }
  })
  assert.equal(result.stride, 73.2)
  assert.equal(result.history, 1)
  assert.equal(result.elapsed, 10000)
  assert.ok(result.meters > 61 && result.independent)
  assert.equal(result.stale.Sensor, 'Keine neuen Daten')
  assert.equal(result.saved.Netzwerk, 'Unbestätigt')
  assert.equal(result.watch['Erste Schritte'], 'Wartet')
  console.log('Calibration, backup/restore, active round, profiles and stale diagnostics OK')
} finally {
  await browser.close()
}
