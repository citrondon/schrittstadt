// Run against the isolated server used by tests/browser/menu.mjs.
import assert from 'node:assert/strict'
import { baseDesign, choices } from '../../dist/heraldry.js'

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  const click = (s) => page.locator(s).click()
  const pick = (id, name) =>
    page
      .locator('#town' + id + ' button')
      .filter({ hasText: new RegExp('^' + name + '$') })
      .click()
  const enter = async () => {
    await page.locator('#start:enabled').waitFor()
    await page.keyboard.press('Escape')
    await click('[data-group="team"]')
    await click('#content [data-go="design"]')
    await page.evaluate(() => document.fonts.ready)
  }
  const saved = () =>
    page.evaluate(async () => {
      const { openSave } = await import('/game.js')
      const db = await openSave()
      const [, , city] = await db.read()
      db.close()
      return city.design
    })
  await page.goto('http://127.0.0.1:18910/')
  await page.getByRole('button', { name: 'Überspringen', exact: true }).click()
  await enter()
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
        const issues = []
        if (dialog.scrollWidth > dialog.clientWidth || dialog.scrollHeight > dialog.clientHeight + 1)
          issues.push('dialog overflow')
        for (const el of dialog.querySelectorAll(
          '#postcard,#townGroups button,#townParts button,#need86,.bar86 button',
        )) {
          const r = el.getBoundingClientRect()
          if (
            !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) ||
            el.scrollWidth > el.clientWidth + 1
          )
            issues.push(el.id || el.textContent)
        }
        for (const button of dialog.querySelectorAll('.atelier button,.bar86 button')) {
          const label = document.createRange()
          label.selectNodeContents(button.lastChild)
          if (label.getClientRects().length > 1 || button.scrollWidth > button.clientWidth + 1)
            issues.push('label: ' + button.textContent)
        }
        const preview = document.querySelector('#postcard')
        if (Math.abs(preview.clientWidth / preview.clientHeight - 208 / 112) > 0.05)
          issues.push('distorted preview')
        return issues
      })
      assert.deepEqual(issues, [], width + 'x' + height + ' ' + issues.join(','))
    }
    await check()
    await pick('Items', 'Pfote')
    assert.ok(await page.locator('#townApply').isDisabled())
    assert.match(await page.locator('#need86').textContent(), /Symbol.*Pfote.*500 m/)
    await check()
    await click('#reset86')
    assert.ok(await page.locator('#reset86').isDisabled())
    assert.ok(await page.locator('#townApply').isEnabled())
    await check()
    await pick('Parts', 'Stadtfarbe')
    await check()
    await pick('Groups', 'Garten')
    await check()
    await pick('Parts', 'Fahne')
    await check()
    await pick('Groups', 'Wappen')
  }
  await page.setViewportSize({ width: 1280, height: 850 })
  const visited = await page.evaluate(() => {
    const result = {}
    const buttons = (id) => [...document.querySelectorAll('#town' + id + ' button')]
    for (let i = 0; i < buttons('Groups').length; i++) {
      buttons('Groups')[i].click()
      for (let j = 0; j < buttons('Parts').length; j++) {
        const part = buttons('Parts')[j]
        part.click()
        result[part.textContent] = buttons('Items').map((b) => b.textContent)
        for (let k = 0; k < buttons('Items').length; k++) {
          buttons('Items')[k].click()
          if (buttons('Items')[k].getAttribute('aria-pressed') !== 'true') throw Error(part.textContent)
        }
        buttons('Items')[0].click()
      }
    }
    return result
  })
  assert.deepEqual(visited, choices)
  await pick('Items', 'Freundschaft')
  assert.match(await page.locator('#need86').textContent(), /Fahne.*Freundschaft.*Partnerstadt/)
  assert.ok(await page.locator('#townApply').isDisabled())
  await click('#reset86')
  const expected = {
    ...baseDesign(),
    Symbol: 3,
    Form: 1,
    Stadtfarbe: 2,
    Dach: 2,
    Fassade: 4,
    Tür: 1,
    Garten: 2,
  }
  for (const [group, keys] of [
    ['Wappen', ['Symbol', 'Form', 'Stadtfarbe']],
    ['Haus', ['Dach', 'Fassade', 'Tür']],
    ['Garten', ['Garten']],
  ]) {
    await pick('Groups', group)
    for (const k of keys) {
      await pick('Parts', k)
      await pick('Items', choices[k][expected[k]])
    }
  }
  await click('#townApply')
  await page.locator('#postcard').waitFor({ state: 'detached' })
  await page.reload()
  await enter()
  assert.deepEqual(await saved(), expected)
  assert.equal(await page.locator('#motto86').textContent(), 'Stern · Brombeere')
  await pick('Items', 'Blatt')
  await click('#reset86')
  assert.equal(await page.locator('#townItems [aria-pressed=true]').textContent(), 'Stern')
  await pick('Items', 'Herz')
  await click('#cancel86')
  assert.deepEqual(await saved(), expected)
  assert.deepEqual(errors, [])
  console.log('Town editor options, controls, locks, reset, cancel and reload OK')
} finally {
  await browser.close()
}
