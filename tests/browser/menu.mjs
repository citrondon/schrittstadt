// Start a separate test server with SCHRITTSTADT_PORT=18910 and an isolated home.
import assert from 'node:assert/strict'
import { groups } from '../../dist/catalog.js'
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
const base = 'http://127.0.0.1:18910/'
const errors = []
page.on('pageerror', (e) => {
  errors.push(e)
  console.error(e.stack)
})
page.setDefaultTimeout(5000)
let card,
  calls = 0
await page.route('**/*', async (r) => {
  const url = r.request().url()
  if (url.startsWith(base + 'setup/'))
    return r.fulfill({ json: { adb: true, pairing: [], connect: [], reachable: true } })
  if (url.startsWith(base)) return r.continue()
  if (new URL(url).hostname.endsWith('.supabase.co')) {
    const { args, cmd } = r.request().postDataJSON()
    assert.equal(cmd, 'sync')
    calls++
    if (args.card) card = { ...args.card, player: 'Alex', town: 'Testdorf', id: crypto.randomUUID() }
    return r.fulfill({
      json: {
        now: Date.now(),
        id: 'me',
        score: 40,
        total: 90,
        stock: [0, 0, 0],
        mail: [],
        friends: [{ card, id: 'friend', status: 'run', score: 12, total: 90, bridge: 35, record: [0, 0, 0] }],
        race: {
          state: 'live',
          id: 'test',
          host: 'me',
          guest: 'friend',
          starts: Date.now() - 4000,
          x: 12,
          y: 14,
        },
      },
    })
  }
  return r.abort()
})
const one = (s) => page.locator(s)
const press = (key) => page.keyboard.press(key)
const click = (s) => one(s).click()
const button = (name) => page.getByRole('button', { name, exact: true }).click()
const heading = async (title) => assert.equal(await one('#heading').innerText(), title)
const group = (id) => click('[data-group="' + id + '"]')
const item = (id) => click('#content [data-go="' + id + '"]')
const esc = () => press('Escape')
try {
  await page.goto(base)
  await one('#start:enabled').waitFor()
  await button('Manuell spielen')
  await button('Überspringen')
  await one('#dialog').waitFor({ state: 'hidden' })
  await esc()
  for (const [width, height] of [
    [1280, 850],
    [1920, 1080],
    [1024, 720],
    [720, 640],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(
      await one('#dialog').evaluate(
        (d) => d.scrollWidth === d.clientWidth && d.scrollHeight === d.clientHeight,
      ),
      String(width),
    )
    assert.ok(await one('#results10').evaluate((d) => d.scrollHeight <= d.clientHeight + 1), String(width))
    assert.equal(await one('.tile10').count(), 8)
  }
  await page.setViewportSize({ width: 1280, height: 850 })
  for (const g of groups) {
    await group(g.id)
    await heading(g.title)
    for (const entry of g.items) {
      if (['demo', 'Demo-Labor', 'screen', 'sound', 'tutorial'].includes(entry.id)) continue
      const dest = one('#content [data-go="' + entry.id + '"]')
      if (await dest.isDisabled()) {
        assert.ok(['weekly', 'mail', 'bridge', 'duel'].includes(entry.id))
        continue
      }
      await dest.click()
      assert.ok(!(await one('#dialog').evaluate((d) => d.classList.contains('list10'))), entry.id)
      assert.equal(await one('#back10').isVisible(), true, entry.id)
      assert.equal(await one('#dialog').evaluate((d) => d.scrollWidth - d.clientWidth), 0, entry.id)
      await esc()
      await heading(g.title)
      assert.equal(await page.evaluate(() => document.activeElement.dataset.go), entry.id)
    }
    await esc()
    await heading('Spielmenü')
    console.log(g.title, 'OK')
  }
  await one('#find10').fill('Puls')
  await press('Enter')
  await heading('Handy oder Uhr')
  await button('Uhr einrichten & prüfen')
  await button('Bereits gekoppelt')
  await one('#wizard')
    .getByText(/2 \/ 3/)
    .waitFor()
  await esc()
  await one('#wizard')
    .getByText(/1 \/ 3/)
    .waitFor()
  await esc()
  await heading('Handy oder Uhr')
  await esc()
  assert.equal(await one('#find10').inputValue(), 'Puls')
  await one('#find10').fill('Outfit')
  await click('#results10 [data-pin=studio]')
  await esc()
  assert.equal(await one('#pinPanel').isVisible(), false)
  await click('#results10 [data-pin=studio]')
  await click('[data-slot="1"]')
  await click('.close')
  await page.reload()
  await one('#start:enabled').waitFor()
  await click('#quick10 [data-go=studio]')
  await click('#dice86')
  let rejected = false
  page.once('dialog', async (d) => {
    rejected = true
    await d.dismiss()
  })
  await esc()
  assert.ok(rejected)
  await heading('Ankleideraum')
  await click('#cancel86')
  await one('#dialog').waitFor({ state: 'hidden' })
  for (const [key, title] of [
    ['b', 'Stadtviertel'],
    ['r', 'Drache'],
    ['F8', 'Freundschaftsbahnhof'],
    ['u', 'Planet'],
  ]) {
    await press(key)
    await heading(title)
    await esc()
    await one('#dialog').waitFor({ state: 'hidden' })
  }
  await press('F8')
  await button('Meine Stadt verschicken')
  await esc()
  await heading('Freundschaftsbahnhof')
  await esc()
  await click('#profile')
  await button('Profil bearbeiten')
  await one('#player').fill('Test')
  page.once('dialog', (d) => d.dismiss())
  await click('.close')
  await one('#player').waitFor()
  page.once('dialog', (d) => d.accept())
  await esc()
  await heading('Spielerprofile')
  await esc()
  await click('#other')
  await esc()
  await group('friends')
  assert.equal(await one('.items10 [data-go]:enabled').count(), 0)
  await esc()
  await group('options')
  await item('Demo-Labor')
  await button('Live simulieren')
  await one('#mode')
    .getByText(/112 bpm/)
    .waitFor()
  await click('#other')
  await click('#start')
  await esc()
  assert.equal(await one('[data-go=quit]').count(), 0)
  await group('options')
  assert.ok(await one('#content [data-go=demo]').isDisabled())
  await click('.close')
  await click('#other')
  await button('Runde speichern')
  await one('#start:enabled').waitFor()
  await click('.close')
  await page.evaluate(() =>
    localStorage.setItem(
      'schrittstadt.online.9.default',
      JSON.stringify({ id: 'me', token: 'test', enabled: true, visible: true }),
    ),
  )
  await page.reload()
  await one('#start:enabled').waitFor()
  await press('F8')
  await button('Online-Freunde')
  await one('#online9').getByText('Live · Alex').waitFor()
  await click('.close')
  await esc()
  await group('friends')
  for (const route of ['duel', 'bridge', 'weekly', 'mail', 'code']) {
    await item(route)
    if (['duel', 'bridge'].includes(route)) {
      await button('Zur Stadt')
      await heading('Testdorf')
      await esc()
      await button('Zur Stadt')
      await esc()
    }
    await esc()
    await heading('Freunde')
  }
  assert.ok(calls > 0)
  assert.deepEqual(errors, [])
  console.log('Navigation, watch, favorites, demo, training and simulated friends OK')
} catch (error) {
  console.error((await one('#dialog').innerText()).slice(0, 320))
  throw error
} finally {
  await browser.close()
}
