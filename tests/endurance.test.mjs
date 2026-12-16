import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, totals } from '../dist/game.js'
import { upgradeWorld, journal } from '../dist/journey.js'
import {
  credit,
  finalize,
  award,
  tier,
  fresh,
  backupData,
  price,
  pay,
  items,
  emptyPlot,
  gridStats,
  tasks,
} from '../dist/city.js'
import { replay } from '../dist/sync.js'

test('200 one-hour sessions survive backup and continued play at 100, 500 and 1,000 km', () => {
  const rounds = []
  let city = upgradeWorld(fresh())
  const plan = [
    'Hochhaus',
    'Bauernhof',
    'Sägewerk',
    'Steinbruch',
    'Kraftwerk',
    'Werkstatt',
    'Bibliothek',
    'Park',
  ]
  for (let day = 1; day <= 200; day++) {
    const run = newRun(5, Date.UTC(2026, 0, day, 10))
    run.elapsed = 3600000
    rounds.push(run)
    credit(city, 5000 * day, run.elapsed)
    finalize(city, run)
    journal(city, run)
    award(city, rounds)
    if (day <= 120) {
      const name = plan[(day - 1) % plan.length]
      assert.ok(pay(city, price(items[name])))
      const slot = emptyPlot(city)
      assert.notEqual(slot, undefined)
      city.plots[slot] = { name, level: 1 }
    }
    const grid = gridStats(city)
    assert.ok(city.people <= grid.homes && city.stock.Energie <= grid.capacity)
    assert.ok(Object.values(city.stock).every((n) => Number.isFinite(n) && n >= 0))
    if (![20, 100, 200].includes(day)) continue
    const save = { city, format: 'Schrittstadt-4', rounds, active: null, stride: 70 }
    const loaded = backupData(JSON.parse(JSON.stringify(save)))
    city = upgradeWorld(loaded.city, loaded.rounds)
    assert.equal(city.meters, totals(loaded.rounds).meters)
    assert.equal(city.meters, day * 5000)
    assert.ok(city.museum.festivals.includes(day * 5 + ' km · Stadtjubiläum'))
    assert.equal(tasks(city, new Date(run.date)).length, 3)
    assert.equal(new Set(city.awards).size, city.awards.length)
  }
  assert.equal(tier(city.meters), 9)
  assert.ok(city.people >= 100 && city.awards.includes('Bürgermeister'))
  assert.equal(city.life.folk.length, city.people)
})

test('Damaged daily records, impossible times and decreasing device counts cannot replace a save', () => {
  const run = replay({
    id: 'a'.repeat(32),
    date: Date.UTC(2026, 0, 1),
    stride: 70,
    points: [
      [0, 0, 0, false],
      [1000, 2, 0, false],
      [2000, 4, 0, false],
    ],
  })
  const city = upgradeWorld(fresh())
  credit(city, totals([run]).meters, run.elapsed)
  finalize(city, run)
  const good = { format: 'Schrittstadt-4', rounds: [run], city, active: null }
  backupData(structuredClone(good))
  for (const corrupt of [
    (s) => (s.city.days = []),
    (s) => (s.city.plots = []),
    (s) => (s.active = false),
    (s) => (s.city.miles[0] = -1),
    (s) => (Object.values(s.city.days)[0].steps = -1),
    (s) => (s.rounds[0].date = 1e30),
    (s) => (s.rounds[0].watch.stride = 0),
    (s) => (s.rounds[0].changes.at(-1).steps = 1),
  ]) {
    const copy = structuredClone(good)
    corrupt(copy)
    assert.throws(() => backupData(copy))
  }
})
