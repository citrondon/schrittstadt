import test from 'node:test'
import assert from 'node:assert/strict'
import { monday, phaseFor, raceSample, batch, secret, network } from '../dist/network.js'
import { newRun, changeSpeed } from '../dist/game.js'
test('Berlin week boundary across New Year and summer time', () => {
  assert.equal(monday(new Date('2024-12-29T22:59Z')), '2024-12-23')
  assert.equal(monday(new Date('2024-12-29T23:00Z')), '2024-12-30')
  assert.equal(monday(new Date('2026-07-12T22:00Z')), '2026-07-13')
})
test('Bridge stages count only full milestones', () => {
  assert.deepEqual([0, 999999, 1000000, 2500000, 5000000, 10000000].map(phaseFor), [0, 0, 1, 2, 3, 4])
})
test('Countdown, delayed result and warm-up do not add race distance', () => {
  const run = newRun(3)
  run.elapsed = 15000
  assert.deepEqual(raceSample(run, 22000, 8000, 15000), { cm: 0, done: false })
  run.elapsed = 25200
  assert.equal(raceSample(run, 22000, 18000, 15000).cm, 250)
  run.elapsed = 84000
  assert.deepEqual(raceSample(run, 22000, 77000, 15000), { cm: 5000, done: true })
  const r = newRun(3)
  r.elapsed = 16000
  changeSpeed(r, 0)
  r.elapsed = 28000
  changeSpeed(r, 3)
  r.elapsed = 76000
  assert.equal(raceSample(r, 10000, 72000, 10000).cm, 4000)
})
test('Pixel Watch samples stay discrete and include neither steps nor pulse in race packets', () => {
  const r = {
    elapsed: 73000,
    watch: {},
    changes: [
      { at: 0, meters: 0 },
      { at: 5000, meters: 3, bpm: 120 },
      { at: 66000, meters: 49, bpm: 129, steps: 63 },
      { at: 72000, meters: 63 },
    ],
  }
  assert.deepEqual(raceSample(r, 10000, 72000, 10000), { cm: 4600, done: true })
})
test('Only whitelisted fields from pending entries of this account can travel', () => {
  const id = crypto.randomUUID(),
    week = '2026-12-14'
  const e = { account: 'a', id, week, cm: 3523, steps: 999, changes: [], bpm: 132 }
  assert.deepEqual(batch({ onlineQueue: [e, { ...e, account: 'b' }, { ...e, id: 'oops' }, null] }, 'a'), [
    { id, week, cm: 3523 },
  ])
  assert.match(secret(), /^[a-f0-9]{64}$/)
  assert.notEqual(secret(), secret())
})
test('No queue without opt-in, during demo or while sharing is paused', () => {
  let demo = false,
    stored = null
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => (k.endsWith('.pending') ? null : stored) },
  })
  try {
    const make = () => network({ demo: () => demo }, { id: 'test' }, () => {})
    const city = {}
    make().enqueue(city, 700)
    stored = JSON.stringify({ id: 'alex', enabled: false })
    make().enqueue(city, 700)
    stored = JSON.stringify({ id: 'alex', enabled: true })
    demo = true
    make().enqueue(city, 700)
    assert.deepEqual(city, {})
    demo = false
    make().enqueue(city, 1.2551)
    assert.equal(batch(city, 'alex')[0].cm, 126)
    assert.deepEqual(batch(city, 'sam'), [])
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})
