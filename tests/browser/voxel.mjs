// Run against the same isolated local server as menu.mjs. No account or real save is needed.
import assert from 'node:assert/strict'
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.goto('http://127.0.0.1:18910/looks.js')
  const result = await page.evaluate(async () => {
    document.body.innerHTML =
      '<style>.view8{width:640px;height:336px}</style><dialog id="dialog"></dialog><button id="placeAction"></button><canvas id="view" style="width:640px;height:360px"></canvas>'
    const { cardFor } = await import('/exchange.js')
    const { fresh } = await import('/city.js')
    const { upgradeWorld, point } = await import('/journey.js')
    const { visit, visitorWorld } = await import('/visits.js')
    const { createWorld } = await import('/voxel.js')
    const source = upgradeWorld(fresh())
    const profile = { publicId: crypto.randomUUID(), player: 'Lea', town: 'Abendrot' }
    Object.assign(source.style, {
      Frisur: 5,
      Hut: 1,
      Haar: 6,
      Brille: 2,
      Rucksack: 4,
      Fell: 1,
      Mütze: 1,
      Halstuch: 2,
      Kostüm: 1,
    })
    source.design.Garten = 2
    const modern = cardFor(source, profile)
    const old = cardFor(source, profile, null, true)
    source.plots[point(32, 33)] = { name: 'Windrad', level: 1 }
    const built = cardFor(source, profile)
    const cards = JSON.stringify([modern, built, old])
    const [city, crowded, legacy] = JSON.parse(cards).map(visitorWorld)
    const canvas = document.getElementById('view')
    const tip = document.createElement('span')
    const world = createWorld(canvas, tip, null, source.style)
    const gl = canvas.getContext('webgl2')
    const state = { city, climate: { season: 1, phase: 2, weather: 0 }, speed: 0, demo: false }
    function frame(t = 1) {
      world.draw(t, state)
      const pixels = new Uint8Array(canvas.width * canvas.height * 4)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return new Uint32Array(pixels.buffer)
    }
    const diff = (a, b) => a.reduce((n, value, i) => n + (value !== b[i]), 0)
    const first = frame()
    const repeat = diff(first, frame())
    const modes = [world.overhead()]
    source.style.Jacke = 3
    const visitor = diff(first, frame())
    source.style.Jacke = 0
    world.zoom(1.3)
    const zoomed = frame()
    const zoom = diff(first, zoomed)
    world.keyEvent({ key: 'v' }, true)
    modes.push(world.overhead())
    const ego = diff(zoomed, frame())
    world.keyEvent({ key: 'v', repeat: true }, true)
    modes.push(world.overhead())
    world.keyEvent({ key: 'v' }, false)
    world.keyEvent({ key: 'v' }, true)
    modes.push(world.overhead())
    const restored = diff(zoomed, frame())
    world.zoom(1 / 1.3)
    city.style.Hut = 2
    const hat = diff(first, frame())
    city.style.Hut = 1
    city.style.Kostüm = 3
    const suit = diff(first, frame())
    city.style.Kostüm = 1
    city.design.Garten = 3
    const garden = diff(first, frame())
    world.keyEvent({ key: 'ArrowRight' }, true)
    const turn = diff(first, frame(1.08))
    world.reset()
    state.city = crowded
    world.enter(-1)
    const second = frame()
    crowded.style.Hut = 2
    const fallback = diff(second, frame())
    // Exercise both lighting batches and lower detail on a populated street.
    for (const [x, name] of [
      [29, 'Bäckerei'],
      [30, 'Park'],
      [33, 'Laterne'],
      [34, 'Café'],
      [35, 'Fabrik'],
    ])
      crowded.plots[point(x, 31)] = { name, level: 1 }
    crowded.people = 28
    crowded.revision++
    const street = frame()
    state.climate.phase = 6
    const night = frame()
    const lights = diff(street, night)
    state.climate.season = 4
    const snow = diff(night, frame())
    crowded.preferences.quality = 0
    const economy = frame()
    const moving = diff(economy, frame(1.08))
    const economyWidth = canvas.width
    state.climate.phase = 2
    state.climate.season = 1
    crowded.preferences.quality = 2
    const daylight = diff(street, frame())
    world.dispose()
    // The local first-person view also draws the dressed hamster, including inside the house.
    const localCanvas = canvas.cloneNode()
    canvas.replaceWith(localCanvas)
    const local = createWorld(localCanvas, tip, () => false)
    state.city = source
    local.draw(1, state)
    // A block behind the first-person camera should not add thousands of
    // instances. Turn around and verify the same block is actually rendered.
    const localGL = localCanvas.getContext('webgl2')
    const drawInstances = localGL.drawElementsInstanced.bind(localGL)
    let boxes = 0
    localGL.drawElementsInstanced = (...args) => {
      if (args[1] === 36) boxes += args[4]
      drawInstances(...args)
    }
    const count = (t) => {
      boxes = 0
      local.draw(t, state)
      return boxes
    }
    source.land = 5
    source.revision++
    local.keyEvent({ key: 'v' }, true)
    const empty = count(1)
    for (let z = 48; z < 57; z++)
      for (let x = 35; x < 47; x++) source.plots[point(x, z)] = { name: 'Fabrik', level: 1 }
    source.revision++
    const behind = count(1)
    local.keyEvent({ key: 'ArrowRight' }, true)
    for (let i = 1; i <= 20; i++) count(1 + i * 0.08)
    local.keyEvent({ key: 'ArrowRight' }, false)
    const facing = count(2.6)
    local.keyEvent({ key: 'v' }, true)
    local.enter(0)
    local.draw(2, state)
    modes.push(local.overhead())
    local.keyEvent({ key: 'v' }, true)
    local.keyEvent({ key: 'e' }, true)
    local.draw(3, state)
    modes.push(local.overhead())
    local.reset()
    local.dispose()
    window.openVisit = (index) => {
      const dialog = document.getElementById('dialog')
      const ui = {
        city: () => source,
        show(_title, html) {
          dialog.innerHTML = html
          dialog.showModal()
        },
        parent() {},
        close: () => dialog.close(),
      }
      visit(ui, JSON.parse(cards)[index], () => {})
    }
    return {
      repeat,
      empty,
      behind,
      facing,
      lights,
      snow,
      moving,
      economyWidth,
      daylight,
      modes,
      visitor,
      zoom,
      ego,
      restored,
      hat,
      suit,
      garden,
      turn,
      fallback,
      colors: new Set(first).size,
      legacyHat: legacy.style.Hut,
      unchanged: cards === JSON.stringify([modern, built, old]),
      error: gl.getError() || localCanvas.getContext('webgl2').getError(),
    }
  })
  assert.equal(result.error, 0)
  assert.equal(result.repeat, 0)
  assert.ok(result.empty > 0 && result.behind <= result.empty + 100, JSON.stringify(result))
  assert.ok(result.facing > result.behind + 1000, JSON.stringify(result))
  assert.ok(result.lights > 10000 && result.snow > 1000 && result.moving > 0)
  assert.equal(result.economyWidth, 380)
  assert.equal(result.daylight, 0)
  assert.deepEqual(result.modes, [true, false, false, true, false, true])
  assert.equal(result.restored, 0)
  assert.equal(result.legacyHat, 0)
  assert.equal(result.unchanged, true)
  assert.ok(result.colors > 50)
  for (const key of ['visitor', 'zoom', 'ego', 'hat', 'suit', 'garden', 'turn', 'fallback'])
    assert.ok(result[key] > 0, JSON.stringify(result))
  for (const index of [0, 1, 2]) {
    await page.evaluate((n) => window.openVisit(n), index)
    await page.locator('#walk8').click()
    await page.waitForFunction(
      () => document.querySelector('#world8')?.width > 300 && !document.querySelector('#world8').hidden,
    )
    await page.locator('#plus8').click()
    await page.keyboard.press('v')
    assert.ok(await page.locator('#minus8').isHidden())
    await page.keyboard.press('v')
    await page.locator('#minus8').click()
    await page.keyboard.press('ArrowLeft')
    await page.locator('#map8').click()
    assert.ok(await page.locator('#plan8').isVisible())
    await page.evaluate(() => document.getElementById('dialog').close())
    await page.waitForFunction(() => !document.querySelector('dialog').open)
  }
  assert.deepEqual(errors, [])
  console.log('3D visits, alternate greeting spot, legacy card, local view and wardrobe pixels OK', result)
} finally {
  await browser.close()
}
