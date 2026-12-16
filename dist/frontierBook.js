import {
  localAction,
  seaAccord,
  dragonRank,
  dragonLevels,
  element,
  elements,
  destinations,
  vessels,
  seas,
  fish,
  shipyard,
  dive,
  launchable,
  countries,
  pact,
  sendEnvoy,
  advanceRealms,
  tales,
  enqueue,
  decide,
} from './frontier.js'
import { flight, ocean, specimen, kingdomMap, capitals } from './frontierArt.js'
import { pname, young } from './life.js'
import { kinName } from './universe.js'

export const frontierPages = ['Stadtviertel', 'Tiefsee', 'Drache', 'Eilpost', 'Königreiche']
const line = (s) => '<div class="inline">' + s + '</div>',
  h = (s) => '<h3>' + s + '</h3>',
  p = (s) => '<p>' + s + '</p>'
const card = (s) => '<section class="lifeSheet">' + s + '</section>'
const cols = (a, b) => '<div class="columns cosmos frontier"><div>' + a + '</div><div>' + b + '</div></div>'
const num = (n) => Math.ceil(n).toLocaleString('de-DE')
export function frontierBook(ui, canvas) {
  const { api, button: b, escapeText: esc, dropdown, open, row, progress, change, redraw, after } = ui
  let owner, place, who, sea, crew, nation, envoy, story
  function select(c, id = 0) {
    if (owner !== c.frontier) {
      owner = c.frontier
      who = nation = envoy = story = 0
      sea = owner.sea.trip?.n ?? 0
      crew = []
    }
    place = id
  }
  const walk = () =>
    api.demo()
      ? b('500 m gehen', () => {
          api.simulate('offline')
          redraw()
        })
      : ''
  function nav(c, page) {
    if (owner !== c.frontier) select(c)
    const f = c.frontier
    const signature = () =>
      [
        f.turn,
        f.news.serial,
        !!f.sea.trip,
        !!f.summit,
        !!f.monument,
        dragonRank(c),
        Math.floor(f.walk / 250),
      ].join('/')
    const initial = signature()
    after(() => {
      const anchor = document.getElementById('frontNav')
      const tick = () => {
        if (!anchor.isConnected || !document.getElementById('dialog').open) return
        const input = document.querySelector('#dialog input:focus,#dialog select:focus')
        if (!input && initial !== signature()) {
          redraw()
          return
        }
        for (const el of document.querySelectorAll('[data-left7]')) {
          const remaining = +el.dataset.left7 - (f.walk - Number(el.dataset.start7))
          const text = num(Math.max(0, remaining)) + ' m'
          if (text !== el.textContent) el.textContent = text
          const meter =
            el.parentElement.nextElementSibling?.tagName === 'PROGRESS'
              ? el.parentElement.nextElementSibling
              : el.parentElement.previousElementSibling
          if (meter?.tagName === 'PROGRESS') meter.value = meter.max - remaining
        }
        setTimeout(tick, 400)
      }
      tick()
    })
    return (
      '<div class="lifeNav" id="frontNav">' +
      b('‹ Stadt', () => open('Stadt')) +
      frontierPages.map((title, i) => b(title, () => open(title), i === page ? 'chosen' : '')).join('') +
      b('Universum', () => open('Planet')) +
      '</div>'
    )
  }
  const remaining = (c, n) =>
    '<span data-left7="' + n + '" data-start7="' + c.frontier.walk + '">' + num(n) + ' m</span>'
  const act = (ok, text) =>
    ok ? change(text) : redraw('Das geht gerade nicht. Prüfe Vorräte und Fortschritt.')
  function district(c) {
    const tabs = nav(c, 0),
      f = c.frontier,
      lot = f.home,
      turn = Math.floor(f.walk / 250)
    const people = c.life.folk.flatMap((v, i) =>
      c.life.trip?.team.includes(i) || f.sea.trip?.crew.includes(i) ? [] : [i],
    )
    if (!people.includes(who)) who = people[0]
    const use = (title, id, disabled = false) =>
      b(title, () => act(localAction(c, id, who), 'Erledigt · ' + title), '', disabled)
    const content = [
      () =>
        p('Dein Garten liefert je Ausbaustufe eine Nahrung pro 500 m. Mit Pool kommt eine weitere dazu.') +
        row('Beete', lot.garden + ' / 3') +
        row('Pool', lot.pool ? 'Gefüllt' : 'Bauplatz frei') +
        line(
          use('Beet pflanzen · 5 Holz', 'garden', lot.garden >= 3 || c.stock.Holz < 5) +
            use('Pool bauen · 10 Stein', 'pool', lot.pool || c.stock.Stein < 10) +
            b('Haus einrichten', () => open('Zuhause')),
        ),
      () =>
        p('Am Markt bekommst du Baumaterial für deinen Garten und die U-Boot-Werft.') +
        line(
          use('5 Holz · 4 Gold', 'buy', c.stock.Gold < 4) +
            use('5 Stein · 5 Gold', 'stone', c.stock.Gold < 5),
        ),
      () =>
        p(
          'Koche für deine Nachbarn. Ein Menü kostet 2 Nahrung und bringt 6 Gold. Alle 250 m kommen neue Gäste.',
        ) +
        row('Servierte Menüs', lot.meals) +
        line(use('Menü servieren', 'meal', lot.lastMeal === turn || c.stock.Nahrung < 2)),
      () =>
        p('Fahr mit dem Riesenrad und genieße die Aussicht. Pro 250 m gibt es eine Freifahrt und 2 Gold.') +
        row('Fahrten', lot.rides) +
        p('Öffne den Park in 3D und drücke auf „Einsteigen“.'),
      () =>
        people.length
          ? dropdown(
              'Wen möchtest du besuchen?',
              people.map((i) => esc(pname(c, i))),
              people.indexOf(who),
              'guest7',
              (i) => {
                who = people[i]
                redraw()
              },
            ) +
            line(
              use('Zum Tee · +2 Nahrung', 'visit', lot.visits[who] === turn) +
                b('Lebenslauf', () => open('Bewohner', who)),
            ) +
            p('Nach 250 m ist der nächste Besuch bei derselben Person möglich.')
          : p('Alle sind unterwegs.'),
    ]
    return (
      tabs +
      cols(
        '<div class="wardList">' +
          destinations
            .map((label, i) =>
              b(
                '<span>0' + (i + 1) + '</span>' + label,
                () => {
                  place = i
                  redraw()
                },
                i === place ? 'chosen' : '',
              ),
            )
            .join('') +
          '</div>' +
          line(
            b('Durch die Stadt gehen', () => api.camera(3)) + b('Stadtplan', () => open('Stadt')) + walk(),
          ) +
          p(
            'In 3D bewegst du dich mit WASD oder einem Klick. Ziehe zum Umschauen. E betritt Gebäude oder führt zurück. Bei einer laufenden Runde folgt das automatische Gehen deinem Tempo.',
          ),
        card(
          '<span>DEIN VIERTEL</span>' +
            h(destinations[place]) +
            content[place]() +
            line(b('In 3D öffnen', () => api.visit(place, who), 'go', place === 4 && !people.length)) +
            '<div class="wallet">' +
            ['Holz', 'Stein', 'Nahrung', 'Gold']
              .map((k) => '<span>' + k + ' <b>' + num(c.stock[k]) + '</b></span>')
              .join('') +
            '</div>',
        ),
      )
    )
  }
  function deep(c) {
    const tabs = nav(c, 1),
      s = c.frontier.sea,
      trip = s.trip,
      next = vessels[s.ship + 1]
    const pool = c.life.folk.flatMap((v, i) => (!young(c, v) && !c.life.trip?.team.includes(i) ? [i] : []))
    crew = crew.filter((i) => pool.includes(i))
    if (!crew.length && pool.length) crew.push(pool[0])
    if (trip) sea = trip.n
    const locked = !launchable(c, sea)
    const count = s.visits.filter(Boolean).length
    return (
      tabs +
      cols(
        canvas(360, 181, (g, t) => ocean(g, c, sea, t), null, true, 'Unterwasserwelt · ' + seas[sea][0]) +
          line(
            seas
              .map(([name], i) =>
                b(
                  name,
                  () => {
                    sea = i
                    redraw()
                  },
                  sea === i ? 'chosen' : '',
                  !!trip,
                ),
              )
              .join(''),
          ) +
          h(seas[sea][0]) +
          p(
            s.visits[sea]
              ? seas[sea][2]
              : [
                  'Das Wrack im Riff trägt ein unbekanntes Wappen.',
                  'Unter diesem Sand lag einst eine Stadt.',
                  'Das Sonar empfängt einen langen, tiefen Ton.',
                  'Wer singt hinter den Toren des Palastes?',
                ][sea],
          ) +
          h('Logbuch · ' + s.caught.filter(Boolean).length + ' / 12 Arten') +
          '<div class="species7">' +
          fish
            .map(
              (title, i) =>
                '<div>' +
                (s.caught[i]
                  ? canvas(48, 30, (g, t) => specimen(g, i, t)) +
                    '<span>' +
                    title +
                    ' × ' +
                    s.caught[i] +
                    '</span>'
                  : '<small>?</small>') +
                '</div>',
            )
            .join('') +
          '</div>',
        card(
          '<span>WERFT · ' +
            num(c.stock.Holz) +
            ' HOLZ</span>' +
            h(s.ship < 0 ? 'Dein erstes U-Boot' : 'U-Boot „' + vessels[s.ship][0] + '“') +
            (next
              ? line(
                  b(
                    next[0] + ' bauen · ' + next[1] + ' Holz',
                    () => act(shipyard(c), 'U-Boot einsatzbereit.'),
                    'go',
                    !!trip || count < next[2] || c.stock.Holz < next[1],
                  ),
                ) + (count < next[2] ? p('Erkunde zuerst ' + seas[count][0] + '.') : '')
              : '') +
            (trip
              ? h('Tauchfahrt') +
                p(trip.crew.map((i) => esc(pname(c, i))).join(', ')) +
                progress(seas[trip.n][1] - trip.left, seas[trip.n][1]) +
                p('Noch ' + remaining(c, trip.left))
              : locked
                ? p(
                    sea > count
                      ? 'Erkunde zuerst ' + seas[count][0] + '.'
                      : 'Du brauchst die „' + vessels[Math.min(sea, 2)][0] + '“.',
                  )
                : h('Besatzung · bis zu 3') +
                  line(
                    crew
                      .map((id) =>
                        b(
                          esc(pname(c, id)) + ' ×',
                          () => {
                            crew = crew.filter((k) => k !== id)
                            redraw()
                          },
                          '',
                          crew.length === 1,
                        ),
                      )
                      .join(''),
                  ) +
                  (crew.length < 3
                    ? dropdown(
                        'Team ergänzen',
                        [
                          'Person auswählen',
                          ...pool.filter((i) => !crew.includes(i)).map((i) => esc(pname(c, i))),
                        ],
                        0,
                        'crew7',
                        (i) => {
                          if (i) crew.push(pool.filter((id) => !crew.includes(id))[i - 1])
                          redraw()
                        },
                      )
                    : '') +
                  line(
                    b(
                      'Abtauchen · ' + seas[sea][1] + ' m',
                      () => act(dive(c, sea, crew), 'Leinen los!'),
                      'go',
                      !crew.length,
                    ),
                  )) +
            line(
              walk() +
                b('Zum Markt', () => {
                  place = 1
                  open('Stadtviertel')
                }),
            ) +
            row('Korallenriff', s.reef + ' / 24') +
            progress(s.reef, 24) +
            p(
              'Jedes Crewmitglied bringt eine Koralle und drei Forschungspunkte mit. Je vier Korallen bekommst du außerdem einen Forschungspunkt pro 500 m.',
            ) +
            (s.visits[3]
              ? s.accord
                ? p('Lumas Perlentaucher liefern alle 500 m drei Gold.')
                : b(
                    'Riffabkommen mit Luma',
                    () => act(seaAccord(c), 'Riffabkommen geschlossen.'),
                    'go',
                    s.reef < 4,
                  )
              : ''),
        ),
      )
    )
  }
  function dragonPage(c) {
    const tabs = nav(c, 2),
      d = c.frontier.dragon,
      rank = dragonRank(c),
      next = dragonLevels[rank + 1],
      e = element(c)
    return (
      tabs +
      cols(
        canvas(360, 188, (g, t) => flight(g, c, t, true), null, true, 'Dein Drache') +
          line(
            '<input id="dragonName" maxlength="18" aria-label="Drachenname" value="' +
              esc(d.name) +
              '">' +
              b('Umbenennen', () => {
                const v = document.getElementById('dragonName').value.trim()
                if (v) {
                  d.name = v
                  change()
                }
              }),
          ) +
          line(
            b(rank < 3 ? 'Aufsatteln · Probeflug' : 'Aufsatteln', () => api.camera(10), 'go') +
              (api.demo()
                ? b('Nächste Drachenstufe', () => {
                    api.preview((next?.[0] ?? 0) / 1000)
                    redraw()
                  })
                : ''),
          ) +
          (rank < 3
            ? p(
                'Mit Taste 0 oder einem Klick kannst du jetzt probefliegen. Noch ' +
                  remaining(c, dragonLevels[3][0] - c.meters) +
                  ' bis zum Reitdrachen. Ab dann gibt es 5 Gold pro 250 Flugmeter.',
              )
            : p(
                'Taste 0 zum Aufsatteln. Je 250 Flugmeter bringen dir 5 Gold. Flugstrecke bisher · ' +
                  num(d.flight) +
                  ' m',
              )),
        card(
          '<span>' +
            elements[e][0].toUpperCase() +
            ' · ' +
            dragonLevels[rank][1].toUpperCase() +
            '</span>' +
            h(esc(d.name)) +
            (next
              ? progress(c.meters, next[0]) +
                p('Noch ' + remaining(c, next[0] - c.meters) + ' bis zur nächsten Stufe.')
              : p('Die legendäre Form ist erreicht.')) +
            '<div class="phaseSteps">' +
            dragonLevels
              .map(
                ([m, v], i) =>
                  '<span class="' +
                  (rank === i ? 'current' : rank > i ? 'past' : '') +
                  '">' +
                  v +
                  '<b>' +
                  m / 1000 +
                  ' km</b></span>',
              )
              .join('') +
            '</div>' +
            h('Training & Talent') +
            p(
              'Ab 2 km pro gespeicherter Runde im Schnitt dominiert Gezeiten. Bei kürzeren Runden ab 4 km/h ist es Glut, sonst Moos.',
            ) +
            row('Je 500 m', '+' + rank + ' ' + elements[e][1]) +
            p('Moos liefert Nahrung, Glut Gold und Gezeiten Forschung. Mit jeder Stufe steigt die Ausbeute.'),
        ),
      )
    )
  }
  function news(c) {
    const tabs = nav(c, 3),
      n = c.frontier.news,
      id = n.pending[0],
      t = tales[id]
    return (
      tabs +
      cols(
        '<article class="gazette"><div class="dateline"><span>SONDERAUSGABE</span><span>' +
          n.pending.length +
          ' offen</span></div><div class="mast">Eilpost</div>' +
          (t
            ? '<section><small>' +
              (id === 7 ? 'Extrem selten · 0,5 %' : id === 5 ? 'Selten · 3 %' : 'Stadtgespräch') +
              '</small>' +
              h(t[0]) +
              p(t[1]) +
              '</section>'
            : p(
                'Die Redaktion ist auf Spurensuche. Nächste Meldung in ' +
                  remaining(c, n.next - c.frontier.walk) +
                  '.',
              )) +
          '</article>' +
          (t
            ? '<div class="choices">' +
              t
                .slice(2)
                .map(([v, res], i) =>
                  b(
                    v +
                      '<small>+' +
                      (id === 7 ? 100 : id === 5 ? 40 : 12) +
                      ' ' +
                      res +
                      (n.choices[id * 2 + i] >= 3 ? ' · Ausbau vollständig' : ' und dauerhaft +1 je 500 m') +
                      '</small>',
                    () => {
                      if (decide(c, i)) change(v + ' eröffnet.')
                    },
                    'go',
                  ),
                )
                .join('') +
              '</div>' +
              p(
                'Maximal drei Ertragsstufen pro Einrichtung.' +
                  (id === 4
                    ? ' Die neue Insel erscheint im Atlas unter Sternriffe.'
                    : id === 6
                      ? ' Gurkenau gewinnt 15 Vertrauen.'
                      : id === 7
                        ? ' Dein Riff wächst um vier Korallen.'
                        : ''),
              )
            : '') +
          line(walk() + b('Stadtzeitung', () => open('Stadtzeitung'))) +
          (api.demo()
            ? line(
                dropdown(
                  'Demo-Ereignis',
                  tales.map((v) => v[0]),
                  story,
                  'story7',
                  (n) => {
                    story = n
                  },
                ) +
                  b('Auslösen', () => {
                    if (enqueue(c, story)) {
                      n.pending.unshift(n.pending.pop())
                      redraw()
                    } else redraw('Entscheide zuerst eine offene Meldung.')
                  }),
              )
            : ''),
        card(
          '<span>DEINE ENTSCHEIDUNGEN</span>' +
            h('Stadtgeschichte') +
            (n.log.length
              ? n.log
                  .map(
                    ([i, k, m]) =>
                      '<div class="memory"><small>' +
                      num(m) +
                      ' m · ' +
                      tales[i][0] +
                      '</small>' +
                      tales[i][2 + k][0] +
                      '</div>',
                  )
                  .join('')
              : p('Deine Entscheidungen bleiben hier sichtbar und verändern den Ertrag der Stadt.')),
        ),
      )
    )
  }
  function kingdoms(c) {
    const tabs = nav(c, 4),
      f = c.frontier,
      r = f.realms[nation],
      country = countries[nation],
      q = f.summit,
      w = f.monument
    const pick = (i) => {
      nation = i
      redraw()
    }
    const treaty = (label, kind, disabled) =>
      b(label, () => act(pact(c, nation, kind), 'Abkommen besiegelt.'), '', disabled)
    return (
      tabs +
      cols(
        canvas(
          360,
          210,
          (g, t) => kingdomMap(g, c, nation, t),
          (x, y) => {
            let best = Infinity,
              index = 0
            capitals.slice(0, 4).forEach(([a, b], i) => {
              const d = Math.hypot(a - x / 360, b - y / 210)
              if (d < best) {
                best = d
                index = i
              }
            })
            pick(index)
          },
          true,
          'Politische Weltkarte · Hauptstadt wählen',
        ) +
          line(
            countries.map(([title], i) => b(title, () => pick(i), nation === i ? 'chosen' : '')).join(''),
          ) +
          line(
            walk() +
              (api.demo()
                ? b('6 Stunden simulieren', () => {
                    advanceRealms(c, 3)
                    redraw()
                  })
                : '') +
              b('Zum Planeten', () => open('Planet')),
          ) +
          h('Wettlauf der Reiche') +
          p(
            f.realms.some((v) => v.wonder === 3000)
              ? 'Das erste Weltwunder steht. Gemeinsame Erweiterungen bleiben möglich.'
              : 'Vollende als Erstes ein gemeinsames Weltwunder und gewinne 100 Gold.',
          ) +
          h('Diplomatische Post') +
          p(
            'Alle 500 m und für je zwei Stunden Abwesenheit entwickeln sich die Reiche weiter. Auch ohne dich wachsen ihre Territorien und Weltwunder.',
          ) +
          f.history
            .slice(0, 5)
            .map((v) => '<div class="memory">' + esc(v) + '</div>')
            .join(''),
        card(
          '<span>' +
            country[2] +
            '</span>' +
            h(country[1] + ' · ' + country[0]) +
            row('Vertrauen', r.trust + ' / 100') +
            progress(r.trust, 100) +
            row('Einfluss', r.power) +
            p(
              [
                'Gurkenau fasst schneller Vertrauen.',
                'Frostholm liefert extra Forschung.',
                'Kupferfels baut schneller.',
                'Nachtweide vergrößert seinen Einfluss schneller.',
              ][nation],
            ) +
            (q
              ? p(
                  esc(kinName(c, q.who)) +
                    ' reist nach ' +
                    countries[q.i][0] +
                    '. Noch ' +
                    remaining(c, q.left),
                ) + progress(1240 - q.left, 1240)
              : dropdown(
                  'Botschafter',
                  c.universe.family.map((v, i) => esc(kinName(c, i)) + (v.rare ? ' · +40' : ' · +30')),
                  envoy,
                  'envoy7',
                  (i) => {
                    envoy = i
                  },
                ) +
                line(
                  b(
                    'Zum Gipfel · 1.240 m',
                    () => act(sendEnvoy(c, nation, envoy), 'Der Botschafter ist unterwegs.'),
                    'go',
                  ),
                )) +
            line(
              treaty(r.trade ? 'Handel aktiv' : 'Handel ab 40', 'trade', r.trade || r.trust < 40) +
                treaty(r.ally ? 'Verbündet' : 'Bündnis ab 65', 'ally', !r.trade || r.ally || r.trust < 65),
            ) +
            row(
              'Lieferungen',
              r.loads + ' erhalten',
              r.trade
                ? 'Je Lieferung +' +
                    ((r.ally ? 4 : 2) + (f.banner & (1 << nation) ? 2 : 0) + (nation === 1 ? 1 : 0)) +
                    ' ' +
                    country[3]
                : 'Handelsgut · ' + country[3],
            ) +
            h(country[5]) +
            (w
              ? p('Gemeinsamer Bau · ' + countries[w.i][5] + ' · noch ' + remaining(c, w.left)) +
                progress(3000 - w.left, 3000)
              : '') +
            row('Eigenbau des Reichs', r.wonder + ' / 3.000') +
            progress(r.wonder, 3000) +
            (f.banner & (1 << nation)
              ? p('Gemeinsam vollendet! +2 pro Lieferung.')
              : line(
                  treaty(
                    r.wonder === 3000 ? 'Gemeinsam erweitern' : 'Gemeinsam bauen',
                    'wonder',
                    !!w || !r.ally,
                  ),
                ) +
                p(
                  'Mit einem Bündnis könnt ihr über 3 km gemeinsam bauen. Kommt euch das Reich zuvor, könnt ihr später einen Anbau errichten.',
                )),
        ),
      )
    )
  }
  return { pages: [district, deep, dragonPage, news, kingdoms], select }
}
