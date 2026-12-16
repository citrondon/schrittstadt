// Run only against an isolated, freshly migrated test database.
// The adapter supplies a one-use starter code and a PostgREST-compatible call.
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { cardFor } from '../../dist/exchange.js'
import { fresh } from '../../dist/city.js'
import { upgradeWorld } from '../../dist/journey.js'
export async function contract(call, code, advance) {
  const key = () => randomBytes(32).toString('hex')
  const profile = (player) =>
    cardFor(upgradeWorld(fresh()), { publicId: randomUUID(), player, town: 'Testdorf' })
  const a = key(),
    b = key(),
    c = key(),
    d = key(),
    recovery = key(),
    card = profile('Test A')
  const act = (t, cmd, args = {}) => call(t, cmd, args)
  const register = (t, code) => act(t, 'join', { code, recovery: key(), card: profile('Test B') })
  await assert.rejects(act(c, 'sync'))
  let A = await act(a, 'join', { code, recovery, card })
  assert.equal(A.friends.length, 0)
  await assert.rejects(register(c, code))
  const invite = (await act(a, 'invite')).invite
  let B = await register(b, invite)
  await assert.rejects(register(c, invite))
  assert.equal(B.friends[0].card.player, 'Test A')
  await assert.rejects(act(a, 'sync', { card: { ...card, ghost: { points: [] } } }))
  await assert.rejects(act(a, 'sync', { card: { ...card, bpm: 139 } }))
  const C = await register(c, (await act(b, 'invite')).invite)
  assert.equal(C.friends.length, 1)
  await assert.rejects(act(c, 'send', { peer: A.id, id: randomUUID(), give: 1, want: 0 }))
  const events = [{ id: randomUUID(), cm: 2500000, week: A.week }]
  const run = { visible: true, running: true }
  await act(a, 'sync', { events, ...run })
  A = await act(a, 'sync', { events, ...run })
  assert.equal(A.total, 2500000)
  B = await act(b, 'sync', run)
  assert.equal(B.friends.find((p) => p.id === A.id).bridge, 2500000)
  assert.equal(B.friends.find((p) => p.id === A.id).status, 'run')
  assert.deepEqual((await act(b, 'claim')).stock, [3, 3, 3])
  assert.deepEqual((await act(b, 'claim')).stock, [3, 3, 3])
  const offer = { peer: B.id, id: randomUUID(), give: 1, want: 2 }
  const before = (await act(a, 'send', offer)).stock
  await assert.rejects(act(a, 'send', offer))
  await assert.rejects(act(c, 'reply', { id: offer.id, answer: 'yes' }))
  await assert.rejects(act(a, 'reply', { id: offer.id, answer: 'yes' }))
  assert.deepEqual((await act(b, 'reply', { id: offer.id, answer: 'yes' })).stock, [4, 2, 3])
  await assert.rejects(act(b, 'reply', { id: offer.id, answer: 'yes' }))
  const gift = { ...offer, want: 0, id: randomUUID() }
  await act(a, 'send', gift)
  assert.deepEqual((await act(b, 'sync', run)).stock, [5, 2, 3])
  const id = randomUUID()
  await act(a, 'send', { ...offer, id })
  assert.deepEqual((await act(a, 'reply', { id, answer: 'no' })).stock, [
    before[0] - 1,
    before[1] + 1,
    before[2],
  ])
  const { receipt } = await act(b, 'take', { give: 1 })
  await assert.rejects(act(b, 'take', { give: 2 }))
  assert.equal((await act(b, 'sync', { ...run, ack: receipt.id })).receipt, null)
  const race = (await act(a, 'challenge', { peer: B.id })).race
  await assert.rejects(act(c, 'accept', { id: race.id }))
  B = await act(b, 'accept', { id: race.id })
  assert.equal(B.race.state, 'live')
  const finish = { ...run, race: race.id, done: true, cm: 8456 }
  assert.equal((await act(a, 'sync', finish)).race.x, 0)
  if (advance) {
    await advance(68)
    await act(a, 'sync', finish)
    B = await act(b, 'sync', { ...finish, cm: 6712 })
    assert.equal(B.race.state, 'done')
    assert.deepEqual(B.friends.find((f) => f.id === A.id).record, [0, 0, 1])
  } else await act(a, 'cancel', { id: race.id })
  await assert.rejects(act(d, 'recover', { recovery: key(), card }))
  assert.equal((await act(d, 'recover', { recovery, card })).id, A.id)
  await assert.rejects(act(a, 'sync'))
  await act(d, 'unlink', { peer: B.id })
  assert.equal((await act(d, 'sync')).friends.length, 0)
  await assert.rejects(act(b, 'send', { ...gift, peer: A.id, id: randomUUID() }))
  for (const t of [b, c, d]) await act(t, 'delete')
}
