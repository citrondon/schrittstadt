import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../dist/city.js'
import { goals } from '../dist/game.js'
import { point } from '../dist/journey.js'
import { streetBuilding, treeModel } from '../dist/voxelTown.js'
import { streetRoutes, streetLife } from '../dist/voxelWalks.js'

function building(name, level = 1, evening = false, detail = true) {
  const boxes = [],
    lights = []
  streetBuilding(
    (...b) => boxes.push(b),
    (...b) => lights.push(b),
    0,
    0,
    { name, level },
    evening,
    detail,
  )
  return { boxes, lights }
}

function checkSupport(parts, name) {
  const bounds = parts.map(([x, y, z, w, h, d, c]) => {
    assert.ok([x, y, z, w, h, d].every(Number.isFinite) && w > 0 && h > 0 && d > 0 && y >= 0, name)
    assert.ok(Math.abs(x) + w / 2 <= 0.51 && Math.abs(z) + d / 2 <= 0.51, name)
    assert.match(c, /^#[0-9a-f]{6}$/i)
    return [x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2]
  })
  const reached = new Set()
  bounds.forEach((b, i) => {
    if (b[1] === 0) reached.add(i)
  })
  for (const i of reached) {
    const a = bounds[i]
    for (const [j, b] of bounds.entries())
      if ([0, 1, 2].every((k) => a[k] <= b[k + 3] + 1e-8 && b[k] <= a[k + 3] + 1e-8)) reached.add(j)
  }
  assert.equal(reached.size, parts.length, name + ' has detached parts')
}

test('Street models fit their plot and remain supported at every level and quality', () => {
  const models = new Set([...catalog.map((p) => p.name), ...goals.map(([, name]) => name)])
  // These are drawn directly in the renderer, including the editable house.
  const special = [
    'Straße',
    'Weg',
    'Brücke',
    'Baum',
    'Park',
    'Laterne',
    'See',
    'Garten',
    'Hütte',
    'Einfamilienhaus',
    'Zuhause',
    'Hamsterrad',
    'Freizeitpark',
    'Jahrmarkt',
  ]
  for (const name of models) {
    if (special.includes(name)) continue
    for (const level of [1, 2, 3])
      for (const detail of [false, true]) {
        const { boxes, lights } = building(name, level, true, detail)
        assert.ok(boxes.length, name)
        checkSupport([...boxes, ...lights], name)
      }
  }
})

test('Café, bread shop and industrial buildings have distinct silhouettes and warm night windows', () => {
  const shapes = new Set()
  for (const name of ['Café', 'Bäckerei', 'Fabrik', 'Wohnblock', 'Bahnhof']) {
    const day = building(name),
      night = building(name, 1, true)
    assert.equal(day.lights.length, 0)
    assert.ok(night.lights.length)
    assert.equal(day.boxes.length, night.boxes.length + night.lights.length)
    shapes.add(JSON.stringify(day.boxes.map((b) => b.slice(0, 6))))
  }
  assert.equal(shapes.size, 5)
  assert.ok(building('Café').boxes.length > building('Café', 1, false, false).boxes.length)
})

test('Tree variants change shape and carry snow in winter', () => {
  const forms = new Set()
  for (const kind of [0, 1, 2])
    for (const season of [1, 2, 3, 4]) {
      const boxes = []
      treeModel((...b) => boxes.push(b), 0, 0, 1, '#227744', kind, season, true)
      checkSupport(boxes, 'tree ' + kind)
      if (season === 4) assert.ok(boxes.some((b) => b[6] === '#f0fcff'))
      if (season === 2) forms.add(JSON.stringify(boxes.map((b) => b.slice(0, 6))))
    }
  assert.equal(forms.size, 3)
})

function town() {
  const floors = new Map()
  for (let i = 23; i < 42; i++) {
    for (const j of [27, 32, 36]) floors.set(point(j, i), 0.015)
    for (const j of [29, 33]) floors.set(point(i, j), 0.015)
  }
  const plots = {
    [point(31, 31)]: { name: 'Zuhause' },
    [point(32, 31)]: { name: 'Laterne' },
    [point(32, 32)]: { name: 'Hamsterrad' },
  }
  for (const k of Object.keys(plots)) floors.delete(+k)
  const free = (k) => k >= 0 && k < 4096 && !plots[k]
  return { c: { plots, transport: { tracks: {} } }, floors, free }
}

test('Residents visit doors, stop in pairs, pass one another and stay clear of walls', () => {
  const { c, floors, free } = town()
  const before = JSON.stringify(c)
  const routes = streetRoutes(c, floors, free)
  const walk = streetLife(routes, 28, false)
  let visited = false,
    greeted = false,
    prev = new Map()
  for (let i = 0; i < 1200; i++) {
    const people = walk(0.05, () => false, free)
    if (people.length < 28) visited = true
    if (people.filter((p) => p.wave).length >= 2) greeted = true
    for (const p of people) {
      assert.ok(free(point(Math.round(p.x), Math.round(p.z))))
      const old = prev.get(p.id)
      if (old) assert.ok(Math.hypot(p.x - old.x, p.z - old.z) < 0.07)
      for (const q of people) if (p.id < q.id) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.2)
    }
    prev = new Map(people.map((p) => [p.id, p]))
  }
  assert.ok(visited && greeted)
  assert.equal(JSON.stringify(c), before)
})

test('Visitors, absent residents and inaccessible streets are respected', () => {
  const { c, floors, free } = town()
  const walk = streetLife(streetRoutes(c, floors, free), 9, true)
  const people = walk(0.05, (id) => id === 3 || id === 5, free)
  assert.ok(people.length && people.every((p) => ![0, 3, 5].includes(p.id)))
  assert.deepEqual(
    streetRoutes(c, floors, () => false),
    [],
  )
  assert.deepEqual(
    streetLife([], 20, false)(0.05, () => false),
    [],
  )
  const backStreet = point(31, 32)
  const closed = streetRoutes(c, floors, (k) => free(k) && k !== backStreet)
  assert.ok(closed.every((r) => r.segments.every((s) => !s.inside)))
})
