import { qrcode } from './vendor/qrcode.js'
import { local } from './wizard.js'

const apk = 'https://github.com/citrondon/schrittstadt/releases/download/v10.1.1/Schrittstadt-Import.apk'
const el = (id) => document.getElementById(id)
function qr(value, label) {
  const code = qrcode(0, 'M')
  code.addData(value)
  code.make()
  const n = code.getModuleCount()
  let path = ''
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (code.isDark(y, x)) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'
  return (
    '<svg class="setupQR" role="img" aria-label="' +
    label +
    '" viewBox="0 0 ' +
    (n + 8) +
    ' ' +
    (n + 8) +
    '" shape-rendering="crispEdges"><path d="' +
    path +
    '"/></svg>'
  )
}

export function checks(state = {}, failed = false) {
  const live = state.samplePhone && !!state.sample && state.age < 6000
  const linked =
    !failed && state.active && (live || (state.pairedNow && state.pairAge < 6000 && !state.sample))
  return [
    ['PC-Empfang', failed ? 'Keine Antwort' : state.active ? 'Bereit' : 'Wartet'],
    ['Handy', state.paired ? 'Gekoppelt' : 'Wartet'],
    ['Netzwerk', linked ? 'Erreichbar' : 'Unbestätigt'],
    ['TCP 8732', linked ? 'Durchlässig' : 'Unbestätigt'],
    [
      'Sensor',
      state.samplePhone && state.sample?.steps > 0
        ? !live || failed
          ? 'Keine neuen Daten'
          : state.sample.paused
            ? 'Pausiert'
            : 'Zählt'
        : { step: 'Vorhanden', motion: 'Bewegung', none: 'Fehlt' }[state.sensor] || 'Ungeprüft',
    ],
    ['Erste Schritte', state.samplePhone && state.sample?.steps > 0 ? 'Empfangen' : 'Wartet'],
  ]
}

