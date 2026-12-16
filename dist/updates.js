import { esc } from './profiles.js'
import { openSave } from './game.js'

async function request(command, body, confirmation = '') {
  const res = await fetch('/updates/' + command, {
    method: 'POST',
    headers: { 'X-Schrittstadt': 'watch', 'X-Confirmation': confirmation },
    body,
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw Error('Starte Schrittstadt nach dem Training neu, um Updates zu verwenden.')
  const result = await res.json()
  if (result.error) throw Error(result.error)
  return result
}

export async function confirmUpdate(notice) {
  if (!window.updateTicket) return
  try {
    await request('confirm', null, window.updateTicket)
    clearTimeout(window.updateTimer)
    notice('Update erfolgreich installiert.')
  } catch {
    notice('Update nicht bestätigt. Die vorherige Version wird geladen.', 0)
  }
}

export function updatePanel(ui, registry, db, download, exclusive) {
  const title = 'Offline-Updates'
  const fail = (e) => {
    ui.show(title, '<p>' + esc(e.message) + '</p>', [['Zurück', home]])
    ui.parent(home)
  }
  async function install(file, info) {
    await exclusive(async () => {
      ui.show(title, '<p>Spielstände werden gesichert …</p>')
      for (const player of registry.list) {
        const store = player === registry.current ? db : await openSave(player.id)
        try {
          const [rounds, active, city] = await store.read()
          if (active) throw Error('Bitte zuerst die Runde in „' + player.player + '“ beenden.')
          const key = player.id === 'default' ? 'stride' : 'stride.' + player.id
          if (city)
            await store.snapshot({
              format: 'Schrittstadt-4',
              city,
              rounds,
              active: null,
              stride: Number(localStorage.getItem(key)) || 70,
            })
        } finally {
          if (store !== db) store.close()
        }
      }
      await request('apply', file, info.digest)
      location.reload()
    }, fail)
  }
  async function home() {
    ui.show(title, '<p id="updateStatus">Version wird geprüft …</p>')
    const status = document.getElementById('updateStatus')
    try {
      const info = await request('status')
      const prior = await db.snapshotRead()
      if (!status.isConnected || !status.closest('dialog').open) return
      const locked = ui.busy() || info.pending
      ui.show(
        title,
        '<p>Schrittstadt ' +
          esc(info.version) +
          ' · ' +
          esc(info.platform) +
          '</p>' +
          (locked
            ? '<p>Beende zuerst das Training und den Uhrenempfang.</p>'
            : '<p>Wähle eine signierte .ssupdate-Datei für diesen PC. Vor der Installation werden alle Profile dieses Browsers lokal gesichert.</p>') +
          '<input type="file" id="updateFile" accept=".ssupdate" hidden>',
        [
          ...(!locked
            ? [['Updatedatei prüfen', () => document.getElementById('updateFile').click(), 'primary']]
            : []),
          ...(prior ? [['Sicherung vor Update herunterladen', () => download(prior)]] : []),
          ['Zurück zum Spiel', ui.close],
        ],
      )
      const picker = document.getElementById('updateFile')
      picker.onchange = async () => {
        const file = picker.files[0]
        if (!file || ui.busy()) return
        try {
          if (!file.name.toLowerCase().endsWith('.ssupdate') || file.size > 16 * 1024 ** 2)
            throw Error('Bitte eine .ssupdate-Datei bis 16 MB wählen.')
          const preview = await request('check', file)
          if (!picker.isConnected || !picker.closest('dialog').open || ui.busy()) return
          ui.show(
            title,
            '<p>Signatur und Plattform geprüft.</p><p>' +
              esc(info.version) +
              ' → <strong>' +
              esc(preview.version) +
              '</strong></p><p>Das Spiel wird nach der Sicherung neu geladen. Startet die neue Version nicht, kehrt Schrittstadt automatisch zur vorherigen zurück.</p>',
            [
              ['Sichern & installieren', () => install(file, preview), 'primary'],
              ['Abbrechen', home],
            ],
          )
          ui.parent(home)
        } catch (e) {
          if (picker.isConnected && picker.closest('dialog').open) fail(e)
        }
      }
    } catch (e) {
      if (status.isConnected && status.closest('dialog').open) fail(e)
    }
  }
  home()
}
