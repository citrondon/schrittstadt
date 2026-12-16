import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, changeSpeed, sample } from '../dist/game.js'
import { fresh, credit, backupData } from '../dist/city.js'
import { upgradeWorld, checkWorld } from '../dist/journey.js'
import { replay, applyImport } from '../dist/sync.js'
import { phase, phases, nest, eligible, invite, lineup, lanes, slot, catchUp } from '../dist/universe.js'
const city = () => upgradeWorld(fresh())
const round = (date, speed, elapsed) => ({ ...newRun(speed, date), elapsed })
test('Old cities retain their distance, unlock the correct planet and do not replay old bonuses', () => {
  const c = city()
  credit(c, 25001)
  delete c.universe
  const stock = structuredClone(c.stock)
  upgradeWorld(c)
  assert.equal(phase(c), 6)
  assert.deepEqual(c.stock, stock)
  assert.equal(c.universe.walk, 0)
  assert.equal(invite(c), false)
  const copy = structuredClone(c)
  assert.deepEqual(upgradeWorld(copy), c)
  for (const [i, [meters]] of phases.entries()) {
    if (i) assert.equal(phase({ meters: meters - 0.01 }), i - 1)
    assert.equal(phase({ meters }), i)
  }
})
test('Nests hatch at exactly 500 m, pass down genes, exclude relatives and support multiple generations', () => {
  const c = city(),
    u = c.universe
  assert.ok(nest(c, 0, 1))
  assert.equal(nest(c, 0, 2), false)
  credit(c, 499.99)
  assert.equal(u.family.length, 3)
  credit(c, 500)
  const child = u.family[3]
  assert.deepEqual(child.parents, [0, 1])
  assert.equal(child.gen, 2)
  for (const key of ['mood', 'talent', 'coat']) {
    if (key === 'coat' && child.rare) continue
    assert.ok([u.family[0][key], u.family[1][key]].includes(child[key]))
  }
  assert.ok(!eligible(c, 3, 1))
  assert.ok(nest(c, 3, 2))
  credit(c, 1000)
  assert.equal(u.family[4].gen, 3)
  assert.ok(!eligible(c, 4, 0))
  assert.ok(invite(c))
  assert.ok(invite(c))
  assert.ok(!invite(c))
  assert.ok(eligible(c, 4, 5))
  assert.ok(nest(c, 4, 5, true))
  credit(c, 1500)
  assert.ok(u.family.at(-1).rare)
  assert.ok(u.family.at(-1).breed > 0)
  checkWorld(c)
  u.family[3].parents = [0, 3]
  assert.throws(() => checkWorld(c))
})
test('Overnight work survives save and reload, pays once, respects limits without granting distance', () => {
  const c = city(),
    t = c.universe.last
  c.universe.direction = 1
  const before = structuredClone(c.stock)
  assert.equal(catchUp(c, t + 2 * slot), 2)
  assert.equal(c.universe.project.kind, 1)
  assert.deepEqual(c.stock, before)
  const copy = backupData(JSON.parse(JSON.stringify({ format: 'Schrittstadt-4', city: c, rounds: [] }))).city
  assert.equal(catchUp(copy, t + 3 * slot), 1)
  assert.equal(copy.universe.builds[1], 1)
  assert.equal(copy.stock.Nahrung, before.Nahrung + 6)
  assert.equal(copy.meters, 0)
  assert.equal(copy.life.walk, 0)
  assert.equal(copy.universe.project, null)
  assert.equal(copy.universe.log[0].at, t + 3 * slot)
  const same = structuredClone(copy)
  assert.equal(catchUp(copy, t + 3 * slot), 0)
  assert.equal(catchUp(copy, t), 0)
  assert.deepEqual(copy, same)
  assert.equal(catchUp(copy, t + 300 * slot), 12)
  assert.equal(
    copy.universe.builds.reduce((x, y) => x + y),
    5,
  )
  assert.equal(copy.universe.log.length, 15)
  assert.ok(copy.life.paper[0].stories.some(([k]) => k === 'Nachtschicht'))
  checkWorld(copy)
})
test('Race uses calendar dates at month end, weighted pace, recorded pauses and a frozen finish gap', () => {
  const start = new Date(2026, 2, 31, 9).getTime()
  const month = round(new Date(2026, 1, 28, 8).getTime(), 2, 360000)
  const yesterday = round(new Date(2026, 2, 30, 18).getTime(), 5, 180000)
  changeSpeed(yesterday, 0)
  yesterday.elapsed = 360000
  const fastest = round(new Date(2026, 2, 28, 12).getTime(), 4, 180000)
  const lineup1 = lineup([month, fastest, yesterday], start, 3.5)
  assert.equal(lineup1[0].run, yesterday)
  assert.equal(lineup1[1].run, fastest)
  assert.equal(lineup1[2].pace, ((200 + 250 + 200) * 3600) / 900000)
  assert.equal(lineup1[3].run, month)
  assert.equal(lineup1[4].pace, 3.5)
  const live = round(start, 3, 270000)
  const states = lanes(lineup1, live)
  assert.equal(states[0].gap, -25)
  assert.equal(states[0].speed, 0)
  assert.ok(states[1].done)
  assert.equal(states[1].gap, -50)
  assert.equal(lanes(lineup1, { ...live, elapsed: 900000 })[1].gap, -50)
  assert.deepEqual(
    lineup([], start, 4).map((v) => v.pace),
    [0, 0, 0, 0, 4],
  )
  assert.ok(lineup([], start, 4, true).every((v) => v.pace > 0))
})
test('Offline Watch archives grant the same family progress once and ghosts use actual sensor samples', () => {
  const c = city()
  const file = {
    id: 'a'.repeat(32),
    date: new Date(2026, 11, 14, 9).getTime(),
    stride: 100,
    points: [
      [0, 0, 0, false],
      [120000, 200, 95, false],
      [300000, 500, 118, true],
    ],
  }
  nest(c, 0, 1)
  const first = applyImport(c, [], file)
  const repeated = applyImport(first.city, first.history, file)
  assert.equal(repeated.city.universe.family.length, 4)
  assert.equal(repeated.city.universe.walk, 500)
  const start = new Date(2026, 11, 15, 12).getTime()
  const active = round(start, 3.6, 150000)
  const field = lineup([replay(file)], start, 3)
  assert.equal(lanes(field, active)[0].meters, 200)
  assert.equal(lanes(field, active)[0].gap, sample(active).meters - 200)
  checkWorld(first.city)
})
