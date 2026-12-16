import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, sample, changeSpeed, totals, chooseGhost, fastestKm } from '../dist/game.js'
import { fresh, migrate, credit, backupData, available, gridStats, worlds } from '../dist/city.js'
import {
  journal,
  upgradeWorld,
  townAt,
  startChapter,
  choose,
  chapters,
  checkWorld,
  center,
  point,
  games,
  expedition,
  progressWorld,
} from '../dist/journey.js'
import { applyImport, replay, overlap } from '../dist/sync.js'
import { starter, reroute, trainAt, link } from '../dist/rail.js'
const manual = (ms, speed = 3, when = Date.now()) => ({ ...newRun(speed, when), elapsed: ms })
const file = {
  date: Date.now(),
  id: 'a'.repeat(32),
  stride: 70,
  points: [
    [0, 0, 0, false],
    [5000, 8, 90, false],
    [9000, 8, 99, true],
    [12000, 17, 100, false],
  ],
}
test('V2 migration, paused session, JSON roundtrip, historical grid', () => {
  const rounds = [manual(3600000)],
    r = manual(1200000)
  changeSpeed(r, 0)
  const c = migrate(rounds, r)
  c.name = 'Momo'
  const before = { format: 'Schrittstadt-2', city: c, rounds, active: r }
  backupData(before)
  const v = upgradeWorld(structuredClone(c), rounds)
  assert.equal(v.plots[center].name, 'Zuhause')
  assert.equal(v.adventures.walk, 0)
  assert.equal(v.meters, 4000)
  assert.equal(v.name, 'Momo')
  assert.ok(available(v, 20 * 64 + 20))
  assert.equal(sample(r).speed, 0)
  v.plots[center + 4] = { name: 'Sägewerk', level: 2 }
  journal(v, r)
  assert.ok(!townAt(v, 0).plots[center + 4])
  assert.equal(townAt(v, 1).plots[center + 4].level, 2)
  const copy = JSON.parse(JSON.stringify({ ...before, format: 'Schrittstadt-4', city: v }))
  assert.deepEqual(backupData(copy).city, v)
  copy.city.pets.eggs[0].walk = 500
  assert.throws(() => backupData(copy))
})
test('Two training hours in 250 ms frames, reload and pauses do not grant bonuses', () => {
  let c = upgradeWorld(fresh())
  for (let n = 1; n <= 28800; n++) {
    credit(c, (n * 5) / 24, 250)
    if (n % 3600 === 0) {
      checkWorld(c)
      c = JSON.parse(JSON.stringify(c))
    }
  }
  const before = structuredClone(c)
  credit(c, 6000, 40000)
  assert.deepEqual(c, before)
  assert.equal(c.pets.serial, 4)
  assert.ok(c.pets.buddy >= 0)
  assert.equal(c.meters, 6000)
})
test('One million meters, all regions, all chapters, replay, bosses and simultaneous minigames', () => {
  let c = upgradeWorld(fresh())
  for (let n = 0; n < worlds.length; n++) {
    c.region = n
    credit(c, Math.max(c.meters, worlds[n][0] * 1000) + 100)
  }
  checkWorld(c)
  assert.ok(c.miles.every((m) => m > 0))
  for (const [i, ch] of chapters.entries()) {
    startChapter(c, i)
    c.mini.active = i % games.length
    c.mini.meters = c.mini.elapsed = 0
    choose(c, i, 0, 1)
    const gold = c.stock.Gold
    choose(c, i, 0, 0)
    assert.equal(c.stock.Gold, gold)
    credit(c, c.meters + ch[1] * 700, ch[1] * 500000)
    assert.equal(expedition(c).stage, 2)
    c = structuredClone(c)
    credit(c, c.meters + ch[1] * 300, ch[1] * 200000)
    assert.equal(c.adventures.active, -1)
    assert.ok(c.adventures.relics.includes(ch[5]))
    assert.equal(c.adventures.progress[i].clears, 1)
  }
  startChapter(c, 0)
  credit(c, c.meters + 1000)
  assert.equal(c.adventures.progress[0].clears, 2)
  assert.ok(c.mini.wins.every((n) => n > 0))
  checkWorld(c)
})
test('Archive replay, double delivery, overlap confirmation, manual distance and time stay intact', () => {
  const r = manual(15000, 3, file.date),
    history = [r],
    city = upgradeWorld(migrate(history), history)
  assert.deepEqual(overlap(history, replay(file)), [0])
  const merged = applyImport(city, history, file, 'merge', 0)
  assert.equal(totals(merged.history).meters, 12.5)
  assert.equal(sample(merged.history[0], 8000).meters, sample(r, 8000).meters)
  assert.equal(sample(merged.history[0]).steps, 17)
  assert.equal(merged.city.adventures.walk, 0)
  assert.deepEqual(applyImport(merged.city, merged.history, file), merged)
  const separate = applyImport(city, history, file)
  assert.equal(separate.history.length, 2)
  assert.equal(separate.city.meters, 12.5 + 11.9)
  assert.equal(applyImport(city, history, file, 'discard').history.length, 1)
  backupData({ format: 'Schrittstadt-4', city: merged.city, rounds: merged.history })
  const part = replay({ ...file, points: file.points.slice(0, 2) })
  const partial = applyImport(upgradeWorld(migrate([part])), [part], file)
  assert.equal(partial.history.length, 1)
  assert.equal(partial.city.meters, 11.9)
})
test('Track updates, disconnected routes, city growth and jobs', () => {
  const c = upgradeWorld(fresh())
  starter(c)
  const l = c.transport.lines[0]
  assert.equal(l.path.length, 10)
  assert.equal(trainAt(l, 0)[2], true)
  delete c.transport.tracks[l.path[1]]
  reroute(c)
  assert.equal(c.transport.lines.length, 0)
  assert.equal(link(c, l.from, l.to), null)
  const n = gridStats(c).output.Gold
  c.hamsters.team.push({ job: 3 })
  assert.equal(gridStats(c).output.Gold, n + 2)
  c.land = 5
  assert.ok(available(c, 4095))
})
test('Indoor, weather and camera selection never grant meters', () => {
  const c = upgradeWorld(fresh())
  for (let i = 1; i <= 6; i++) {
    c.preferences.camera = i
    c.weather = i
    credit(c, 0)
    checkWorld(c)
  }
  assert.equal(c.adventures.walk, 0)
})
