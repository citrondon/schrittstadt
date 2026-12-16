import { lifePages } from './livingBook.js'
import { frontierPages } from './frontierBook.js'
import { universePages } from './universeBook.js'
import { guide, sections } from './guide.js'
import { center } from './journey.js'
import { goals, rivals, sample, fastestKm, totals } from './game.js'
import {
  worlds,
  stages,
  tier,
  techs,
  categories,
  catalog,
  items,
  events,
  options,
  weatherNames,
  times,
  seasons,
  atmosphere,
  available,
  emptyPlot,
  gridStats,
  price,
  pay,
  tasks,
  claim,
  upgrade,
  achievements,
  award,
  backupData,
} from './city.js'
import { paintTile, localSky, regionArt, hamster } from './art.js'
import { ctx, use, sky, box, mountains, meadow, pine } from './scenery.js'
import { graph, summary } from './watch.js'

const pages = [
  'Stadt',
  'Hamster',
  'Weltkarte',
  'Training',
  'Quests',
  'Forschung',
  'Bewohner',
  'Erfolge',
  'Inventar',
  'Album',
  'Chronik',
  'Einstellungen',
  ...sections,
  'Demo-Labor',
]
const get = (id) => document.getElementById(id)
const num = (n) => Math.floor(n).toLocaleString('de-DE')
const escapeText = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  )
const formatCost = (cost) =>
  Object.entries(cost)
    .map(([name, value]) => value + ' ' + name)
    .join(' · ')
const row = (label, value = '', description = '') =>
  '<div class="row"><span>' +
  label +
  (description ? '<small>' + description + '</small>' : '') +
  '</span><b>' +
  value +
  '</b></div>'
const progress = (value, max) =>
  '<progress value="' + Math.min(value, max) + '" max="' + max + '"></progress>'
const select = (label, list, index, key) =>
  '<label>' +
  label +
  '<select data-change="' +
  key +
  '">' +
  list
    .map(
      (name, i) => '<option value="' + i + '" ' + (index === i ? 'selected' : '') + '>' + name + '</option>',
    )
    .join('') +
  '</select></label>'
const card = (title, body) => '<div class="card"><b>' + title + '</b><small>' + body + '</small></div>'
const wallet = (c) =>
  '<div class="wallet">' +
  Object.entries(c.stock)
    .map(([key, v]) => '<span>' + key + ' <b>' + num(v) + '</b></span>')
    .join('') +
  '<span>EP <b>' +
  num(c.meters / 10) +
  '</b></span></div>'
