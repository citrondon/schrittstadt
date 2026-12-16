import test from 'node:test'
import assert from 'node:assert/strict'
import { cardFor, validateCard, importCard, partnerRace } from '../dist/exchange.js'
import { fresh, credit } from '../dist/city.js'
import { newRun, race, changeSpeed, sample } from '../dist/game.js'
import { upgradeWorld, checkWorld } from '../dist/journey.js'
import { record } from '../dist/watch.js'
const profile = { player: 'Mila', town: 'Tannensee', publicId: crypto.randomUUID() }
const city = () => upgradeWorld(fresh())
test('Watch ghost only shares relative time, meters and speed and remains stationary between samples', () => {
  const r = newRun(0)
  for (const [elapsed, steps] of [
    [0, 0],
    [3000, 6],
    [13000, 6],
  ])
    record(r, { id: '123secret', elapsed, steps, bpm: 123, paused: false }, 72)
  const c = city()
  credit(c, 5000)
  const card = cardFor(c, profile, r)
  assert.doesNotMatch(
    JSON.stringify(card),
    /123secret|bpm|date|cadence|kcal|watchSync|stride|token|changes|history|password/i,
  )
  const { ghost } = partnerRace(card)
  for (const t of [0, 1000, 3000, 10000, 13000]) assert.equal(sample(ghost, t).meters, sample(r, t).meters)
  assert.equal(race(r, ghost).result, 'tie')
  assert.equal(c.meters, 5000)
})
test('Import is read only, manual pauses and the final race gap survive', () => {
  const r = newRun(4)
  r.elapsed = 21000
  changeSpeed(r, 0)
  r.elapsed = 43000
  changeSpeed(r, 3)
  r.elapsed = 72000
  const c = city(),
    card = cardFor(c, profile, r)
  assert.throws(() => importCard(c, profile, card))
  importCard(c, { publicId: crypto.randomUUID() }, card)
  const ghost = partnerRace(c.partner).ghost
  for (const t of [0, 21000, 41000, 45000, 72000]) assert.equal(sample(ghost, t).meters, sample(r, t).meters)
  assert.equal(c.meters, 0)
  assert.equal(race(r, ghost).result, 'tie')
  checkWorld(c)
})
test('Only known fields, names, map cells and monotone motion curves can enter a city card', () => {
  const r = newRun(3)
  r.elapsed = 50000
  for (const bad of [
    (c) => (c.bpm = 80),
    (c) => (c.player = '<img>'),
    (c) => c.plots.push(c.plots[0]),
    (c) => (c.ghost.points[1][0] = -1),
    (c) => (c.ghost.points[1][1] = 1000),
    (c) => c.tracks.push([99999, 0]),
    (c) => (c.dragon = [5, 0]),
    (c) => (c.plots[0][1] = 'constructor'),
  ]) {
    const card = cardFor(city(), profile, r)
    bad(card)
    assert.throws(() => validateCard(card))
  }
})
import { visitorWorld } from '../dist/visits.js'
test('Read-only visitor scene, once-only route with four rewards across reloads and reimports', (t) => {
  t.mock.method(Math, 'random', () => 0.9)
  const source = city(),
    home = city()
  credit(home, 5000)
  const card = cardFor(source, profile)
  const me = { publicId: crypto.randomUUID() }
  importCard(home, me, card)
  const visitor = visitorWorld(card)
  visitor.plots[2015].level = 3
  assert.equal(card.plots[0][2], 1)
  assert.equal(source.plots[2015].level, 1)
  const baseline = structuredClone(home)
  home.tradeRoute = { meters: 0, deliveries: 0 }
  for (const m of [5499, 5500, 7000]) {
    credit(home, m)
    credit(baseline, m)
    importCard(home, me, structuredClone(card))
  }
  assert.deepEqual(home.tradeRoute, { meters: 0, deliveries: 4 })
  assert.equal(home.meters, 7000)
  for (const k of ['Holz', 'Stein', 'Nahrung', 'Gold'])
    assert.equal(home.stock[k] - baseline.stock[k], k === 'Gold' ? 15 : 5)
  checkWorld(JSON.parse(JSON.stringify(home)))
  home.tradeRoute.meters = Infinity
  assert.throws(() => checkWorld(home))
})
