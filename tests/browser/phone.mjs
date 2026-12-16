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
    'https://github.com/citrondon/schrittstadt/releases/download/v10.1.0/Schrittstadt-Import.apk',
  )
  await button('Kopplungscode anzeigen')
  await page.locator('#phoneCode').waitFor()
  const first = await read()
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
  const id = randomBytes(16).toString('hex')
  for (const steps of [0, 20]) {
    const reply = await post(
      host,
      'sample',
      () => 'Authorization: Bearer ' + derive('token'),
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
  assert.deepEqual(errors, [])
  console.log('Both QR codes, renewal, TLS, trial, sensor and diagnostic checks OK')
} finally {
  await page
    .evaluate(() => fetch('/watch/stop', { method: 'POST', headers: { 'X-Schrittstadt': 'watch' } }))
    .catch(() => {})
  await browser.close()
}
