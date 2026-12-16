import { esc } from './profiles.js'

export async function local(path, profile, body = {}, timeout = 110000) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'X-Schrittstadt': 'watch', 'X-Profile': profile.id, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  })
  if (!response.ok)
    throw Error('Bitte Schrittstadt nach dem Training neu starten, damit der neue Assistent bereitsteht.')
  const value = await response.json()
  if (value.error) throw Error(value.error)
  return value
}
export function watchWizard(ui, profile, back, live = back) {
  const el = (id) => document.getElementById(id)
  let info,
    paired = ''
  const title = 'Uhr einrichten'
  function page(step, html, buttons) {
    ui.show(
      title,
      '<div class="friendsForm" id="wizard"><strong>' +
        step +
        ' · ' +
        esc(profile.player) +
        '</strong>' +
        html +
        '<p role="status" id="wizardStatus"></p></div>',
      [...buttons, ['Zurück zum Empfang', back]],
    )
    if (step === '2 / 3')
      ui.parent(() => {
        paired = ''
        scan()
      })
    if (step === '3 / 3') ui.parent(connect)
  }
  async function request(cmd, body, done) {
    const status = el('wizardStatus')
    if (!status || ui.busy()) return
    const buttons = [...el('content').querySelectorAll('button')]
    buttons.forEach((b) => (b.disabled = true))
    status.textContent = 'Einen Moment …'
    try {
      const result = await local('/setup/' + cmd, profile, body)
      if (status.isConnected && el('dialog').open && !ui.busy()) done(result)
    } catch (e) {
      status.textContent = e.message
    } finally {
      buttons.forEach((b) => (b.disabled = false))
    }
  }
  function address(kind, label) {
    const choices = info[kind]
    const value = choices.length === 1 ? choices[0] : ''
    return (
      '<label>' +
      label +
      '<input autocomplete="off" id="address" list="endpoints" value="' +
      esc(value) +
      '" placeholder="IP:Port"></label><datalist id="endpoints">' +
      choices.map((v) => '<option value="' + esc(v) + '"></option>').join('') +
      '</datalist>'
    )
  }
  function scan() {
    page('1 / 3', '<p>Suche Uhren im Heimnetz …</p>', [['Erneut suchen', scan]])
    request('discover', {}, (data) => {
      info = data
      if (!data.adb)
        return page(
          '1 / 3',
          '<p>Für die einmalige Einrichtung brauchst du ADB. Lade die <a target="_blank" rel="noopener" href="https://developer.android.com/tools/releases/platform-tools?hl=de">Android Platform-Tools</a> für dein System herunter. Entpacke den Ordner <b>platform-tools</b> direkt in deinen Benutzerordner oder in Downloads.</p>',
          [['Erneut suchen', scan, 'primary']],
        )
      if (paired) return connect()
      page(
        '1 / 3',
        (data.configured
          ? '<p>Für dieses Profil ist schon ein Empfang eingerichtet. Bei unveränderter Adresse kannst du direkt zurück zum Empfang.</p>'
          : '') +
          '<p>Uhr und PC ins gleiche Heimnetz bringen. Auf der Uhr unter System → Info → Versionen siebenmal „Build-Nummer“ antippen. Unter Entwickleroptionen ADB- und WLAN-Debugging einschalten.</p><p>Öffne „Gerät mit Kopplungscode koppeln“. Lass das Fenster offen und suche erneut oder gib die Adresse selbst ein.</p>' +
          address('pairing', 'Adresse im Kopplungsfenster') +
          '<label>Kopplungscode<input id="code" type="password" maxlength="6" inputmode="numeric" autocomplete="off"></label>',
        [
          [
            'Koppeln',
            () => {
              const code = el('code').value
              el('code').value = ''
              request('pair', { address: el('address').value.trim(), code }, () => {
                paired = el('address').value.split(':')[0]
                scan()
              })
            },
            'primary',
          ],
          ['Erneut suchen', scan],
          ['Bereits gekoppelt', connect],
          ...(data.device ? [['Verbindung prüfen', probe]] : []),
        ],
      )
    })
  }
  function connect() {
    page(
      '2 / 3',
      '<p>Gehe zurück zur Hauptseite „Debugging über WLAN“. Hier steht der Verbindungsport. Wähle die Adresse deiner Uhr. Sie wird diesem Profil fest zugeordnet.</p>' +
        address('connect', 'Verbindungsadresse der Uhr'),
      [
        [
          'Schrittstadt installieren',
          () =>
            request('install', { address: el('address').value.trim() }, (data) => {
              info = data
              probe()
            }),
          'primary',
        ],
        [
          'Neu suchen',
          () => {
            paired = ''
            scan()
          },
        ],
      ],
    )
    if (paired) el('address').value = info.connect.find((v) => v.startsWith(paired + ':')) || ''
  }
  function probe() {
    page('3 / 3', '<p>Teste den Weg von deiner Uhr zum PC …</p>', [['Noch einmal testen', probe]])
    request('probe', {}, (data) => {
      if (data.reachable)
        return page(
          '3 / 3',
          '<p>Verbindung steht! Schalte ADB- und WLAN-Debugging aus. Lass WLAN an. Aktiviere den Empfang und starte auf der Uhr. Prüfe Puls und Schritte im Spiel. Nach der ersten Runde kannst du die gemessene Laufbandstrecke zum Kalibrieren eintragen.</p>',
          [['Zum Live-Test', live, 'primary']],
        )
      const rule = 'TCP von ' + info.device.split(':')[0] + ' zu ' + info.host + ' auf Port 8732'
      page(
        '3 / 3',
        '<p>Die Uhr erreicht den PC noch nicht. Prüfe zuerst WLAN und ADB. Falls die Firewall blockiert, kannst du diese dauerhafte Ausnahme zulassen.</p><p>' +
          esc(rule) +
          '</p>',
        [
          ['Erneut testen', probe, 'primary'],
          [
            'Firewall-Freigabe …',
            () => {
              if (confirm('Dauerhaft erlauben? ' + rule))
                request('firewall', { confirm: info.device, host: info.host }, probe)
            },
          ],
        ],
      )
    })
  }
  scan()
}