const requirements = {
  Jacke: ['', 'Die ersten Schritte', '', 'Frühaufsteher'],
  Hut: ['', '', 'Marathon', 'Stromanbieter'],
  Kostüm: ['', '', 'Nachtwanderer', 'Weltenbummler'],
  Schuhe: ['', '', 'Geisterjäger'],
  Brille: ['', 'Kaffeeläufer'],
  Geist: ['', '', 'Hamstermillionär'],
}
function regionPreview(canvas, index) {
  const before = ctx
  use(canvas.getContext('2d'))
  const w = canvas.width,
    h = canvas.height
  if (index === 0) sky(w, h, 71)
  else localSky(w, 71, index === 6 || index >= 8 ? 6 : 3, index)
  mountains(w, 79)
  if (index) regionArt(w, h + 5, 79, 2, 0, index)
  else {
    pine(29, h, 68, 34)
    pine(133, h, 59, 76)
    ctx.save()
    ctx.translate(w * 0.5, h - 3)
    ctx.scale(2.4, 2.4)
    paintTile(ctx, { name: 'Hütte', level: 2 }, 0, 0)
    ctx.restore()
  }
  box(0, h - 4, w, 4, worlds[index][5])
  use(before)
}
export function createBook(api) {
  const dialog = get('dialog')
  let page = 'Stadt',
    selected = center,
    category = 0,
    moving = null,
    period = 0,
    notice = '',
    roundIndex = -1
  let actions = [],
    onChange = {},
    after = []
  let serial = 0
  const extra = guide({
    api,
    button,
    dropdown,
    open,
    redraw,
    change,
    row,
    progress,
    after: (f) => after.push(f),
    escapeText,
    wallet,
    serial: () => serial++,
    preview: regionPreview,
  })
  function button(label, handler, style = '', disabled = false) {
    const id = actions.push(handler) - 1
    return (
      '<button data-action="' +
      id +
      '" class="' +
      style +
      '" ' +
      (disabled ? 'disabled' : '') +
      '>' +
      label +
      '</button>'
    )
  }
  function dropdown(label, list, index, key, action) {
    onChange[key] = action
    return select(label, list, index, key)
  }
  function redraw(message = '') {
    const scroll = dialog.scrollTop
    notice = message
    render()
    dialog.scrollTop = scroll
  }
  function change(message = '') {
    api.city().revision++
    api.persist()
    redraw(message)
  }
  function open(name, person, destination) {
    if (!api.ready()) return
    if (!available(api.city(), selected))
      selected = emptyPlot(api.city()) ?? Number(Object.keys(api.city().plots)[0])
    if (Number.isInteger(person)) {
      extra.init(api.city())
      extra.living.select(person)
    }
    if (Number.isInteger(destination)) extra.frontier.select(api.city(), destination)
    page = name
    notice = ''
    moving = null
    render()
    dialog.scrollTop = 0
  }
  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]')
    if (button && dialog.classList.contains('book')) actions[button.dataset.action]?.()
  })
  dialog.addEventListener('change', (event) => {
    const field = event.target
    if (field.dataset.change) onChange[field.dataset.change]?.(Number(field.value))
  })
  // Keep distance-sensitive controls current while the runner leaves the guide open.
  let mark = ''
  setInterval(() => {
    if (
      !dialog.open ||
      !dialog.classList.contains('book') ||
      !api.ready() ||
      ![
        ...lifePages,
        'Abenteuer',
        'Tiere',
        'Quests',
        'Hamster',
        'Weltkarte',
        'Sternenpost',
        'Briefkasten',
        'Höhlen',
        'Himmelsgarten',
      ].includes(page)
    )
      return
    const c = api.city(),
      sig = [
        page,
        c.adventures.events,
        c.adventures.active,
        Math.floor(c.meters / (page === 'Sternenpost' ? 1 : page === 'Höhlen' ? 10 : 50)),
      ].join('/')
    if (
      sig === mark ||
      dialog.querySelector('input:focus,select:focus') ||
      (page === 'Hamster' && get('petName')?.value !== c.name)
    )
      return
    mark = sig
    redraw(notice)
  }, 1300)
  function render() {
    actions = []
    onChange = {}
    after = []
    const c = api.city()
    extra.init(c)
    const content = [
      town,
      pet,
      map,
      training,
      quests,
      research,
      extra.living.people,
      badges,
      closet,
      album,
      history,
      settings,
      ...extra.pages,
    ][pages.indexOf(page)]
    const names = api.demo() ? pages : pages.slice(0, -1)
    const groups = [
      ['Entdecken', ...frontierPages],
      ['Kosmos', ...universePages],
      ['Leben', ...lifePages],
      ['Welt', 'Stadt', 'Weltkarte', 'Verkehr', 'Zuhause', 'Forschung'],
      ['Reise', 'Abenteuer', 'Sternenpost', 'Höhlen', 'Quests', 'Minispiele', 'Museum', 'Erfolge', 'Album'],
      ['Freunde', 'Hamster', 'Team', 'Tiere', 'Inventar'],
      ['Spiel', 'Training', 'Chronik', 'Kamera', 'Einstellungen', 'Demo-Labor'],
    ]
    const tabs = groups
      .map(
        ([group, ...list]) =>
          '<div class="tabline"><small>' +
          group +
          '</small>' +
          list
            .filter((n) => names.includes(n))
            .map((name) => button(name, () => open(name), page === name ? 'chosen' : ''))
            .join('') +
          '</div>',
      )
      .join('')
    const postal = ['Sternenpost', 'Briefkasten', 'Himmelsgarten', 'Höhlen'].includes(page)
    const html =
      (postal || frontierPages.includes(page) || universePages.includes(page) || lifePages.includes(page)
        ? ''
        : '<div class="tabs">' + tabs + '</div>') +
      (api.demo() ? '<div class="intro">Demo ×20 · Änderungen gelten nur für diese Vorschau.</div>' : '') +
      (notice ? '<p class="flash" role="status">' + escapeText(notice) + '</p>' : '') +
      content(c)
    api.show(page, html)
    dialog.classList.add('book')
    for (const paint of after) paint()
  }
  function town(c) {
    const grid = gridStats(c)
    function pick(slot) {
      if (moving !== null) {
        if (slot === moving) {
          moving = null
          redraw()
          return
        }
        if (slot in c.transport.tracks) return redraw('Hier verläuft eine Verkehrsverbindung.')
        if (c.plots[slot]) return redraw('Wähle ein freies Grundstück.')
        c.plots[slot] = c.plots[moving]
        delete c.plots[moving]
        moving = null
        selected = slot
        change('Gebäude versetzt.')
        return
      }
      selected = slot
      redraw()
    }
    const plot = c.plots[selected]
    const map = extra.board(c, selected, pick)
    let right = ''
    if (selected in c.transport.tracks) right = button('Zum Streckenbau', () => open('Verkehr'))
    else if (plot) {
      const item = items[plot.name] ?? { price: 10, category: 1, product: 'Gold', yield: 1 }
      right = '<h3>' + escapeText(plot.name) + ' · Stufe ' + plot.level + '</h3>'
      const effect =
        plot.name === 'Hamsterrad'
          ? '1 Energie je 10 m · +' + (plot.level - 1) * item.yield + ' Energie pro 100 m'
          : item.product === 'Speicher'
            ? 100 * plot.level + ' Energie Kapazität'
            : item.yield * plot.level +
              ' ' +
              (item.product === 'Einwohner' ? 'Wohnplätze' : item.product + ' pro 100 m')
      right +=
        '<p>' +
        effect +
        '</p><div class="inline">' +
        button(moving === null ? 'Verschieben' : 'Abbrechen', () => {
          moving = moving === null ? selected : null
          redraw(moving === null ? '' : 'Wähle ein freies Grundstück.')
        })
      if (!plot.original && !['Zuhause', 'Hamsterrad'].includes(plot.name))
        right += button('Einlagern', () => {
          c.bonus.push(plot.name + '|' + plot.level)
          delete c.plots[selected]
          moving = null
          change('Im Baulager gespeichert.')
        })
      right += '</div>'
      if (plot.level < 3)
        right +=
          '<p>' +
          formatCost(price(item, plot.level + 1)) +
          '</p>' +
          button(
            'Verbessern',
            () =>
              upgrade(c, plot)
                ? change('Stufe ' + plot.level + ' erreicht.')
                : redraw('Es fehlen Rohstoffe.'),
            'go',
          )
    } else {
      const storage = c.bonus.filter((name) => name.includes('|') || goals.some(([, g]) => name === g))
      right =
        '<h3>Hier bauen</h3>' +
        dropdown('Kategorie', categories, category, 'category', (i) => {
          category = i
          redraw()
        }) +
        '<div class="store">' +
        storage
          .map((label) =>
            button(escapeText(label.split('|')[0]) + '<small>Aus dem Lager</small>', () => {
              if (c.plots[selected]) return redraw('Dieses Feld ist inzwischen belegt.')
              const [name, level] = label.split('|')
              c.plots[selected] = { name, level: Number(level) || 1 }
              c.bonus.splice(c.bonus.indexOf(label), 1)
              change()
            }),
          )
          .join('') +
        catalog
          .filter((i) => i.category === category && i.name !== 'Frachtdepot')
          .map((item) => {
            const locked = item.research !== undefined && !c.tech.includes(item.research)
            const cost = price(item)
            return button(
              item.name +
                '<small>' +
                (locked ? 'Erfordert ' + techs[item.research][0] : formatCost(cost)) +
                '</small>',
              () => {
                if (c.plots[selected]) return redraw('Dieses Feld ist inzwischen belegt.')
                if (!pay(c, cost)) return redraw('Es fehlen Rohstoffe.')
                c.plots[selected] = { name: item.name, level: 1 }
                change(item.name + ' gebaut.')
              },
              '',
              locked,
            )
          })
          .join('') +
        '</div>'
    }
    const landCost = { Gold: 50 * (c.land + 1), Holz: 20, Stein: 12 }
    return (
      wallet(c) +
      '<div class="columns"><div>' +
      map +
      '<p>Freie Fläche zum Bauen oder Gebäude zum Ausbauen wählen.</p>' +
      (c.land < 5
        ? button('Land erschließen · ' + formatCost(landCost), () => {
            if (!pay(c, landCost)) return redraw('Es fehlen Rohstoffe.')
            c.land++
            change()
          })
        : '') +
      '</div><div>' +
      right +
      row('Einwohner', c.people + ' / ' + grid.homes) +
      row('Lager je Rohstoff', grid.storage) +
      '<p>Je 100 m bei Stromversorgung</p><div class="wallet">' +
      formatCost(grid.output) +
      '</div>' +
      button('Stromnetz', () => open('Hamster')) +
      '</div></div>'
    )
  }
  function pet(c) {
    const rank = c.previewTier ?? tier(c.meters),
      grid = gridStats(c)
    after.push(() => {
      const canvas = get('petPortrait')
      function draw(t) {
        if (!dialog.open || !canvas.isConnected) return
        const prior = ctx
        use(canvas.getContext('2d'))
        box(0, 0, 124, 62, '#151834')
        for (let i = 0; i < 36; i++) box((i * 71) % 124, (i * 31) % 62, 1, 1, '#59557f')
        hamster(60, 52, t / 1000, { ...api.scene(), city: c, stridePhase: t * 0.006 })
        use(prior)
        requestAnimationFrame(draw)
      }
      draw(performance.now())
    })
    const next = stages[rank + 1]
    return (
      wallet(c) +
      '<div class="columns"><div><canvas id="petPortrait" class="poster" width="124" height="62"></canvas><h3>' +
      escapeText(c.name) +
      ' · ' +
      stages[rank][1] +
      '</h3>' +
      (next
        ? progress(c.meters, next[0] * 1000) + '<p>' + next[1] + ' bei ' + next[0] + ' km</p>'
        : '<p>Galaktische Endstufe erreicht.</p>') +
      '<div class="inline"><input aria-label="Hamstername" id="petName" maxlength="18" value="' +
      escapeText(c.name) +
      '">' +
      button('Umbenennen', () => {
        const name = get('petName').value.trim()
        if (name) c.name = name
        change()
      }) +
      '</div></div><div><h3>Stromnetz</h3>' +
      button('Zum Pfotenbuch', () => open('Pfotenbuch'), 'go') +
      button('Evolution', () => open('Evolution')) +
      button('Nachtschicht', () => open('Nachtschicht')) +
      row('Batterie', c.stock.Energie + ' / ' + grid.capacity) +
      progress(c.stock.Energie, grid.capacity) +
      row('Verbrauch je 100 m', Math.max(1, Math.ceil(grid.load / 6)) + ' Energie') +
      '<p>10 Meter liefern 1 Energie und 1 EP. In Pausen versorgt der Akku die Stadt. Bei leerem Akku ruht die Produktion.</p>' +
      (api.demo()
        ? dropdown(
            'Entwicklung',
            stages.map((s) => s[1]),
            rank,
            'rank',
            (v) => {
              c.previewTier = v
              redraw()
            },
          )
        : '') +
      '<div class="inline">' +
      button('Team', () => open('Team')) +
      button('Tiere', () => open('Tiere')) +
      button('Kostüme', () => open('Inventar')) +
      button('Ausbauen', () => open('Stadt')) +
      '</div></div></div>'
    )
  }
  function map(c) {
    const region = worlds[c.region]
    const cards = worlds.map(([km, name, person, resource], i) => {
      const locked = !api.demo() && km * 1000 > c.meters
      return button(
        '<canvas width="166" height="84" data-map="' +
          i +
          '"></canvas><b>' +
          name +
          '</b><small>' +
          (locked ? 'Ab ' + num(km) + ' km' : person + ' · ' + resource) +
          '</small>',
        () => {
          c.region = i
          api.city().revision++
          api.persist()
          dialog.close()
          api.notice('Willkommen · ' + name)
        },
        c.region === i ? 'chosen' : '',
        locked,
      )
    })
    after.push(() =>
      document.querySelectorAll('[data-map]').forEach((el) => regionPreview(el, +el.dataset.map)),
    )
    const stage = c.missions[c.region]
    const target = [250, 1000][stage]
    const amount = c.miles[c.region]
    const balance = Math.floor(amount / 100) - (c.exchanged?.[c.region] ?? 0)
    return (
      '<div class="intro">' +
      region[1] +
      ' · ' +
      num(amount) +
      ' m erkundet · ' +
      num(balance) +
      ' ' +
      region[3] +
      '</div>' +
      button(
        '5 ' + region[3] + ' gegen 15 Forschung tauschen',
        () => {
          c.exchanged ??= worlds.map(() => 0)
          c.exchanged[c.region] += 5
          c.stock.Forschung += 15
          change('Tausch abgeschlossen. +15 Forschung')
        },
        '',
        balance < 5,
      ) +
      (target
        ? row(
            region[6 + stage],
            num(amount) + ' / ' + num(target) + ' m',
            'Auftrag von ' + region[2] + ' · ' + region[4],
          ) +
          progress(amount, target) +
          button(
            'Auftrag abschließen · 50 Gold',
            () => {
              c.missions[c.region]++
              c.stock.Gold += 50
              c.stock.Forschung += 10
              change('Auftrag erfüllt! +10 Forschung')
            },
            'go',
            amount < target,
          )
        : '<p>' + region[4] + ' ausgebaut · Beide Aufträge abgeschlossen.</p>') +
      '<p>Wähle eine Region für deinen nächsten Spaziergang. Neue Ziele öffnen sich mit deiner Gesamtstrecke.</p><div class="map">' +
      cards.join('') +
      '</div>'
    )
  }
  function training(c) {
    const list = api.rounds()
    const best = list.reduce((v, r) => Math.min(v, fastestKm(r)), Infinity)
    const descriptions = [
      'Sonst die letzte Runde',
      'Mit allen Pausen',
      'Höchstes Durchschnittstempo',
      Number.isFinite(best) ? api.time(best) : 'Ab einer Runde mit 1 km',
      'Mittlere Dauer und Geschwindigkeit',
      'Ein Kilometer in deinem Tempo',
      'Ohne Vergleich',
      c.partner?.ghost ? escapeText(c.partner.player) : 'Am Bahnhof einen Laufgeist importieren',
    ]
    return (
      button('Multiversum · fünf Gegner', () => open('Multiversum'), 'go') +
      '<p>Die Auswahl gilt ab der nächsten Runde. Bei gleicher Rundenzeit gewinnt die größere Strecke.</p><div class="choices">' +
      rivals
        .map((title, i) =>
          button(
            title + '<small>' + descriptions[i] + '</small>',
            () => {
              c.rival = i
              change()
            },
            c.rival === i ? 'chosen' : '',
            (i === 3 && !Number.isFinite(best)) || (i === 7 && !c.partner?.ghost),
          ),
        )
        .join('') +
      '</div>' +
      (c.rival === 5
        ? dropdown(
            'Tempo',
            Array.from({ length: 11 }, (_, i) => (1 + i * 0.5).toFixed(1) + ' km/h'),
            (c.target - 1) * 2,
            'pace',
            (i) => {
              c.target = 1 + i * 0.5
              change()
            },
          )
        : '') +
      '<h3>Expedition</h3><div class="inline">' +
      button(worlds[c.region][1] + ' · Weltkarte', () => open('Weltkarte')) +
      button('Pixel Watch', api.watch) +
      button('Statistik', () => open('Chronik')) +
      (!api.running() ? button('Demo spielen', api.demoStart) : '') +
      button('Zur Strecke', () => dialog.close(), 'go') +
      '</div>'
    )
  }
  function quests(c) {
    const today = c.days[new Date().toLocaleDateString('sv-SE')]?.claimed ?? []
    return (
      '<p>Jeden Tag drei neue Aufgaben. Training zählt nach dem Speichern der Runde. Manuelle Schritte werden mit 70 cm geschätzt.</p>' +
      tasks(c)
        .map(([name, n, total, key, amount, extra], i) => {
          const done = today.includes(name)
          return (
            row(
              name,
              button(
                done ? 'Abgeholt' : 'Einlösen',
                () => {
                  claim(c, i)
                  change('Belohnung abgeholt.')
                },
                'go',
                done || n < total,
              ),
              amount +
                ' ' +
                key +
                (extra ? ' · ' + extra : '') +
                ' · ' +
                Math.min(100, Math.floor((n / total) * 100)) +
                ' %',
            ) + progress(n, total)
          )
        })
        .join('') +
      '<h3>Regionale Aufträge</h3>' +
      button('Zu ' + worlds[c.region][2], () => open('Weltkarte'))
    )
  }
  function research(c) {
    return (
      wallet(c) +
      techs
        .map(([title, cost, requires, description], i) => {
          const done = c.tech.includes(i)
          const missing = requires.filter((n) => !c.tech.includes(n)).map((n) => techs[n][0])
          return row(
            title,
            button(
              done ? 'Erforscht' : cost + ' Forschung',
              () => {
                if (!pay(c, { Forschung: cost })) return redraw('Forschungspunkte fehlen.')
                c.tech.push(i)
                change(title + ' freigeschaltet.')
              },
              done ? '' : 'go',
              done || missing.length > 0,
            ),
            description + (missing.length ? ' · Benötigt ' + missing.join(' und ') : ''),
          )
        })
        .join('')
    )
  }
  function badges(c) {
    return (
      '<p>Spielerlevel ' +
      (1 + Math.floor(c.meters / 1000)) +
      ' · ' +
      num(c.meters / 10) +
      ' EP · ' +
      c.awards.length +
      ' / 10 Erfolge</p>' +
      achievements(c, api.rounds())
        .map(([name, _, desc]) =>
          row(
            name,
            c.awards.includes(name)
              ? button(c.title === name ? 'Aktiv' : 'Titel tragen', () => {
                  c.title = c.title === name ? '' : name
                  change()
                })
              : 'Offen',
            desc,
          ),
        )
        .join('')
    )
  }
  function closet(c) {
    return (
      '<div class="range">' +
      Object.entries(options)
        .map(([key, values]) => {
          const locked = (i) => {
            const needed = requirements[key]?.[i]
            if (needed && !c.awards.includes(needed)) return needed
            if (key === 'Begleiter' && i === 2 && c.meters < 5000) return '5 km'
            if (key === 'Begleiter' && i === 3 && !c.album.includes(3)) return 'Weißer Fuchs'
            return ''
          }
          return dropdown(
            key,
            values.map((v, i) => v + (locked(i) && !api.demo() ? ' · ' + locked(i) : '')),
            c.style[key],
            key,
            (i) => {
              if (!api.demo() && locked(i)) return redraw('Benötigt ' + locked(i))
              c.style[key] = i
              change()
            },
          )
        })
        .join('') +
      '</div><p>' +
      escapeText(c.bonus.filter((v) => !v.includes('|')).join(' · ')) +
      '</p>' +
      button('Ansehen', () => dialog.close(), 'go')
    )
  }
  function album(c) {
    return (
      '<p>' +
      c.album.length +
      ' / ' +
      events.length +
      ' Entdeckungen. Alle 250 Meter kann etwas passieren.</p><div class="gallery">' +
      events
        .map(([title, desc], i) => {
          if (api.demo())
            return button(title, () => {
              api.event(i)
              dialog.close()
            })
          return c.album.includes(i) ? card(title, desc) : card('Unentdeckt', 'Halte beim Gehen Ausschau.')
        })
        .join('') +
      '</div>'
    )
  }
  function history(c) {
    const now = new Date(),
      date = new Date(now)
    date.setHours(0, 0, 0, 0)
    if (period === 0) date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    if (period === 1) date.setDate(1)
    if (period === 2) date.setMonth(0, 1)
    const list = api.rounds().filter((r) => period === 3 || r.date >= date)
    const values = totals(list),
      selected = list.at(roundIndex)
    const n =
      period === 0 ? 7 : period === 1 ? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() : 12
    const bars = Array(n).fill(0)
    for (const r of list) {
      const day = new Date(r.date)
      const i = period === 0 ? (day.getDay() + 6) % 7 : period === 1 ? day.getDate() - 1 : day.getMonth()
      bars[i] += sample(r).meters
    }
    const maximum = Math.max(1, ...bars)
    if (selected?.watch) after.push(() => graph(selected))
    return (
      '<div class="inline">' +
      ['Woche', 'Monat', 'Jahr', 'Gesamt']
        .map((name, i) =>
          button(
            name,
            () => {
              period = i
              roundIndex = -1
              redraw()
            },
            period === i ? 'chosen' : '',
          ),
        )
        .join('') +
      '</div>' +
      row(
        'Strecke',
        num(values.meters) + ' m',
        api.time(values.time) + ' Gehzeit · ' + values.wins + ' Siege · ' + list.length + ' Runden',
      ) +
      '<div class="chart">' +
      bars
        .map(
          (m, i) =>
            '<div title="' +
            (i + 1) +
            ' · ' +
            num(m) +
            ' m" style="height:' +
            Math.max(2, (m / maximum) * 100) +
            '%"></div>',
        )
        .join('') +
      '</div>' +
      (selected
        ? dropdown(
            'Runde',
            list.map((r) => new Date(r.date).toLocaleString('de-DE')),
            roundIndex < 0 ? list.length - 1 : roundIndex,
            'round',
            (i) => {
              roundIndex = i
              redraw()
            },
          ) +
          row('Strecke', num(sample(selected).meters) + ' m', api.time(selected.elapsed)) +
          summary(selected, row)
        : '<p>Für diesen Zeitraum ist noch keine Runde gespeichert.</p>')
    )
  }
  function settings(c) {
    return (
      '<div class="range">' +
      [
        ['Tageszeit', times, 'time'],
        ['Wetter', weatherNames, 'weather'],
        ['Jahreszeit', seasons, 'season'],
      ]
        .map(([label, list, key]) =>
          dropdown(label, list, c[key], key, (i) => {
            c[key] = i
            change()
          }),
        )
        .join('') +
      dropdown('Laternen im Herzrhythmus', ['Aus', 'An'], Number(c.pulse), 'pulse', (i) => {
        c.pulse = !!i
        change()
      }) +
      dropdown('Uhr bei Meilenstein vibrieren', ['Aus', 'An'], Number(c.vibrate), 'vibrate', (i) => {
        c.vibrate = !!i
        change()
      }) +
      '</div>' +
      '<h3>Spielstand</h3><p>Die lokale Sicherung enthält Stadt, Runden und gespeicherte Pulswerte. Ein Import ersetzt den aktuellen Spielstand nach Bestätigung.</p><div class="inline">' +
      button('Exportieren', api.exportData, '', api.demo()) +
      button('Vorherige Sicherung', api.previous, '', api.demo()) +
      button('Importieren', () => get('restore').click(), '', api.running()) +
      '<input type="file" id="restore" accept=".json" hidden></div>'
    )
  }
  dialog.addEventListener('change', async (e) => {
    if (e.target.id !== 'restore' || !e.target.files[0] || api.running()) return
    try {
      const data = backupData(JSON.parse(await e.target.files[0].text()))
      if (
        !api.running() &&
        confirm('Aktuellen Spielstand durch diese Sicherung mit ' + data.rounds.length + ' Runden ersetzen?')
      )
        await api.restore(data)
    } catch {
      redraw('Sicherung ungültig oder Speicher nicht verfügbar.')
    }
  })
  return open
}
