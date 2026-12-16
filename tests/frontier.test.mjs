import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, credit, backupData, migrate, finalize } from '../dist/city.js'
import { newRun } from '../dist/game.js'
import { embark, place } from '../dist/life.js'
import { upgradeWorld, checkWorld } from '../dist/journey.js'
import { applyImport } from '../dist/sync.js'
import { catchUp, slot } from '../dist/universe.js'
import { frontierBook, frontierPages } from '../dist/frontierBook.js'
import {
  shipyard,
  dive,
  seas,
  seaAccord,
  localAction,
  pact,
  sendEnvoy,
  advanceRealms,
  enqueue,
  decide,
  dragonRank,
  element,
} from '../dist/frontier.js'
const city = () => upgradeWorld(fresh())
const round = (speed, elapsed) => ({ ...newRun(speed), elapsed })
test('6.0 saves retain active progress and earned dragon stages without retroactive payouts', () => {
  const rounds = [round(3.6, 25000000)]
  const c = upgradeWorld(migrate(rounds), rounds)
  delete c.frontier
  const old = structuredClone(c)
  checkWorld(c)
  upgradeWorld(c, rounds)
  assert.deepEqual(c.stock, old.stock)
  assert.equal(c.frontier.walk, 0)
  assert.equal(dragonRank(c), 3)
  assert.equal(element(c), 2)
  assert.deepEqual(upgradeWorld(structuredClone(c)), c)
  assert.deepEqual(
    backupData(JSON.parse(JSON.stringify({ format: 'Schrittstadt-4', rounds, city: c }))).city,
    c,
  )
})
test('District services enforce costs and repeat visits require walking', () => {
  const c = city()
  assert.ok(localAction(c, 'pool'))
  assert.ok(!localAction(c, 'pool'))
  assert.equal(c.stock.Stein, 5)
  for (let i = 0; i < 3; i++) assert.ok(localAction(c, 'garden'))
  assert.ok(!localAction(c, 'garden'))
  for (const type of ['meal', 'visit', 'ride']) {
    assert.ok(localAction(c, type))
    assert.ok(!localAction(c, type))
  }
  assert.equal(c.meters, 0)
  credit(c, 250)
  assert.ok(localAction(c, 'visit'))
  assert.equal(c.life.folk[0].story.filter(([, v]) => v.includes('Kekse')).length, 2)
  checkWorld(c)
})
test('Shipyard, crew exclusivity, four research sites and the reef treaty survive a reload', () => {
  const c = city(),
    s = c.frontier.sea
  c.stock.Holz = 100
  assert.ok(!dive(c, 0, [0]))
  let m = 0
  for (const [i, [, meters]] of seas.entries()) {
    if (i < 3) assert.ok(shipyard(c))
    assert.ok(!dive(c, i, [0, 0]))
    assert.ok(dive(c, i, [0, 1]))
    assert.ok(!shipyard(c))
    assert.ok(!embark(c, 0, [0]))
    if (i === 0) {
      assert.ok(embark(c, 0, [2]))
      assert.ok(!dive(c, 0, [2]))
    }
    credit(c, m + meters - 0.01)
    assert.ok(s.trip.left > 0)
    checkWorld(JSON.parse(JSON.stringify(c)))
    m += meters
    credit(c, m)
    assert.equal(s.trip, null)
    assert.equal(s.visits[i], 1)
  }
  assert.equal(s.reef, 8)
  assert.ok(seaAccord(c))
  assert.ok(!seaAccord(c))
  assert.equal(
    s.caught.reduce((a, b) => a + b),
    4,
  )
  checkWorld(c)
})
test('Eilpost is deterministic, capped and never applies a decision twice', () => {
  const c = city(),
    n = c.frontier.news
  credit(c, 249)
  assert.equal(n.pending.length, 0)
  credit(c, 250)
  assert.equal(n.pending.length, 1)
  assert.ok(decide(c, 0))
  assert.ok(!decide(c, 1))
  enqueue(c, 4)
  decide(c, 1)
  assert.match(place(c, c.life.reefs[0]).name, /Feuerinsel/)
  assert.ok(enqueue(c, 7))
  const gold = c.stock.Gold
  assert.ok(decide(c, 1))
  assert.equal(c.stock.Gold, gold + 100)
  assert.equal(c.frontier.sea.reef, 4)
  const copy = structuredClone(c)
  credit(c, 10000)
  for (let i = 251; i <= 10000; i++) credit(copy, i)
  assert.deepEqual(copy.frontier, c.frontier)
  assert.equal(n.pending.length, 6)
  assert.equal(enqueue(c, 5), false)
  checkWorld(c)
})
test('Diplomacy, fair trades, shared wonder and independent development while away', () => {
  const c = city(),
    f = c.frontier,
    r = f.realms[0]
  assert.ok(!pact(c, 0, 'trade'))
  assert.ok(sendEnvoy(c, 0, 0))
  assert.ok(!sendEnvoy(c, 1, 1))
  credit(c, 1239)
  assert.equal(f.summit.left, 1)
  credit(c, 1240)
  assert.ok(pact(c, 0, 'trade'))
  assert.ok(!pact(c, 0, 'trade'))
  assert.ok(sendEnvoy(c, 0, 1))
  credit(c, 2480)
  assert.ok(pact(c, 0, 'ally'))
  assert.ok(pact(c, 0, 'wonder'))
  credit(c, 5480)
  assert.equal(f.banner, 1)
  assert.ok(!pact(c, 0, 'wonder'))
  const food = c.stock.Nahrung,
    power = f.realms[2].power
  const now = c.universe.last + slot * 3
  assert.equal(catchUp(c, now), 3)
  assert.equal(catchUp(c, now), 0)
  assert.ok(c.stock.Nahrung >= food + 18)
  assert.ok(f.realms[2].power > power)
  assert.equal(c.meters, 5480)
  advanceRealms(c, 70)
  assert.ok(f.realms.every((r) => r.wonder === 3000))
  checkWorld(c)
})
test('Aufsatteln opens the flight camera even at egg stage without adding meters', () => {
  for (const demo of [false, true]) {
    const c = city()
    const empty = () => ''
    let mount, camera
    const book = frontierBook(
      {
        api: { demo: () => demo, camera: (n) => (camera = n) },
        button(label, click, style, disabled) {
          if (label.startsWith('Aufsatteln')) mount = { label, click, disabled }
          return ''
        },
        after: empty,
        row: empty,
        progress: empty,
        escapeText: String,
      },
      empty,
    )
    const page = book.pages[frontierPages.indexOf('Drache')]
    for (const meters of [0, 2000, 10000, 25000]) {
      credit(c, meters)
      mount = camera = undefined
      page(c)
      assert.ok(mount && !mount.disabled)
      assert.equal(mount.label.includes('Probeflug'), meters < 25000)
      mount.click()
      assert.equal(camera, 10)
      assert.equal(c.meters, meters)
      assert.equal(c.frontier.dragon.flight, 0)
    }
  }
})
test('Dragon phenotype follows saved pace and distance. Only mounted meters earn flight gold', () => {
  const c = city()
  assert.equal(element(c), 0)
  finalize(c, round(5, 180000))
  assert.equal(element(c), 1)
  for (const [i, m] of [0, 2000, 10000, 25000, 100000].entries()) {
    credit(c, m)
    assert.equal(dragonRank(c), i)
  }
  assert.equal(c.frontier.dragon.flight, 0)
  // Offset the flight from the unrelated random discovery on each 250 m city boundary.
  credit(c, 100010)
  c.preferences.camera = 10
  credit(c, 100259)
  const gold = c.stock.Gold
  credit(c, 100260)
  assert.equal(c.stock.Gold, gold + 5)
  assert.equal(c.frontier.dragon.flight, 250)
  c.preferences.camera = 1
  credit(c, 101000)
  assert.equal(c.frontier.dragon.flight, 250)
  checkWorld(c)
})
test('Watch imports complete a dive and summit once, corrupt crew and event references are rejected', () => {
  const c = city()
  shipyard(c)
  dive(c, 0, [0])
  sendEnvoy(c, 0, 1)
  const file = {
    id: 'a'.repeat(32),
    date: Date.now(),
    stride: 100,
    points: [
      [0, 0, 0, false],
      [900000, 1240, 100, true],
    ],
  }
  const { city: after, history } = applyImport(c, [], file)
  assert.equal(after.frontier.sea.visits[0], 1)
  assert.equal(after.frontier.summit, null)
  const repeated = applyImport(after, history, file)
  assert.deepEqual(after, repeated.city)
  checkWorld(after)
  const bad = structuredClone(after)
  bad.frontier.news.pending.push(12)
  assert.throws(() => checkWorld(bad))
  c.frontier.sea.trip.crew = [99999]
  assert.throws(() => checkWorld(c))
})
