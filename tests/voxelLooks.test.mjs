import test from 'node:test'
import assert from 'node:assert/strict'
import { initialStyle, options, swatches } from '../dist/looks.js'
import { choices, paints } from '../dist/heraldry.js'
import { hostModel, playerModel, hamsterModel, gardenModel } from '../dist/voxelLooks.js'

function collect(model, ...args) {
  const boxes = []
  model((...box) => boxes.push(box), ...args)
  return boxes
}
const host = (look, t = 0) => collect(hostModel, 0, 0, 0, { ...initialStyle(), ...look }, t)
const pet = (look, stride = 0, rank = 0, yaw = 0) =>
  collect(hamsterModel, 0, 0, 0, { ...initialStyle(), ...look }, rank, stride, yaw)

// Check physical contact in local model space, including at the extremes of motion.
function connected(boxes) {
  const bounds = boxes.map(([x, y, z, w, h, d, color]) => {
    assert.ok([x, y, z, w, h, d].every(Number.isFinite) && y >= 0 && w > 0 && h > 0 && d > 0)
    assert.match(color, /^#[0-9a-f]{6}$/i)
    return [x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2]
  })
  const reached = new Set([0])
  for (const index of reached) {
    const a = bounds[index]
    for (const [j, b] of bounds.entries()) {
      if (reached.has(j)) continue
      if ([0, 1, 2].every((k) => a[k] <= b[k + 3] + 1e-8 && b[k] <= a[k + 3] + 1e-8)) reached.add(j)
    }
  }
  assert.deepEqual(
    boxes.filter((_, i) => !reached.has(i)),
    [],
  )
}

test('Host wardrobe remains distinct under every hat and the wave never lifts a shoe', () => {
  for (const key of ['Hut', 'Brille', 'Rucksack', 'Haar', 'Haut', 'Schuhe', 'Hose', 'Jacke']) {
    const models = options[key].map((_, i) => JSON.stringify(host({ [key]: i })))
    assert.equal(new Set(models).size, options[key].length, key)
  }
  for (const Hut of options.Hut.keys()) {
    const cuts = new Set()
    for (const Frisur of options.Frisur.keys()) {
      const look = { Hut, Frisur, Brille: Frisur % 4, Rucksack: Frisur % 5 }
      const still = host(look)
      cuts.add(JSON.stringify(host({ Hut, Frisur })))
      for (const t of [-Math.PI / 8, Math.PI / 8]) {
        const waving = host(look, t)
        connected(waving)
        const shoes = (boxes) => boxes.filter((b) => b[6] === swatches.Schuhe[0])
        assert.equal(shoes(still).length, 2)
        assert.deepEqual(shoes(still), shoes(waving))
        assert.notDeepEqual(still, waving)
      }
    }
    assert.equal(cuts.size, options.Frisur.length)
  }
})

test('All hamster accessories stay attached while walking, including with automatic outfits', () => {
  for (const key of ['Fell', 'Mütze', 'Kostüm', 'Halstuch']) {
    const variants = options[key].map((_, i) => JSON.stringify(pet({ [key]: i })))
    assert.equal(new Set(variants).size, options[key].length, key)
  }
  for (const Mütze of options.Mütze.keys())
    for (const Kostüm of options.Kostüm.keys())
      for (const Halstuch of options.Halstuch.keys())
        for (const stride of [-1, 0, 1]) {
          const boxes = pet({ Mütze, Kostüm, Halstuch, Fell: Halstuch % 2 }, stride)
          connected(boxes)
          assert.equal(Math.min(...boxes.map((b) => b[1])), 0)
        }
  assert.deepEqual(pet({}, 0, 7), pet({ Kostüm: 1 }))
  assert.deepEqual(pet({}, 0, 9), pet({ Kostüm: 3 }, 0, 9))
  assert.deepEqual(pet({ Kostüm: 2, Fell: 2 }, 0, 9), pet({ Kostüm: 2, Fell: 2 }))
})

test('Turning the hamster rotates each centre and its box together', () => {
  const look = { Mütze: 3, Kostüm: 3, Halstuch: 4 }
  const turned = pet(look, 1, 0, Math.PI / 2)
  pet(look, 1).forEach(([x, y, z, ...rest], i) => {
    const [u, h, v, ...other] = turned[i]
    assert.ok(Math.abs(u - z) < 1e-8 && Math.abs(v + x) < 1e-8)
    assert.equal(y, h)
    assert.deepEqual(other.slice(0, 4), rest.slice(0, 4))
    assert.ok(Math.abs(other[4]) < 1e-8 && other[5] === 1)
  })
})

test('Four different garden shapes fit beside the door and below the window boxes', () => {
  const shapes = new Set()
  for (const type of choices.Garten.keys()) {
    const beds = collect(gardenModel, 0, 0, type)
    shapes.add(JSON.stringify(beds.map((box) => box.slice(0, 6))))
    for (const side of [-1, 1]) {
      const bed = beds.filter((b) => b[0] * side > 0)
      connected(bed)
      assert.ok(bed.some((b) => b[6] === paints.Garten[type]))
    }
    for (const [x, y, z, w, h, d] of beds) {
      assert.ok(Math.abs(x) - w / 2 >= 0.15 && Math.abs(x) + w / 2 <= 0.45)
      assert.ok(y + h < 0.26 && z + d / 2 <= 0.55)
    }
  }
  assert.equal(shapes.size, choices.Garten.length)
})

test('The controllable walker keeps both arms attached and one foot planted at every stride', () => {
  for (const stride of [-1, -0.5, 0, 0.5, 1]) {
    const boxes = collect(playerModel, 0, 0, 0, { ...initialStyle(), Rucksack: 4 }, 0, stride)
    connected(boxes)
    const shoes = boxes.filter((box) => box[6] === swatches.Schuhe[0])
    assert.equal(shoes.length, 2)
    assert.equal(Math.min(...shoes.map((box) => box[1])), 0)
    assert.equal(shoes[1][2] > shoes[0][2], stride > 0)
  }
})
