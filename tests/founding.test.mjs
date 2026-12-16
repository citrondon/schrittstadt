import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, credit, backupData } from '../dist/city.js'
import { upgradeWorld, checkWorld } from '../dist/journey.js'
import { plant, foundTown, hasPark } from '../dist/tutorial.js'
import { cardFor, validateCard } from '../dist/exchange.js'
import { visitorWorld } from '../dist/visits.js'
import { newRun, sample } from '../dist/game.js'
import { record } from '../dist/watch.js'
const profile = { publicId: crypto.randomUUID(), player: 'Nina', town: 'Waldhafen' }
test('Every chapter survives restore, founder rewards only once with a real park and 50 m', () => {
  let c = upgradeWorld(fresh())
  for (let step = 0; step < 6; step++) {
    c.founding = { step, active: true }
    c = backupData(JSON.parse(JSON.stringify({ format: 'Schrittstadt-4', city: c, rounds: [] }))).city
    assert.equal(c.founding.step, step)
    assert.equal(foundTown(c), false)
  }
  credit(c, 49.99)
  assert.ok(plant(c))
  const gold = c.stock.Gold
  assert.equal(foundTown(c), false)
  credit(c, 50)
  assert.ok(foundTown(c))
  assert.equal(c.style.Halstuch, 4)
  assert.equal(c.title, 'Stadtgründer')
  c.founding.active = true
  c.style.Halstuch = 1
  c.title = ''
  assert.ok(hasPark(c))
  assert.equal(foundTown(c), false)
  assert.equal(c.style.Halstuch, 1)
  assert.equal(c.title, '')
  assert.equal(c.stock.Gold, gold)
  assert.equal(c.awards.filter((a) => a === 'Stadtgründer').length, 1)
  c.founding.step = 6
  assert.throws(() => checkWorld(c))
})
test('Live steps can meet the quest goal without estimating any intermediate distance', () => {
  const c = upgradeWorld(fresh()),
    r = newRun(0)
  c.founding = { active: true, step: 5 }
  plant(c)
  for (const [elapsed, steps] of [
    [0, 0],
    [47000, 71],
    [59000, 71],
    [60000, 72],
  ]) {
    record(r, { id: 'watch', steps, elapsed, bpm: 120, paused: elapsed === 59000 }, 70)
    credit(c, sample(r).meters)
    assert.equal(foundTown(c), steps === 72)
  }
})
test('8.6 shares only active, bounded cosmetics. 8.5 keeps the legacy schema and default art.', () => {
  const c = upgradeWorld(fresh())
  c.style.Haar = 7
  c.design.Symbol = 4
  c.name = 'Secret'
  c.outfits[0] = { ...c.style }
  const modern = cardFor(c, profile)
  assert.equal(modern.format, 'Schrittstadt-Freund-2')
  assert.doesNotMatch(JSON.stringify(modern), /Secret|outfits|founding|awards|watchSync|bpm/)
  const guest = visitorWorld(modern)
  assert.deepEqual(guest.style, c.style)
  assert.deepEqual(guest.design, c.design)
  guest.design.Symbol = 0
  assert.equal(modern.design.Symbol, 4)
  const legacy = cardFor(c, profile, null, true)
  assert.equal(legacy.format, 'Schrittstadt-Freund-1')
  assert.ok(!('style' in legacy) && !('design' in legacy))
  assert.equal(visitorWorld(legacy).style.Haar, 0)
  for (const mutate of [
    (v) => (v.style.Haar = 8),
    (v) => (v.design.Symbol = 12),
    (v) => (v.style.url = 'x'),
    (v) => delete v.design,
    (v) => (v.format = legacy.format),
  ]) {
    const invalid = structuredClone(modern)
    mutate(invalid)
    assert.throws(() => validateCard(invalid))
  }
})
