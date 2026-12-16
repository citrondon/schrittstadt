import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, credit, backupData } from '../dist/city.js'
import { upgradeWorld, checkWorld, journal, townAt, center } from '../dist/journey.js'
import { newRun } from '../dist/game.js'
import { applyImport } from '../dist/sync.js'
import { starter, link, reroute, trainAt } from '../dist/rail.js'
import { validPost, layout, trail, enterCave, navigate, moveCave, plant } from '../dist/post.js'

const town = () => upgradeWorld(fresh())
test('Legacy migration keeps distance, normal lines, shipping and air endpoints', () => {
  const c = town()
  starter(c)
  credit(c, 2830)
  delete c.post
  c.transport.automatic = false
  const rail = c.transport.lines[0]
  c.transport.lines.push({ ...rail, type: 4 }, { ...rail, type: 5 })
  upgradeWorld(c)
  assert.equal(c.meters, 2830)
  assert.deepEqual(c.post.visits, [0, 0, 0])
  assert.equal(c.transport.lines.length, 3)
  assert.deepEqual(c.transport.lines[2].path, [rail.from, rail.to])
  assert.equal(c.transport.lines[1].path.length, 10)
  assert.deepEqual(c.transport.lines[0], rail)
  checkWorld(c)
  const copy = structuredClone(c)
  upgradeWorld(copy)
  assert.deepEqual(copy, c)
})
test('Flights carry over excess distance, pause, route change, spend and restore', () => {
  const c = town(),
    p = c.post
  credit(c, 249.99)
  assert.equal(p.stamps, 0)
  assert.equal(plant(p, 0), false)
  credit(c, 250)
  assert.equal(p.last, 0)
  assert.equal(p.route, 1)
  assert.equal(plant(p, 0), true)
  assert.equal(plant(p, 0), false)
  p.next = 2
  credit(c, 1312.5)
  assert.deepEqual(p.visits, [1, 1, 1])
  assert.equal(p.meters, 12.5)
  assert.equal(p.stamps, 5)
  assert.equal(p.route, 2)
  const copy = JSON.parse(JSON.stringify(c))
  credit(copy, 1312.5, 99999)
  assert.deepEqual(copy.post, p)
  checkWorld(copy)
  for (const [key, value] of [
    ['route', 5],
    ['meters', 600],
    ['stamps', -1],
    ['beds', [4, 0, 0]],
    ['cave', {}],
  ]) {
    const bad = structuredClone(copy)
    bad.post[key] = value
    assert.throws(() => checkWorld(bad))
  }
})
test('Every maze is connected and solvable, awards a chest only once', () => {
  const c = town(),
    q = c.post.cave
  q.tickets = 97
  for (let i = 0; i < 97; i++) {
    q.energy = 120
    assert.ok(enterCave(c.post))
    assert.ok(!enterCave(c.post))
    const { tiles, gems, exit } = layout(i)
    assert.equal(tiles.size, 47)
    assert.ok(gems.every((n) => trail(q, n).length > 0))
    assert.equal(moveCave(c, 0), false)
    assert.equal(q.energy, 120)
    navigate(c, gems[0])
    assert.equal(q.mask & 1, 1)
    assert.ok(validPost(c.post))
    navigate(c)
    assert.equal(q.clears, i + 1)
    assert.ok(!q.active)
    assert.equal(moveCave(c, exit), false)
    assert.equal(c.post.stamps, 2 * (i + 1))
  }
  assert.equal(enterCave(c.post), false)
  assert.equal(c.meters, 0)
})
test('Incoming Watch data and live increments yield the same mail and automatic exploration', () => {
  const c = town(),
    q = c.post.cave
  enterCave(c.post)
  q.auto = true
  const file = {
    id: 'a'.repeat(32),
    date: Date.now(),
    stride: 100,
    points: [
      [0, 0, 0, false],
      [900000, 1300, 95, false],
    ],
  }
  const a = applyImport(c, [], file)
  const repeat = applyImport(a.city, a.history, file)
  assert.deepEqual(a, repeat)
  const live = structuredClone(c)
  for (let n = 1; n <= 13000; n++) credit(live, n / 10)
  assert.equal(live.post.cave.clears, 1)
  assert.equal(live.post.cave.energy, a.city.post.cave.energy)
  assert.deepEqual(live.post, a.city.post)
  assert.deepEqual(live.post.visits, [1, 1, 1])
  backupData({ format: 'Schrittstadt-4', city: a.city, rounds: a.history })
})
test('Air, water and rail are independently connected and recorded in the timeline', () => {
  const c = town(),
    t = c.transport
  const start = center + 64
  for (const [i, tile] of [5, 0, 6, 8, 7, 8, 9, undefined, 9].entries())
    if (tile !== undefined) t.tracks[start + i] = tile
  reroute(c)
  assert.deepEqual(
    t.lines.map((l) => l.type),
    [0, 4, 5],
  )
  assert.equal(link(c, start, start + 2, 4), null)
  assert.equal(link(c, start + 3, start + 5, 0), null)
  const air = t.lines[2]
  assert.deepEqual(trainAt(air, 2 / 1.65).slice(0, 2), [(start % 64) + 6.5, Math.floor(start / 64)])
  journal(c, newRun(3))
  assert.deepEqual(townAt(c, 1).transport.tracks, t.tracks)
  delete t.tracks[start + 4]
  reroute(c)
  assert.deepEqual(
    t.lines.map((l) => l.type),
    [0, 5],
  )
  checkWorld(c)
})
