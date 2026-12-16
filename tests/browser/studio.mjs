// Use the same isolated local server and disposable browser profile as menu.mjs.
import assert from 'node:assert/strict'
import { initialStyle, options } from '../../dist/looks.js'
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  const $ = (s) => page.locator(s)
  const click = (s) => $(s).click()
  const pick = (id, label) =>
    $('#' + id + ' button')
      .filter({ hasText: new RegExp('^' + label + '$') })
      .click()
  const open = async () => {
    await $('#start:enabled').waitFor()
    await page.keyboard.press('Escape')
    await click('[data-group="team"]')
    await click('#content [data-go="studio"]')
    await $('#lookView').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const saved = () =>
    page.evaluate(async () => {
      const { openSave } = await import('/game.js')
      const db = await openSave()
      const [, , city] = await db.read()
      db.close()
      return { style: city.style, outfits: city.outfits }
    })
  await page.goto('http://127.0.0.1:18910/')
  await page.getByRole('button', { name: 'Überspringen', exact: true }).click()
  await open()
  for (const [width, height] of [
    [1280, 850],
    [1024, 720],
    [720, 480],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
    [412, 732],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height })
    const check = async () => {
      const issues = await page.evaluate(() => {
        const dialog = document.querySelector('#dialog')
        const bounds = dialog.getBoundingClientRect()
        const issues = []
        if (dialog.scrollWidth > dialog.clientWidth || dialog.scrollHeight > dialog.clientHeight + 1)
          issues.push('dialog overflow')
        for (const id of ['heading', 'lookView', 'poses', 'need86', 'apply86', 'cancel86', 'dice86']) {
          const el = document.getElementById(id)
          const r = el.getBoundingClientRect()
          if (
            r.top < bounds.top ||
            r.bottom > bounds.bottom ||
            r.left < bounds.left ||
            r.right > bounds.right ||
            !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
            issues.push(id)
        }
        const preview = document.getElementById('lookView')
        if (Math.abs(preview.clientWidth / preview.clientHeight - 208 / 112) > 0.05)
          issues.push('aspect ratio')
        return issues
      })
      assert.deepEqual(issues, [], width + 'x' + height + ' ' + issues.join(','))
    }
    await check()
    await pick('items86', 'Renntrikot')
    await check()
    assert.equal(await $('#apply86').isDisabled(), true)
    assert.equal(await $('#slots button:last-child:disabled').count(), 3)
    assert.match(await $('#need86').textContent(), /Jacke.*Renntrikot.*Freundesduell/)
    await pick('items86', 'Sonne')
    await check()
    await click('#slots > div:last-child button:last-child')
    await check()
  }
  await page.setViewportSize({ width: 1280, height: 850 })
  await click('#cancel86')
  await click('#content [data-go="studio"]')
  assert.equal(await $('#slots button:first-child:disabled').count(), 3)
  const visited = await page.evaluate(() => {
    const values = {}
    const buttons = (id) => [...document.querySelectorAll('#' + id + ' button')]
    for (let i = 0; i < 3; i++) {
      buttons('groups')[i].click()
      for (let j = 0; j < buttons('parts').length; j++) {
        const part = buttons('parts')[j]
        part.click()
        values[part.textContent] = buttons('items86').map((b) => b.textContent)
        for (let k = 0; k < values[part.textContent].length; k++) {
          buttons('items86')[k].click()
          if (buttons('items86')[k].getAttribute('aria-pressed') !== 'true') throw Error(part.textContent)
        }
        buttons('items86')[0].click()
      }
    }
    return values
  })
  assert.deepEqual(visited, options)
  await pick('poses', 'Schlafen')
  await pick('poses', 'Jubeln')
  await pick('groups', 'Extras')
  await pick('parts', 'Laufstil')
  await pick('items86', 'Gleiten')
  assert.equal(await $('#poses [aria-pressed=true]').textContent(), 'Laufen')
  await pick('items86', 'Normal')
  await pick('groups', 'Figur')
  await pick('items86', 'Lagune')
  await pick('parts', 'Frisur')
  await pick('items86', 'Lang')
  await pick('groups', 'Extras')
  await pick('items86', 'Ohne')
  await pick('parts', 'Rucksack')
  await pick('items86', 'Ohne')
  await pick('groups', 'Hamster')
  await pick('items86', 'Panda')
  const expected = { ...initialStyle(), Haar: 6, Frisur: 5, Hut: 1, Rucksack: 3, Fell: 1 }
  await click('#slots > div:first-child button:last-child')
  await pick('items86', 'Zimt')
  await click('#slots > div:nth-child(2) button:last-child')
  await pick('items86', 'Silber')
  await click('#slots > div:last-child button:last-child')
  const outfits = [expected, { ...expected, Fell: 3 }, { ...expected, Fell: 5 }]
  await click('#dice86')
  assert.equal(await $('#apply86').isEnabled(), true)
  await click('#slots > div:first-child button:first-child')
  await click('#apply86')
  await $('#lookView').waitFor({ state: 'detached' })
  await page.reload()
  await open()
  assert.deepEqual(await saved(), { style: expected, outfits })
  await pick('groups', 'Hamster')
  for (const [index, label] of ['Panda', 'Zimt', 'Silber'].entries()) {
    await click('#slots > div:nth-child(' + (index + 1) + ') button:first-child')
    assert.equal(await $('#items86 [aria-pressed=true]').textContent(), label)
  }
  await pick('groups', 'Figur')
  await pick('parts', 'Jacke')
  await pick('items86', 'Jeans')
  await click('#slots > div:first-child button:last-child')
  await click('#cancel86')
  assert.deepEqual(await saved(), { style: expected, outfits })
  await click('#content [data-go="design"]')
  await $('#postcard').waitFor()
  assert.equal(await $('#townApply').isVisible(), true)
  assert.deepEqual(errors, [])
  console.log('Wardrobe options, visible controls, locks, favorites, cancel and reload OK')
} finally {
  await browser.close()
}
