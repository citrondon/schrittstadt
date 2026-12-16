import test from 'node:test'
import assert from 'node:assert/strict'
import { groups, entries, byId, favorites, defaults, search, lockReason } from '../dist/catalog.js'
import { sections } from '../dist/guide.js'

test('All eight categories have unique routes and cover every guide section', () => {
  assert.equal(groups.length, 8)
  assert.equal(byId.size, entries.length)
  for (const key of sections) assert.ok(byId.has(key), key)
  for (const g of groups) for (const entry of g.items) assert.equal(entry.group, g.id)
})
test('Search understands common words, umlauts and compound queries', () => {
  for (const [q, ids] of Object.entries({
    Puls: ['watch', 'Chronik'],
    Outfit: ['studio'],
    Freund: ['online', 'station', 'code'],
    Zug: ['Verkehr', 'bridge'],
    Fliegen: ['Drache', 'Sternenpost'],
    Backup: ['Einstellungen'],
    BRUCKE: ['bridge'],
    'Live-Duell': ['duel'],
    'training gestern': ['Training'],
  }))
    for (const id of ids)
      assert.ok(
        search(q).some((e) => e.id === id),
        q + ' / ' + id,
      )
  assert.deepEqual(search('  '), [])
  assert.deepEqual(search('....'), [])
  assert.equal(search('Drache')[0].id, 'Drache')
  assert.ok(!search('Labor').length)
  assert.equal(search('Labor', true)[0].id, 'Demo-Labor')
})
test('Favorites survive bad or outdated data without exposing destructive commands', () => {
  for (const value of [null, {}, 'station', ['quit', 'screen', 'demo', 'unknown']])
    assert.deepEqual(favorites(value), defaults)
  assert.deepEqual(favorites(['watch', 'watch', 'Drache', 'quit']), ['watch', 'Drache', 'Stadt'])
  assert.deepEqual(favorites(['studio', 'watch', 'Training', 'Stadt']), ['studio', 'watch', 'Training'])
})
test('Unavailable entries explain how to unlock them and demo can always be exited', () => {
  for (const { id } of groups.find((g) => g.id === 'friends').items)
    assert.match(lockReason(id, { demo: true }), /Demo/)
  assert.match(lockReason('demo', { busy: true }), /Training/)
  assert.equal(lockReason('demo', { busy: true, demo: true }), '')
  assert.match(lockReason('duel', { online: false }), /Online/)
  assert.equal(lockReason('code', { online: false }), '')
})
