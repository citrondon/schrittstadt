import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, sample, fastestKm, totals } from '../dist/game.js'
import { fresh, backupData, migrate } from '../dist/city.js'
import { upgradeWorld } from '../dist/journey.js'
import { record } from '../dist/watch.js'
import { replay, merge, applyImport } from '../dist/sync.js'
import { network } from '../dist/network.js'

const date = Date.parse('2026-12-13T22:59:00Z')
const file = (points) => ({ id: 'a'.repeat(32), date, stride: 70, points })
const series = (steps) => file(steps.map((n, i) => [i * 1300, n, 0, false]))

test('Batched steps preserve walking time without inventing steps during a gap', () => {
  const steady = replay(series([0, 2, 4, 6, 8, 10]))
  const batched = replay(series([0, 0, 4, 4, 8, 10]))
  assert.deepEqual(totals([steady]), totals([batched]))
  assert.equal(sample(batched, 1300).meters, 0)
  assert.equal(sample(batched).moving, 6500)
  assert.equal(sample(batched).meters, 7)
})

test('Pauses and long gaps cannot count as continuous motion', () => {
  const round = replay(
    file([
      [0, 0, 0, false],
      [1300, 2, 0, false],
      [2600, 2, 0, true],
      [62000, 2, 0, true],
      [63000, 2, 0, false],
      [64300, 4, 0, false],
      [160000, 6, 0, false],
    ]),
  )
  assert.equal(sample(round, 63000).moving, 1300)
  assert.equal(sample(round, 64300).moving, 2600)
  assert.ok(sample(round).moving <= 6600)
  assert.equal(sample(round).meters, 4.2)
})

test('Partial sensor coverage keeps manual kilometre records and distance', () => {
  const manual = newRun(3, date)
  manual.elapsed = 1800000
  const saved = structuredClone(manual)
  const merged = merge(manual, replay(series([0, 2, 4, 6, 8, 10])))
  assert.equal(fastestKm(merged), 1200000)
  assert.equal(sample(merged).meters, sample(manual).meters)
  assert.deepEqual(manual, saved)
})

test('Empty archives are acknowledged once without creating history, photos or diary entries', () => {
  const manual = newRun(3, date)
  manual.elapsed = 60000
  const history = [manual],
    c = upgradeWorld(migrate(history), history)
  const data = series([0, 0, 0])
  const next = applyImport(c, history, data)
  const expected = structuredClone(c)
  expected.watchSync.done.push(data.id)
  assert.deepEqual(next.city, expected)
  assert.deepEqual(next.history, history)
  assert.deepEqual(applyImport(next.city, next.history, data), next)
  backupData({ format: 'Schrittstadt-4', ...next, rounds: next.history })
})

test('Offline credit uses Berlin start week across midnight and summer time', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k) => (k.endsWith('.pending') ? null : '{"id":"test","enabled":true}') },
    })
    const n = network({ demo: () => false }, { id: 'test' }, () => {})
    const city = {}
    for (const start of [date, date + 60000, Date.parse('2026-06-07T22:00:00Z')])
      n.enqueue(city, 12.34, start)
    assert.deepEqual(
      city.onlineQueue.map((e) => e.week),
      ['2026-12-07', '2026-12-14', '2026-06-08'],
    )
    assert.ok(city.onlineQueue.every((e) => e.cm === 1234))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('Six hours of live steps and archive replay agree after pauses and duplicate delivery', () => {
  const data = file([[0, 0, 0, false]]),
    live = newRun(0, date)
  let steps = 0
  for (let elapsed = 1300; elapsed <= 21600000; elapsed += 1300) {
    const paused = elapsed % 3600000 < 60000
    if (!paused) steps += 2
    data.points.push([elapsed, steps, 0, paused])
    const packet = { id: data.id, elapsed, steps, bpm: 0, paused, stopped: false }
    record(live, packet, 70)
    assert.equal(record(live, packet, 70), false)
  }
  assert.deepEqual(totals([live]), totals([replay(data)]))
  assert.equal(sample(live).meters, (steps * 70) / 100)
  assert.equal(live.changes.length, data.points.length)
  assert.ok(JSON.stringify(live).length < 4000000)
})
