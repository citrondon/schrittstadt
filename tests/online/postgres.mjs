// Use a private test database owned by the test role, with the migrations applied.
// Never connect this runner to a shared database. No changes survive the rollback.
import { Client } from 'pg'
import { contract } from './contract.mjs'
import assert from 'node:assert/strict'
if (!process.env.SS_TEST_DATABASE) throw Error('SS_TEST_DATABASE fehlt')
const db = new Client({ connectionString: process.env.SS_TEST_DATABASE })
await db.connect()
try {
  await db.query('begin')
  const code = (await db.query('select ss9.pass(null) as code')).rows[0].code
  await db.query('set local role anon')
  async function call(token, cmd, args) {
    await db.query('savepoint test')
    try {
      return (await db.query('select public.schrittstadt($1,$2,$3) as data', [token, cmd, args])).rows[0].data
    } catch (e) {
      await db.query('rollback to test')
      throw e
    }
  }
  await db.query('savepoint private')
  await assert.rejects(db.query('select card from ss9.players'), { code: '42501' })
  await db.query('rollback to private')
  await contract(call, code, async (seconds) => {
    await db.query('reset role')
    await db.query("update ss9.races set starts=starts-$1*interval '1 second' where state='live'", [seconds])
    await db.query('set local role anon')
  })
  console.log('Online contract passed')
} finally {
  await db.query('rollback')
  await db.end()
}
