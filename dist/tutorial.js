import { emptyPlot, items, price, pay } from './city.js'
import { portrait, profilePanel, esc } from './profiles.js'

export function plant(c) {
  const k = emptyPlot(c)
  if (k === undefined || !pay(c, price(items.Park))) return false
  c.plots[k] = { name: 'Park', level: 1 }
  c.revision++
  return true
}

export function tutorial(ui, registry) {
  const p = registry.current,
    el = (id) => document.getElementById(id)
  function set(step) {
    p.tutorial = step
    registry.persist()
    el('guide8').hidden = step < 0 || step > 5
    el('guide8').textContent = 'Rundgang · ' + (step + 1) + '/6'
  }
  function open(n = p.tutorial) {
    if (!Number.isInteger(n) || n < 0 || n > 5) n = 0
    set(n)
    const c = ui.city()
    const name = esc(c.name)
    const parts = [
      ['Willkommen in Schrittstadt!', 'Ich bin ' + name + ', dein Hamster. Wie heißen du und unsere Stadt?'],
      [
        'Wie möchtest du gehen?',
        'Mit der Uhr zählt jeder Schritt. Ohne Uhr stellst du am PC das Tempo deines Laufbands ein.',
      ],
      [
        'Deine ersten Meter',
        'Starte auf der Uhr oder unten im Spiel. Geh ein paar Schritte und öffne „Rundgang“ wieder. Mit der Leertaste pausierst du eine manuelle Runde.',
      ],
      [
        'Ein Park für unsere Stadt',
        'Pflanze einen Park für 2 Gold und 1 Holz oder wähle selbst einen Bauplatz auf dem Stadtplan.',
      ],
      [
        'Mit wem läufst du?',
        'Nach 500 m schlüpft dein erstes Tier. Mit R besuchst du deinen Drachen. Ab der zweiten Runde kannst du gegen deinen eigenen Laufgeist antreten.',
      ],
      [
        'Ab zum Bahnhof!',
        'Über F8 kannst du deine Stadt und einen Laufgeist als Datei teilen. Importiere die Stadt eines Freundes und besuche ihn, um eure Handelsroute zu eröffnen.',
      ],
    ]
    const buttons = []
    const next = () => open(n + 1)
    function jump(fn) {
      set(n + 1)
      fn()
    }
    if (n === 0)
      buttons.push(['Figur & Namen wählen', () => profilePanel(ui, registry).edit(false, next), 'primary'])
    if (n === 1) buttons.push(['Manuell laufen', next, 'primary'], ['Pixel Watch', () => jump(ui.watch)])
    if (n === 2) buttons.push(['Zur Strecke', ui.close, 'primary'])
    if (n === 3)
      buttons.push(
        [
          'Park bauen',
          () => {
            if (!plant(c)) {
              el('tip8').textContent =
                'Kein Platz oder zu wenig Material. Öffne den Stadtplan oder gehe weiter.'
              return
            }
            ui.save()
            jump(() => ui.book('Stadt'))
          },
          'primary',
        ],
        ['Selbst bauen', () => jump(() => ui.book('Stadt'))],
      )
    if (n === 4)
      buttons.push(
        ['Zum Drachen', () => jump(() => ui.book('Drache')), 'primary'],
        ['Tieralbum', () => jump(() => ui.book('Tiere'))],
        ['Laufgeister', () => jump(() => ui.book('Training'))],
      )
    if (n === 5)
      buttons.push([
        'Bahnhof öffnen',
        () => {
          set(6)
          ui.station()
        },
        'primary',
      ])
    buttons.push(
      n === 5
        ? [
            'Fertig',
            () => {
              set(6)
              ui.close()
            },
          ]
        : ['Weiter', next],
    )
    if (n > 0) buttons.push(['Zurück', () => open(n - 1)])
    if (n !== 5)
      buttons.push([
        'Überspringen',
        () => {
          set(-1)
          ui.close()
        },
      ])
    ui.show(
      parts[n][0],
      '<div class="friendsCard"><canvas id="portrait" width="100" height="51"></canvas><div><b>' +
        name +
        '</b><br>Rundgang · ' +
        (n + 1) +
        ' / 6</div></div><p id="tip8">' +
        parts[n][1] +
        '</p>',
      buttons,
    )
    portrait(el('portrait'), c)
  }
  return {
    open,
    init(fresh) {
      if (p.tutorial === undefined) {
        set(fresh ? 0 : -1)
        if (fresh) open(0)
      } else set(p.tutorial)
    },
  }
}
