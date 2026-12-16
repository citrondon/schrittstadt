import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, award, backupData } from '../dist/city.js'
import { upgradeWorld, checkWorld } from '../dist/journey.js'
import { checkLook, keys, locked, options, randomLook } from '../dist/looks.js'
test('Existing profiles migrate without losing worn outfits or earned pieces', () => {
  const old = fresh()
  for (const k of keys.slice(11)) delete old.style[k]
  old.style.Jacke = 1
  old.awards = ['Die ersten Schritte']
  const c = upgradeWorld(old)
  assert.equal(c.style.Jacke, 1)
  assert.equal(locked(c, 'Jacke', 1), '')
  assert.equal(c.style.Haut, 0)
  assert.equal(c.outfits.length, 3)
  c.outfits[1] = randomLook(c)
  const save = { format: 'Schrittstadt-4', rounds: [], city: c }
  assert.deepEqual(backupData(JSON.parse(JSON.stringify(save))).city, c)
  c.outfits[1].Fell = 8
  assert.throws(() => checkWorld(c))
})
test('All selections stay in the catalogue and random looks obey unlocks', () => {
  const c = upgradeWorld(fresh())
  for (const [key, n] of Object.entries({
    Haar: 8,
    Haut: 6,
    Frisur: 6,
    Jacke: 12,
    Hose: 8,
    Schuhe: 8,
    Fell: 8,
  }))
    assert.equal(options[key].length, n)
  for (let j = 0; j < 40; j++) {
    const style = randomLook(c)
    checkLook(style)
    for (const key of keys) assert.equal(locked(c, key, style[key]), '')
  }
  assert.ok(locked(c, 'Jacke', 11))
  award(c, [{ partner: 'friend', result: 'loss', date: Date.now() }])
  assert.equal(locked(c, 'Jacke', 11), '')
  assert.ok(locked(c, 'Rucksack', 4))
  c.meters = 25000
  assert.equal(locked(c, 'Rucksack', 4), '')
  assert.equal(locked(c, 'Laufrad', 5), '')
})
import { baseDesign, checkDesign, designLock } from '../dist/heraldry.js'
test('Heraldry is bounded and the friendship flag survives a change of partner', () => {
  const c = upgradeWorld(fresh())
  assert.deepEqual(c.design, baseDesign())
  assert.ok(designLock(c, 'Symbol', 11))
  c.meters = 500
  assert.equal(designLock(c, 'Symbol', 11), '')
  assert.ok(designLock(c, 'Fahne', 1))
  c.tradeRoute = { meters: 0, deliveries: 0 }
  award(c, [])
  delete c.tradeRoute
  assert.equal(designLock(c, 'Fahne', 1), '')
  for (const v of [{ Symbol: 12 }, { Tür: -1 }, { Dach: 'green' }, { Form: 1.2 }, { picture: 'x' }])
    assert.throws(() => checkDesign({ ...c.design, ...v }))
})