export function phoneGuide({ show, profile, connect, stop, close, receiver, watch }) {
  let setup,
    last,
    deadline,
    failed = false,
    verified = false,
    renewing = false
  function report() {
    // Whitelist only fixed labels, never copy device or training data.
    return ['Schrittstadt 10.1.1', ...checks(last, failed).map((r) => r.join(' · '))].join('\n')
  }
  async function copy() {
    const target = el('pairInfo')
    try {
      await navigator.clipboard.writeText(report())
      target.textContent = 'Diagnose kopiert. Sie enthält nur den Prüfstatus.'
    } catch {
      const area = document.createElement('textarea')
      area.readOnly = true
      area.value = report()
      target.replaceChildren(area)
      area.select()
    }
  }
  function download() {
    show(
      'Handy einrichten',
      '<p class="setupStage">1 von 3 · Android ab Version 14</p>' +
        qr(apk, 'Android-App herunterladen') +
        '<p>Scanne den Code mit der normalen Handykamera und installiere <a href="' +
        apk +
        '">Schrittstadt Import</a>. Öffne die App und wähle „Live mit dem Handy“.</p>' +
        '<p>Handy und PC brauchen dasselbe Heimnetz. Am PC geht auch LAN. Eine neue Kopplung ersetzt das bisherige Handy dieses Profils.</p>' +
        '<p id="watchInfo" role="status"></p>',
      [
        ['Kopplungscode anzeigen', () => connect('auto'), 'primary'],
        ['Adresse selbst eingeben', manual],
        ['Zurück', watch],
      ],
    )
  }
  function manual() {
    show(
      'WLAN-Adresse',
      '<p>Falls mehrere Netzwerke aktiv sind, gib die WLAN-Adresse aus „Live mit dem Handy“ ein.</p>' +
        '<input id="phoneAddress" aria-label="WLAN-Adresse" placeholder="192.168.1.23" maxlength="15"><p id="watchInfo" role="status"></p>',
      [
        [
          'Code anzeigen',
          () => {
            const ip = el('phoneAddress').value.trim()
            if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) connect(ip)
            else el('watchInfo').textContent = 'Bitte eine gültige WLAN-Adresse eingeben.'
          },
          'primary',
        ],
        ['Zurück', download],
      ],
    )
  }
  async function renew() {
    const target = el('pairInfo')
    if (!target || last?.sample || last?.pairedNow || !setup || renewing) return
    renewing = true
    try {
      const fresh = await receiver('phone', '', false, { 'X-Phone': setup.phone })
      if (target.isConnected && setup && !verified && el('dialog').open) pair(fresh, setup.phone)
    } catch (e) {
      target.textContent = e.message
    } finally {
      renewing = false
    }
  }
  async function firewall() {
    const phone = el('fireIP').value.trim(),
      host = setup.host,
      info = el('pairInfo')
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(phone)) {
      info.textContent = 'Gib die WLAN-Adresse aus der Handy-App ein.'
      return
    }
    if (!confirm('Nur für ' + phone + ' den TCP-Port 8732 an ' + host + ' freigeben?')) return
    try {
      await local('/setup/phone-firewall', profile, { phone, host })
      info.textContent = 'Freigabe eingerichtet. Scanne den Code erneut.'
    } catch (e) {
      info.textContent = e.message
    }
  }
  const diag = '<div id="linkChecks"></div><p id="pairInfo" role="status"></p>'
  function pair(data, phone) {
    setup = { ...data, phone }
    last = { active: true, pairing: true }
    verified = false
    failed = false
    deadline = Date.now() + 180000
    show(
      'Handy koppeln',
      '<p class="setupStage">2 von 3 · Nur mit dem eigenen Handy scannen</p>' +
        '<div id="pairQR">' +
        qr('SS1:' + data.code.replaceAll('-', ''), 'Kopplungscode') +
        '</div>' +
        '<p>Tippe in „Live mit dem Handy“ auf „QR-Code scannen“ oder gib den Code ein.</p>' +
        '<strong id="phoneCode"></strong><p id="pairClock"></p>' +
        diag +
        '<details><summary>Keine Verbindung?</summary><p>Prüfe WLAN und privates Heimnetz. Gastnetz oder VPN können die Verbindung blockieren. Für die Freigabe trägst du nur die WLAN-Adresse deines Handys ein.</p>' +
        '<input id="fireIP" aria-label="WLAN-Adresse des Handys" maxlength="15" placeholder="192.168.1.23">' +
        '<button class="action" id="allowPhone">Firewall-Freigabe einrichten</button>' +
        '<button class="action" id="chooseIP">Anderes Netzwerk wählen</button></details>',
      [
        ['Neuer Code', renew],
        ['Diagnosebericht kopieren', copy],
        ['Empfang beenden', stop],
      ],
    )
    el('phoneCode').textContent = data.code
    if (phone !== 'auto') el('fireIP').value = phone
    el('allowPhone').onclick = firewall
    el('chooseIP').onclick = () => {
      stop()
      manual()
    }
    update(last)
  }
  function trial() {
    verified = true
    setup = null
    show(
      '20 Schritte zur Probe',
      '<p class="setupStage">3 von 3 · Handy gekoppelt</p><p>Tippe am Handy auf „Starten“, erlaube körperliche Aktivität und stecke es in die Hosentasche. Gehe 20 Schritte am Stück. Sie zählen bereits zu deiner Runde.</p>' +
        '<progress id="stepBar" max="20" value="0"></progress><p id="trialHint" role="status"></p>' +
        diag,
      [
        ['Zum Spiel', close, 'primary'],
        ['Diagnosebericht kopieren', copy],
        ['Empfang / Runde beenden', stop],
      ],
    )
  }
  function update(state) {
    if (!setup && !verified) return
    failed = !state
    if (state) last = state
    if (!el('dialog').open || !el('linkChecks')) return
    if (failed)
      el('pairInfo').textContent = 'Der PC-Empfang antwortet nicht. Bitte Starter und Verbindung prüfen.'
    else if (el('pairInfo').textContent.startsWith('Der PC-Empfang')) el('pairInfo').textContent = ''
    if (el('phoneCode')) {
      if (last.pairedNow) trial()
      else {
        const sec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
        if (!last.pairing || !sec) {
          el('pairQR').replaceChildren()
          el('phoneCode').textContent = ''
        }
        el('pairClock').textContent =
          last.pairing && sec ? 'Gültig für ' + sec + ' Sekunden' : 'Abgelaufen · Neuen Code anfordern'
      }
    }
    const rows = checks(last, failed)
    const checkMarkup = rows
      .map(([name, value]) => '<div class="row"><span>' + name + '</span><b>' + value + '</b></div>')
      .join('')
    if (el('linkChecks').innerHTML !== checkMarkup) el('linkChecks').innerHTML = checkMarkup
    if (el('stepBar')) {
      const sample = last.samplePhone ? last.sample : null,
        n = sample?.steps || 0
      el('stepBar').value = Math.min(20, n)
      el('trialHint').textContent =
        failed || (sample && last.age >= 6000)
          ? 'Verbindung unterbrochen. Prüfe WLAN und öffne die Handy-App erneut.'
          : last.sensor === 'none'
            ? 'Kein Bewegungssensor gefunden. Nutze den manuellen Modus.'
            : n >= 20
              ? 'Geschafft! Die Schritte kommen an. Du kannst direkt weitergehen.'
              : !sample
                ? 'Warte auf den Start am Handy …'
                : sample.paused
                  ? 'Pausiert · Am Handy auf „Weiter“ tippen.'
                  : !n && sample.elapsed >= 15000
                    ? 'Noch keine Schritte. Handy mitnehmen und die Berechtigung „Körperliche Aktivität“ prüfen.'
                    : n + ' von 20 Schritten'
    }
  }
  return {
    download,
    pair,
    update,
    active: () => verified,
    resume: () => {
      trial()
      update(failed ? null : last)
    },
    clear: () => {
      setup = last = null
      verified = false
    },
  }
}
