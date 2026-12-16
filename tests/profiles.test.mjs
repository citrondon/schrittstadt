import test from 'node:test'
import assert from 'node:assert/strict'
import { profiles, validName } from '../dist/profiles.js'
test('Original storage stays in place and new identities have independent settings', () => {
  const data = new Map(),
    storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) }
  const first = profiles(storage)
  assert.equal(first.current.id, 'default')
  assert.equal(first.strideKey, 'stride')
  const id = first.add('Mila', 'Hafen')
  first.select(id)
  const second = profiles(storage)
  assert.equal(second.current.player, 'Mila')
  assert.notEqual(first.current.publicId, second.current.publicId)
  assert.notEqual(first.strideKey, second.strideKey)
  assert.throws(() => second.select('unknown'))
  second.select('default')
  assert.deepEqual(profiles(storage).current, first.current)
  assert.ok(!validName('<b>'))
})
import { plant } from '../dist/tutorial.js'
import { fresh } from '../dist/city.js'
import { upgradeWorld, checkWorld } from '../dist/journey.js'
test('Tutorial builds a real park at the normal price and cannot overdraw', () => {
  const c = upgradeWorld(fresh()),
    n = Object.keys(c.plots).length
  assert.ok(plant(c))
  assert.equal(Object.keys(c.plots).length, n + 1)
  assert.equal(c.stock.Holz, 24)
  assert.equal(c.stock.Gold, 48)
  c.stock.Gold = 0
  assert.ok(!plant(c))
  checkWorld(c)
})
