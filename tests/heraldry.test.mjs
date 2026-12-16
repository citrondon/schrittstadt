import test from 'node:test'
import assert from 'node:assert/strict'
import { baseDesign, choices, flag, paints, signboard } from '../dist/heraldry.js'
import { cottage, flowerBed } from '../dist/village.js'
import { ctx, use } from '../dist/scenery.js'

function drawing() {
  const rects = [],
    fallback = []
  return {
    rects,
    fallback,
    save() {},
    restore() {},
    translate(x, y) {
      assert.ok(Number.isInteger(x) && Number.isInteger(y))
    },
    scale(x, y) {
      assert.ok(Number.isInteger(x) && Number.isInteger(y))
    },
    fillRect(x, y, w, h) {
      assert.ok([x, y, w, h].every(Number.isInteger))
      assert.ok(w > 0 && h > 0)
      rects.push([x, y, w, h, this.fillStyle])
    },
    fillText(...args) {
      fallback.push(args)
    },
  }
}

test('Town and population use distinct pixel rows with space inside the frame', () => {
  for (const name of ['Schrittstadt', 'Köln', 'Bad-Höhe', 'Südtor 12']) {
    for (const people of [3, 42, 123, 1000]) {
      const g = drawing()
      signboard(g, baseDesign(), name, people, 12.5, 92.8, 31)
      assert.equal(g.fallback.length, 0)
      for (const [color, top] of [
        ['#fffbde', -33],
        ['#baf5ec', -22],
      ]) {
        const glyphs = g.rects.filter((r) => r[4] === color)
        assert.ok(glyphs.length > 30)
        assert.ok(glyphs.every(([x, y]) => x >= -25 && x <= 46 && y >= top && y < top + 7))
      }
    }
  }
})

test('Unusual or long town names are preserved within the available width', () => {
  for (const name of ['港町', 'Die große Stadt am Meer']) {
    const g = drawing()
    signboard(g, baseDesign(), name, 3, 0, 0)
    assert.deepEqual(g.fallback, [[name.toUpperCase(), 11, -26, 71]])
  }
})

test('Both flag variants use aligned pixels and keep the emblem steady in the wind', () => {
  for (const Fahne of [0, 1])
    for (const Form of choices.Form.keys()) {
      const design = { ...baseDesign(), Fahne, Form }
      const frame = (t) => {
        const g = drawing()
        flag(g, design, 0, 0, t)
        return g.rects
      }
      const a = frame(0),
        b = frame(1)
      assert.notDeepEqual(a, b)
      const symbol = (r) => r[4] === '#fff7ca'
      assert.ok(a.filter(symbol).length > 20)
      assert.deepEqual(a.filter(symbol), b.filter(symbol))
    }
})

test('Both front beds retain every blossom when the house is drawn', () => {
  const prior = ctx
  function blooms(color, draw) {
    const visible = new Set()
    use({
      fillRect(x, y, w, h) {
        for (let j = y; j < y + h; j++)
          for (let i = x; i < x + w; i++) {
            const point = i + ',' + j
            if (this.fillStyle === color) visible.add(point)
            else visible.delete(point)
          }
      },
    })
    draw()
    return visible
  }
  try {
    for (const [Garten, color] of paints.Garten.entries()) {
      const expected = blooms(color, () => flowerBed(0, 0, Garten))
      const actual = blooms(color, () => cottage(0, 0, 0, 0, { ...baseDesign(), Garten }))
      assert.ok(expected.size > 0)
      for (const side of [-1, 1]) {
        const half = [...actual].filter((point) => Math.sign(Number(point.split(',')[0])) === side)
        assert.equal(half.length, expected.size, choices.Garten[Garten])
      }
    }
  } finally {
    use(prior)
  }
})
