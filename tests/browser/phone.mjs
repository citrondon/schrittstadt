// Run with the isolated menu test server, a private LAN address and zbarimg.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHmac, createHash, randomBytes } from 'node:crypto'
import { connect } from 'node:tls'
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  permissions: ['clipboard-read', 'clipboard-write'],
  viewport: { width: 1280, height: 850 },
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(7500)
const button = (name) => page.getByRole('button', { name, exact: true }).click()
const read = async () =>
  execFileSync('zbarimg', ['-q', '--raw', '-'], {
    input: await page.locator('.setupQR').screenshot(),
    stdio: ['pipe', 'pipe', 'ignore'],
  })
    .toString()
    .trim()
async function post(host, path, headers, body = '') {
  const socket = connect({ host, port: 8732, rejectUnauthorized: false, timeout: 4000 })
  return new Promise((resolve, reject) => {
    let reply = ''
    socket.on('error', reject)
    socket.on('timeout', () => socket.destroy(Error('timeout')))
    socket.on('secureConnect', () => {
      const pin = createHash('sha256').update(socket.getPeerCertificate().raw).digest('hex')
      socket.write(
        'POST /' +
          path +
          ' HTTP/1.0\r\nHost: ' +
          host +
          '\r\n' +
          headers(pin) +
          '\r\nContent-Length: ' +
          body.length +
          '\r\n\r\n' +
          body,
      )
    })
    socket.on('data', (d) => (reply += d))
    socket.on('end', () => resolve(reply))
  })
}
try {
  await page.goto('http://127.0.0.1:18910/')
  await button('Mit Android-Handy')
  assert.equal(
    await read(),
    'https://github.com/citrondon/schrittstadt/releases/download/v10.1.1/Schrittstadt-Import.apk',
  )
  await button('Kopplungscode anzeigen')
  await page.locator('#phoneCode').waitFor()
  const first = await read()
  // Expire only the UI clock, without waiting three real minutes.
  await page.evaluate(() => {
    window.realTime = Date.now
    Date.now = () => window.realTime() + 181000
  })
  await page
    .locator('#pairClock')
    .getByText(/Abgelaufen/)
    .waitFor()
  assert.equal(await page.locator('#phoneCode').innerText(), '')
  assert.equal(await page.locator('#pairQR svg').count(), 0)
  await page.evaluate(() => {
    Date.now = window.realTime
  })
  await button('Neuer Code')
  await page.waitForFunction(
    (old) => document.querySelector('#phoneCode').textContent.replaceAll('-', '') !== old,
    first.slice(4),
  )
  const value = await read()
  assert.match(value, /^SS1:[A-Z2-7]{20}$/)
  assert.equal(value.slice(4), (await page.locator('#phoneCode').innerText()).replaceAll('-', ''))
  const bits = [...value.slice(4)]
    .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'))
    .join('')
  const bytes = Buffer.from(bits.match(/.{8}/g).map((x) => parseInt(x, 2)))
  const host = bytes.subarray(0, 4).join('.')
  let derive
  const proof = await post(host, 'phone', (pin) => {
    derive = (role) =>
      createHmac('sha256', bytes.subarray(4))
        .update(role + pin)
        .digest('hex')
    return 'X-Sensor: step\r\nX-Proof: ' + derive('phone')
  })
  assert.ok(proof.includes('X-Proof: ' + derive('server')))
  await page.locator('#stepBar').waitFor()
  const auth = () => 'Authorization: Bearer ' + derive('token')
  assert.match(await post(host, 'ready', auth, '{}'), /X-Stride: 70/)
  assert.match(await post(host, 'ready', () => 'Authorization: Bearer invalid', '{}'), /^HTTP\/1.0 403/)
  const id = randomBytes(16).toString('hex')
  for (const steps of [0, 20]) {
    const reply = await post(
      host,
      'sample',
      () => auth() + '\r\nX-Session-Stride: 73.2',
      JSON.stringify({ id, elapsed: 16000 + steps * 800, steps, bpm: 0, stopped: false }),
    )
    assert.match(reply, /^HTTP\/1.0 204/)
    await page
      .locator('#trialHint')
      .getByText(steps ? /Geschafft/ : /Noch keine/)
      .waitFor()
  }
  await button('Diagnosebericht kopieren')
  const report = await page.evaluate(() => navigator.clipboard.readText())
  assert.ok(report.includes('Erste Schritte · Empfangen'))
  for (const secret of [host, id, value.slice(4), derive('token'), '20 Schritte'])
    assert.ok(!report.includes(secret))
  const archive = (key, steps) =>
    post(
      host,
      'archive',
      auth,
      JSON.stringify({
        id: key,
        date: Date.now() - 33000,
        stride: 73.2,
        points: [
          [0, 0, 0, false],
          [16000, 0, 0, false],
          [33000, steps, 0, false],
        ],
      }),
    )
  assert.match(await archive(id, 20), /^HTTP\/1.0 202/)
  await page.getByText('Runde gespeichert', { exact: true }).waitFor()
  assert.match(await archive(id, 20), /^HTTP\/1.0 204/)
  const verify = async () => {
    const saved = await page.evaluate(async () => {
      const { openSave, sample } = await import('./game.js')
      const db = await openSave()
      const [rounds, active, city] = await db.read()
      db.close()
      return [rounds.length, !!active, sample(rounds[0]).meters, city.watchSync.done.length]
    })
    return saved
  }
  assert.deepEqual(await verify(), [1, false, 14.64, 1])
  await page.locator('.close').click()
  await page.locator('#watch').click()
  await button('Empfang aktivieren')
  await page.locator('#dialog').waitFor({ state: 'hidden' })
  const empty = randomBytes(16).toString('hex')
  assert.match(
    await post(
      host,
      'sample',
      auth,
      JSON.stringify({ id: empty, steps: 0, elapsed: 1000, bpm: 0, stopped: false }),
    ),
    /^HTTP\/1.0 204/,
  )
  await page.waitForFunction(() => document.querySelector('#mode').textContent.includes('Sensor'))
  assert.match(await archive(empty, 0), /^HTTP\/1.0 202/)
  await page.getByText('Keine Schritte · Runde nicht gewertet', { exact: true }).waitFor()
  assert.match(await archive(empty, 0), /^HTTP\/1.0 204/)
  await page.reload()
  await page.locator('#start:enabled').waitFor()
  assert.deepEqual(await verify(), [1, false, 14.64, 2])
  assert.deepEqual(errors, [])
  console.log('Both QR codes, renewal, TLS, trial, sensor and diagnostic checks OK')
} finally {
  await page
    .evaluate(() => fetch('/watch/stop', { method: 'POST', headers: { 'X-Schrittstadt': 'watch' } }))
    .catch(() => {})
  await browser.close()
}
