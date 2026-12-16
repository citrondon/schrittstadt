import { test } from 'node:test'
import assert from 'node:assert/strict'
import { use, ctx } from '../dist/scenery.js'
import { walker } from '../dist/scene.js'
import { hamster } from '../dist/art.js'
import { initialStyle, options } from '../dist/looks.js'

// Record the actual pixel runs without a browser. Ignore translucent ground shadows.
function pixels(draw) {
  const prior = ctx
  const rows = new Map()
  use({
    save() {},
    restore() {},
    fillText() {},
    fillRect(x, y, w, h) {
      assert.ok(this.fillStyle, 'Each sprite pixel must have a palette entry')
      if (/^#.{8}$/.test(this.fillStyle)) return
      for (let j = y; j < y + h; j++) {
        if (!rows.has(j)) rows.set(j, new Map())
        for (let i = x; i < x + w; i++) rows.get(j).set(i, this.fillStyle)
      }
    },
  })
  try {
    draw()
    return rows
  } finally {
    use(prior)
  }
}
function figure(changes, phase = -1, scale = 1) {
  return pixels(() => walker(0, 0, phase, scale, false, false, { ...initialStyle(), ...changes }))
}
test('Every gait keeps the torso connected to the legs in the preview and in the game', () => {
  for (const scale of [1, 1.35, 1.5, 2.75])
    for (const Laufstil of options.Laufstil.keys())
      for (const phase of [-1, 0, 1, 2, 3]) {
        const rows = figure({ Laufstil, Rucksack: 3 }, phase, scale)
        const top = Math.min(...rows.keys())
        const bottom = Math.max(...rows.keys())
        assert.equal(bottom - top + 1, Math.round(24 * scale))
        for (let y = top + 1; y <= bottom; y++)
          assert.ok(
            [...rows.get(y).keys()].some((x) => rows.get(y - 1).has(x)),
            'gap at ' + y,
          )
      }
})
test('Hair, headwear, rucksacks and shoe colors stay on their own layers', () => {
  const base = figure({})
  for (const Haar of options.Haar.keys()) {
    const changed = figure({ Haar })
    for (let y = -14; y < 0; y++) assert.deepEqual(changed.get(y), base.get(y))
  }
  assert.ok(base.get(-20).has(7))
  assert.ok(!figure({ Hut: 1 }).get(-20).has(7), 'no leftover cap brim')
  assert.ok(!figure({ Rucksack: 3 }).get(-10).has(-6))
  for (const Hut of options.Hut.keys()) {
    const styles = new Set()
    for (const Frisur of options.Frisur.keys()) {
      const rows = figure({ Hut, Frisur })
      styles.add(JSON.stringify([...rows].map(([y, row]) => [y, [...row].sort()])))
    }
    assert.equal(styles.size, options.Frisur.length)
  }
})
test('Explicit hamster costumes override rank clothing and leave one pirate eye visible', () => {
  function dress(previewTier, Kostüm, Mütze = 0) {
    const city = { previewTier, style: { ...initialStyle(), Kostüm, Mütze }, bonus: [] }
    return pixels(() => hamster(0, 0, 0, { city, speed: 3, stridePhase: 0 }))
  }
  const pirate = dress(9, 1)
  assert.equal(pirate.get(-17).get(5), '#fff2ca')
  assert.notEqual(pirate.get(-17).get(-3), '#fff2ca')
  const has = (rows, color) => [...rows.values()].some((row) => [...row.values()].includes(color))
  assert.ok(!has(pirate, '#a2edfc'))
  assert.ok(has(dress(9, 0), '#a2edfc'))
  assert.ok(has(dress(4, 2), '#ac78ed'))
  assert.ok(!has(dress(4, 2, 2), '#ac78ed'))
  assert.ok(has(dress(4, 2, 2), '#fdb44b'))
  assert.ok(has(dress(4, 2, 2), '#8556cf'))
})
