import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, backupData } from '../dist/city.js'
import { upgradeWorld } from '../dist/journey.js'
import { healthRound, importHealth } from '../dist/sync.js'

// Generated with phone/Transfer.java for 1760000000, 1800 seconds, 2500 meters.
const code = 'NWYT-ESEB-QLE4-B'

test('Health Connect transfer preserves distance, survives backup and rejects duplicate credit', () => {
  const { city, history } = importHealth(upgradeWorld(fresh()), [], code)
  assert.equal(city.meters, 2500)
  assert.equal(history[0].date, 1760000000000)
  assert.equal(history[0].elapsed, 1800000)
  backupData({ format: 'Schrittstadt-4', city, rounds: history })
  assert.throws(() => importHealth(city, history, code.toLowerCase()), /Zeitraum/)
  assert.throws(() => healthRound(code, [{ date: 1760000100000, elapsed: 5000, watch: {} }]), /Zeitraum/)
  assert.throws(() => healthRound('NWYT-ESEB-QLE4-A', []), /Code/)
  assert.throws(() => healthRound(code, [], 1760000000000), /Code/)
})
