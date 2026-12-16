import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, sample } from '../dist/game.js'
import { fresh, credit, migrate, backupData } from '../dist/city.js'
import { checkWorld, upgradeWorld, journal, center } from '../dist/journey.js'
import { applyImport, replay } from '../dist/sync.js'
import {
  ageAt,
  era,
  place,
  counsel,
  route,
  embark,
  growDay,
  personality,
  known,
  young,
  wristLoot,
} from '../dist/life.js'

function town() {
  return upgradeWorld(fresh())
}
const round = (meters) => ({ ...newRun(3.6), elapsed: meters * 1000 })
test('Legacy rounds unlock epochs and atlas without replaying new rewards', () => {
  const rounds = [round(25000), round(125)]
  const c = upgradeWorld(migrate(rounds), rounds)
  delete c.life
  const old = structuredClone(c)
  const v = upgradeWorld(old, rounds)
  assert.equal(era(v), 1)
  assert.equal(v.life.mind.best, 25000)
  assert.equal(v.life.mind.last, 125)
  assert.equal(v.life.mind.rounds, 2)
  assert.equal(v.life.walk, 0)
  assert.equal(known(v, 25), true)
  assert.equal(known(v, 26), false)
  assert.deepEqual(v.life.projects, [0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual(
    backupData(JSON.parse(JSON.stringify({ format: 'Schrittstadt-4', city: v, rounds }))).city,
    v,
  )
  const copy = structuredClone(v)
  assert.deepEqual(upgradeWorld(copy, rounds), v)
  copy.life.folk[0].partner = 100
  assert.throws(() => checkWorld(copy))
})
test('Advice, company, family, growth and daily newspaper survive reload and time away', () => {
  const c = town()
  assert.ok(counsel(c, 2))
  assert.equal(personality(c), 2)
  assert.equal(counsel(c, 3), false)
  credit(c, 1000)
  assert.equal(c.life.mind.business[0].kind, 2)
  assert.equal(c.life.folk[0].partner, 1)
  assert.equal(c.life.folk[1].partner, 0)
  c.plots[center + 2] = { name: 'Hütte', level: 1 }
  credit(c, 1200)
  const child = c.life.folk[3]
  assert.ok(young(c, child))
  assert.deepEqual(child.parents, [0, 1])
  assert.equal(embark(c, 0, [3]), false)
  credit(c, 6200)
  assert.ok(!young(c, child))
  assert.ok(c.life.folk[0].children.includes(3))
  journal(c, round(6200))
  const later = Date.now() + 3 * 86400000
  const before = structuredClone(c.stock)
  assert.equal(growDay(c, later), true)
  assert.equal(growDay(c, later), false)
  assert.equal(c.life.paper.length, 2)
  assert.equal(c.life.mind.last, 6200)
  assert.deepEqual(c.stock, before)
  assert.equal(c.meters, 6200)
  checkWorld(c)
})
test('All seven epochs are revisitable, projects stay independent, no free distance', () => {
  const c = town()
  for (const [a, km] of [0, 25, 50, 100, 250, 500, 1000].entries()) {
    credit(c, km * 1000)
    assert.equal(ageAt(c), a)
    assert.equal(c.life.projects[a], 0)
    credit(c, c.meters + 1000)
    assert.equal(c.life.projects[a], 1000)
  }
  c.life.era = 2
  const before = structuredClone(c)
  credit(c, c.meters, 123000)
  assert.equal(era(c), 2)
  assert.deepEqual(c, before)
  checkWorld(c)
})
test('Watch loot mirrors the offline pet. Partial, repeated and overlapping archives never double count', () => {
  const file = {
    id: 'ab1234' + '0'.repeat(26),
    date: Date.now(),
    stride: 70,
    points: [
      [0, 0, 0, false],
      [90000, 120, 99, false],
      [410000, 500, 99, false],
    ],
  }
  const c = town()
  // A manually saved live fragment has not acknowledged the final archive yet.
  const part = replay({ ...file, points: file.points.slice(0, 2) })
  credit(c, sample(part).meters)
  journal(c, part)
  const a = { city: c, history: [part] }
  assert.equal(
    a.city.life.mind.gifts.reduce((a, b) => a + b),
    1,
  )
  const b = applyImport(a.city, a.history, file)
  const whole = applyImport(town(), [], file)
  assert.deepEqual(b.city.life.mind.gifts, whole.city.life.mind.gifts)
  assert.deepEqual(b.city.life.reefs, [-(1 + ((0xab1234 + 1) % 999983))])
  assert.deepEqual(applyImport(b.city, b.history, file), b)
  const manual = { ...round(410), date: file.date }
  const start = upgradeWorld(migrate([manual]), [manual])
  const merge = applyImport(start, [manual], file, 'merge', 0)
  assert.deepEqual(merge.city.life.reefs, b.city.life.reefs)
  assert.equal(merge.city.meters, sample(manual).meters)
  assert.equal(merge.city.life.walk, 0)
  assert.equal(applyImport(start, [manual], file, 'discard').city.life.reefs.length, 0)
  checkWorld(merge.city)
})
test('Island team settles on the exact meter, starts trade and earns only once per crossing', () => {
  const c = town()
  wristLoot(c, 'a'.repeat(32), 500)
  const id = c.life.reefs[0]
  assert.equal(embark(c, 15, [0]), false)
  assert.equal(embark(c, id, [0, 0]), false)
  assert.equal(embark(c, id, [0, 1, 2]), true)
  const v = structuredClone(c)
  assert.deepEqual(place(c, id), place(v, id))
  credit(v, v.life.trip.total - 0.1)
  assert.ok(v.life.trip)
  credit(v, v.life.trip.total)
  assert.equal(v.life.trip, null)
  assert.equal(v.life.outposts.length, 1)
  assert.equal(embark(v, id, [0]), false)
  assert.ok(route(v, id))
  assert.ok(!route(v, id))
  credit(v, v.meters + 500)
  assert.equal(v.life.outposts[0].loads, 1)
  assert.ok(v.life.paper[0].stories.some(([, s]) => s.includes('Gouverneur')))
  checkWorld(v)
})
