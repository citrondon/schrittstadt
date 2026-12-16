import { esc } from './profiles.js'
import { maxCardBytes, cardFor, validateCard, importCard } from './exchange.js'
import { sample } from './game.js'
import { stationArt } from './stationArt.js'
const el = (id) => document.getElementById(id)
const num = (m) => Math.floor(m).toLocaleString('de-DE') + ' m'
const time = (t) => Math.floor(t / 60000) + ':' + String(Math.floor(t / 1000) % 60).padStart(2, '0')
function describe(card) {
  const end = card.ghost?.points.at(-1)
  return (
    '<strong>' +
    esc(card.town) +
    '</strong> · ' +
    esc(card.player) +
    '<p>' +
    card.plots.length +
    ' Bauwerke · ' +
    card.pets.length +
    ' Tiere' +
    (card.style ? '<br>Mit Figur, Hamster und Stadtgestaltung' : '<br>Klassische Stadtkarte') +
    (end ? '<br>Laufgeist · ' + num(end[1]) + ' in ' + time(end[0]) + ' min' : '<br>Ohne Laufgeist') +
    '</p>'
  )
}
export function station(ui, profile) {
  const c = ui.city(),
    p = c.partner
  function home() {
    ui.station()
  }
  function page(title, body, actions) {
    ui.show(title, body, actions)
    el('dialog').classList.add('friends')
    if (title !== 'Freundschaftsbahnhof') ui.parent(home)
  }
  function exportView() {
    const list = ui.rounds()
    const choices = list
      .map((run, i) => ({ run, i }))
      .filter(({ run }) => run.elapsed > 0 && sample(run).meters > 0)
      .reverse()
    page(
      'Meine Stadt verschicken',
      '<div class="friendsForm"><label>Laufgeist auswählen<select id="choose8"><option value="-1">Nur die Stadt</option>' +
        choices
          .map(
            ({ run, i }) =>
              '<option value="' +
              i +
              '">' +
              new Date(run.date).toLocaleDateString('de-DE') +
              ' · ' +
              num(sample(run).meters) +
              ' · ' +
              time(run.elapsed) +
              ' min</option>',
          )
          .join('') +
        '</select></label><label>Version der Stadtkarte<select id="format86"><option value="2">8.6 · Mit Team, Wappen und Haus</option><option value="1">8.5 · Klassisch ohne Gestaltung</option></select></label><div id="preview8" class="ticket8"></div><p>Enthalten sind deine öffentliche Stadtkennung, Spieler- und Stadtname, Stadtplan, Region, Bewohnerzahl, Tiere und Drachenform. Ein Laufgeist enthält nur den relativen Zeit-, Strecken- und Tempoverlauf mit Pausen.</p><p>Puls, Gewicht, Datum, Chronik und Zugangsdaten bleiben bei dir.</p></div>',
      [
        [
          'Stadtkarte herunterladen',
          () => {
            try {
              const card = selected()
              const a = document.createElement('a')
              a.href = URL.createObjectURL(new Blob([JSON.stringify(card)], { type: 'application/json' }))
              a.download = card.town.replace(/[^\p{L}\p{N}_ -]/gu, '_') + '.schrittstadt'
              a.click()
              setTimeout(() => URL.revokeObjectURL(a.href), 2000)
            } catch (e) {
              el('preview8').textContent = e.message
            }
          },
          'primary',
        ],
        ['Zurück zum Bahnhof', home],
      ],
    )
    function selected() {
      return cardFor(c, profile, list[Number(el('choose8').value)], el('format86').value === '1')
    }
    const preview = () => {
      try {
        el('preview8').innerHTML = describe(selected())
      } catch (e) {
        el('preview8').textContent = e.message
      }
    }
    el('format86').onchange = preview
    el('choose8').onchange = preview
    preview()
  }
  function load() {
    const input = el('file8')
    input.value = ''
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return
      try {
        if (file.size > maxCardBytes || !file.name.toLowerCase().endsWith('.schrittstadt')) throw Error()
        const card = validateCard(JSON.parse(await file.text()))
        if (!input.isConnected || !el('dialog').open || ui.busy()) return
        if (card.id === profile.publicId) throw Error('Das ist deine eigene Stadtkarte.')
        page(
          'Partnerstadt einladen',
          '<div class="ticket8">' +
            describe(card) +
            '</div><p>' +
            (p
              ? card.id === p.id
                ? 'Aktualisiert die bisherige Stadtkarte.'
                : 'Ersetzt deine bisherige Partnerstadt.'
              : 'Deine eigene Stadt bleibt erhalten.') +
            ' Du kannst die Karte jederzeit neu einlesen.</p>',
          [
            [
              'Stadtkarte übernehmen',
              () => {
                if (ui.busy()) return
                importCard(c, profile, card)
                ui.save()
                home()
              },
              'primary',
            ],
            ['Abbrechen', home],
          ],
        )
      } catch (e) {
        if (input.isConnected)
          el('error8').textContent =
            e.message === 'Das ist deine eigene Stadtkarte.'
              ? e.message
              : 'Keine gültige Stadtkarte. Wähle eine .schrittstadt-Datei bis 8 MB.'
      }
    }
    input.click()
  }
  const results = ui.rounds().filter((r) => r.partner === p?.id && r.partner && r.result)
  const score = ['win', 'tie', 'loss'].map((x) => results.filter((r) => r.result === x).length).join(' · ')
  const actions = [['Online-Freunde', ui.online, 'primary']]
  if (p?.ghost)
    actions.push([
      c.rival === 7 ? 'Duell ausgewählt · zur Strecke' : 'Gegen ' + p.player + ' antreten',
      () => {
        c.rival = 7
        ui.save()
        ui.close()
        ui.notice('Nächste Runde gegen ' + p.player)
      },
      'primary',
    ])
  if (p) actions.push(['Partnerstadt besuchen', () => ui.visit(p)])
  actions.push(['Meine Stadt verschicken', exportView, 'secondary'])
  if (!ui.busy()) actions.push([p ? 'Stadtkarte aktualisieren' : 'Stadtkarte öffnen', load])
  page(
    'Freundschaftsbahnhof',
    '<canvas id="rail8" width="320" height="100" aria-label="Bahnhof im Abendlicht"></canvas>' +
      (p
        ? '<div class="ticket8">' +
          describe(p) +
          '<small>Siege · Remis · Niederlagen</small><b class="score8">' +
          score +
          '</b></div>' +
          ui.route()
        : '<h3>Dein Zug zur Partnerstadt</h3><p>Schick einem Freund deine Stadtkarte. Sobald du seine Datei öffnest, kannst du ihn besuchen und gegen seinen Laufgeist antreten.</p>') +
      (ui.busy() ? '<p>Eine neue Stadtkarte kannst du nach dem Training öffnen.</p>' : '') +
      '<input id="file8" hidden type="file" accept=".schrittstadt"><p id="error8" role="status"></p>',
    actions,
  )
  stationArt(el('rail8'), p, c.tradeRoute, c.design)
}
