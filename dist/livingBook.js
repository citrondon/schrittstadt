import {
  ages,
  ageAt,
  era,
  place,
  known,
  personality,
  biomes,
  trades,
  gifts,
  callings,
  firms,
  counsel,
  embark,
  route,
  young,
  pname,
  wristLoot,
} from './life.js'
import { islandMap, boulevard, citizen } from './livingArt.js'
import { atmosphere, duties, residents, gridStats } from './city.js'

export const lifePages = ['Stadtzeitung', 'Bewohner', 'Pfotenbuch', 'Zeitreise', 'Atlas']
const h = (s) => '<h3>' + s + '</h3>',
  p = (s) => '<p>' + s + '</p>',
  line = (s) => '<div class="inline">' + s + '</div>',
  cols = (a, b) => '<div class="columns"><div>' + a + '</div><div>' + b + '</div></div>'
export function livingBook(ui, canvas) {
  const { api, button: b, change, redraw, open, escapeText: esc, row, progress, dropdown } = ui
  let citizenId = 0,
    edition = 0,
    party = [0],
    focus = 0,
    sector = 0,
    watched = false,
    owner
  const nav = (c, current) =>
    '<div class="lifeNav">' +
    b('‹ Stadt', () => open('Stadt')) +
    b('Universum', () => open('Planet')) +
    lifePages.map((n, i) => b(n, () => open(n), i === current ? 'chosen' : '')).join('') +
    '</div>'
  function init(c) {
    if (owner === c.life) return
    owner = c.life
    edition = citizenId = 0
    party = c.people ? [0] : []
    locate(c, c.life.port)
  }
  function locate(c, id) {
    watched = id < 0
    focus = id
    sector = Math.floor((watched ? c.life.reefs.indexOf(id) : id) / 9)
  }
  const showPerson = (n) => {
    citizenId = n
    open('Bewohner')
  }
  function paper(c) {
    const l = c.life,
      d = l.paper[edition] || l.paper[0],
      n = d.stories.length,
      first = d.stories[0]
    return (
      nav(c, 0) +
      line(
        b(
          '‹ Älter',
          () => {
            edition++
            redraw()
          },
          '',
          edition + 1 >= l.paper.length,
        ) +
          b(
            'Neuer ›',
            () => {
              edition--
              redraw()
            },
            '',
            !edition,
          ) +
          (api.demo()
            ? b('500 m gehen', () => {
                api.simulate('offline')
                redraw()
              })
            : ''),
      ) +
      '<article class="gazette"><div class="dateline"><span>LOKALAUSGABE</span><span>' +
      d.day.split('-').reverse().join('.') +
      '</span></div><div class="mast">Schrittstädter Bote</div>' +
      '<section><small>' +
      esc(first[0]) +
      '</small><h3>' +
      esc(first[1]) +
      '</h3></section>' +
      (n > 1
        ? '<div class="stories">' +
          d.stories
            .slice(1)
            .map(([k, v]) => '<section><small>' + esc(k) + '</small>' + p(esc(v)) + '</section>')
            .join('') +
          '</div>'
        : p(
            'Die Redaktion wartet auf die ersten Nachrichten aus der Stadt. Deine nächste Runde kommt in die Sportspalte.',
          )) +
      '</article>' +
      p('Eine Ausgabe pro Spieltag. Die letzten 30 Ausgaben bleiben im Archiv.')
    )
  }
  function people(c) {
    const l = c.life,
      hour = atmosphere(c).hour,
      folk = l.folk
    if (!folk.length) return nav(c, 1) + p('Noch keine Einwohner.')
    const i = Math.min(citizenId, folk.length - 1),
      who = folk[i],
      start = Math.floor(i / 12) * 12
    const where = (v, k) =>
      c.frontier.sea.trip?.crew.includes(k)
        ? 'Auf Tauchfahrt'
        : l.trip?.team.includes(k)
          ? 'Auf Expedition · ' + place(c, l.trip.id).name
          : young(c, v)
            ? hour < 7 || hour > 19
              ? 'schläft'
              : 'spielt am Brunnen'
            : duties(v.job, hour)
    const relations = (title, ids) =>
      ids.length
        ? line(
            '<span>' + title + '</span>' + ids.map((k) => b(esc(pname(c, k)), () => showPerson(k))).join(''),
          )
        : ''
    const portrait = canvas(
      65,
      40,
      (g, t) => {
        g.fillStyle = '#353461'
        g.fillRect(0, 0, 65, 40)
        citizen(g, i, 32, 32, t, young(c, who))
      },
      null,
      true,
      who.name,
    )
    return (
      nav(c, 1) +
      line(
        '<span>' +
          c.people +
          ' Einwohner · ' +
          gridStats(c).homes +
          ' Plätze</span>' +
          b('‹', () => showPerson(start - 1), '', start === 0) +
          b('›', () => showPerson(start + 12), '', start + 12 >= folk.length) +
          b('Auf die Straße', () => api.camera(8)),
      ) +
      cols(
        '<div class="faces">' +
          folk
            .slice(start, start + 12)
            .map((v, k) =>
              b(
                canvas(56, 32, (g) => citizen(g, k + start, 28, 28, 0, young(c, v))) + esc(v.name),
                () => {
                  citizenId = start + k
                  redraw()
                },
                i === start + k ? 'chosen' : '',
              ),
            )
            .join('') +
          '</div>' +
          p(
            'Neue Familien brauchen Wohnraum. Baue unter Stadt eine Hütte oder ein Wohnhaus. Kinder wachsen über 5 km heran.',
          ) +
          b('Wohnraum bauen', () => open('Stadt')),
        '<div class="lifeSheet"><div class="profile">' +
          portrait +
          '<div>' +
          h(esc(who.name)) +
          '<span>' +
          (young(c, who) ? 'Kind' : residents[who.job][1]) +
          ' · Wohnung ' +
          (who.home + 1) +
          '</span></div></div>' +
          p(esc(where(who, i))) +
          b(
            'In 3D besuchen',
            () => api.visit(4, i),
            'go',
            l.trip?.team.includes(i) || c.frontier.sea.trip?.crew.includes(i),
          ) +
          (!young(c, who) && i < 8 ? p('Produziert +1 ' + residents[who.job][2]) : '') +
          relations('Verliebt in', who.partner >= 0 ? [who.partner] : []) +
          relations('Eltern', who.parents) +
          relations('Kinder', who.children) +
          relations('Freunde', who.friends) +
          h('Lebenslauf') +
          who.story
            .slice()
            .reverse()
            .map(([m, v]) => '<div class="memory"><small>' + m + ' m</small>' + esc(v) + '</div>')
            .join('') +
          '</div>',
      )
    )
  }
  function mind(c) {
    const l = c.life,
      v = l.mind,
      f = personality(c),
      locked = v.talk === Math.floor(l.walk / 250)
    return (
      nav(c, 2) +
      cols(
        '<div class="lifeSheet"><span>Berufung · ' +
          callings[f] +
          '</span>' +
          h(esc(c.name) + ' erzählt') +
          p('„' + esc(v.memories[0]?.[2] || 'Gehen wir los?') + '“') +
          row('Gemeinsame Runden', v.rounds) +
          row('Rekord', v.best + ' m') +
          h('Was machen wir als Nächstes?') +
          line(
            ['Karte zeichnen', 'Backen', 'Tüfteln', 'Ausruhen']
              .map((s, k) =>
                b(
                  s,
                  () => {
                    if (counsel(c, k)) change()
                  },
                  k === f ? 'chosen' : '',
                  locked,
                ),
              )
              .join(''),
          ) +
          p(
            locked
              ? 'Nächstes Gespräch in ' + Math.ceil(250 - (l.walk % 250)) + ' m.'
              : 'Dein Rat und eure Runden beeinflussen seine Berufung und welche Firma er zuerst gründet.',
          ) +
          b('Hamster besuchen', () => open('Hamster')) +
          '</div>',
        h('Eigene Firmen') +
          (v.business
            .map((b) => row(firms[b.kind], b.sales + ' Aufträge', 'Je 500 m +2 ' + trades[b.kind]))
            .join('') || p('Die erste Gründung kommt nach 500 neuen Metern oder am nächsten Spieltag.')) +
          h('Von der Uhr') +
          gifts.map((g, i) => row(g, v.gifts[i])).join('') +
          b(
            'Sternriffe · ' + (l.reefs.length - c.frontier.news.volcanoes.length),
            () => {
              locate(c, l.reefs[0] ?? 0)
              open('Atlas')
            },
            '',
            !l.reefs.length,
          ),
      ) +
      h('Erinnerungen') +
      v.memories
        .map(
          ([date, m, v]) =>
            '<div class="memory"><small>' + date + ' · ' + m + ' m</small>' + esc(v) + '</div>',
        )
        .join('')
    )
  }
  function time(c) {
    const l = c.life,
      a = era(c),
      chosen = ages[a]
    return (
      nav(c, 3) +
      cols(
        canvas(330, 164, (g, t) => boulevard(g, c, t), null, true, 'Straße der Epochen') +
          line(
            b('Straße besuchen · 8', () => api.camera(8), 'go') +
              b(
                'Automatisch',
                () => {
                  l.era = -1
                  change()
                },
                l.era < 0 ? 'chosen' : '',
              ),
          ) +
          p(
            'Wähle eine Epoche und sammle dort 1.000 m für ihr Wahrzeichen. Du behältst den Baufortschritt beim Wechsel. Auf der Straße kannst du Bewohner anklicken.',
          ),
        h(chosen[1] + ' · ' + chosen[2]) +
          progress(l.projects[a], 1000) +
          p(Math.floor(l.projects[a]) + ' / 1.000 m · ' + place(c, l.port).name) +
          '<div class="ageList">' +
          ages
            .map(([km, name], i) =>
              b(
                name + '<small>' + (l.projects[i] >= 1000 ? '✓ ' : '') + km + ' km</small>',
                () => {
                  l.era = i
                  change()
                },
                i === a ? 'chosen' : '',
                !api.demo() && i > ageAt(c),
              ),
            )
            .join('') +
          '</div>',
      )
    )
  }
  function atlas(c) {
    const l = c.life
    if (!known(c, focus)) locate(c, 0)
    const count = watched ? l.reefs.length : Math.floor(c.meters / 1000) + 1
    const ids = Array.from({ length: 9 }, (_, i) => (watched ? l.reefs[sector * 9 + i] : sector * 9 + i))
    const choose = (id) => {
      if (id === undefined) return
      if (!known(c, id)) return redraw('Noch ' + Math.ceil(id * 1000 - c.meters) + ' m bis zu dieser Insel.')
      focus = id
      redraw()
    }
    const island = place(c, focus),
      settled = l.outposts.find((p) => p.id === focus),
      trip = l.trip
    const left =
      line(
        b(
          'Inselwelt',
          () => {
            locate(c, 0)
            redraw()
          },
          !watched ? 'chosen' : '',
        ) +
          b(
            'Sternriffe · ' + l.reefs.length,
            () => {
              locate(c, l.reefs[0])
              redraw()
            },
            watched ? 'chosen' : '',
            !l.reefs.length,
          ),
      ) +
      canvas(
        324,
        228,
        (g, t) => islandMap(g, c, c.preferences.calm ? 0 : t, ids, focus),
        (x, y) => choose(ids[Math.floor(x / 108) + 3 * Math.floor(y / 76)]),
        true,
        'Entdeckerkarte · Insel zum Auswählen anklicken',
      ) +
      line(
        b(
          '‹',
          () => {
            sector--
            focus = watched ? l.reefs[sector * 9] : sector * 9
            redraw()
          },
          '',
          !sector,
        ) +
          '<span>Seegebiet ' +
          (sector + 1) +
          ' · ' +
          count +
          ' entdeckt</span>' +
          b(
            '›',
            () => {
              sector++
              focus = watched ? l.reefs[sector * 9] : sector * 9
              redraw()
            },
            '',
            (sector + 1) * 9 >= count,
          ) +
          b('Neueste Insel', () => {
            locate(c, watched ? l.reefs[0] : count - 1)
            redraw()
          }),
      ) +
      p(
        'Jeder volle Kilometer enthüllt eine Insel. Auf der Uhr findest du alle 500 Schritte einer Runde ein Sternriff. Auch Feuerinseln aus der Eilpost erscheinen bei den Sternriffen.',
      ) +
      (api.demo()
        ? line(
            b('500 m gehen', () => {
              api.simulate('offline')
              redraw()
            }) +
              b('Uhrenfund simulieren', () => {
                wristLoot(
                  c,
                  'aaaaaa' + String(l.reefs.length).padStart(26, '0'),
                  500 * (l.reefs.length + 1),
                  500 * l.reefs.length,
                )
                locate(c, l.reefs[0])
                redraw()
              }),
          )
        : '')
    const teamIds = l.folk
      .map((v, k) => k)
      .filter((k) => !young(c, l.folk[k]) && !c.frontier.sea.trip?.crew.includes(k))
    const right =
      '<div class="lifeSheet"><span>' +
      biomes[island.kind] +
      ' · ' +
      trades[island.kind] +
      '</span>' +
      h(island.name) +
      canvas(245, 110, (g, t) => boulevard(g, c, t, era(c), focus), null, true, 'Vorschau der Siedlung') +
      line(
        b(
          l.port === focus ? 'Hier zu Besuch' : 'Besuchen',
          () => {
            l.port = focus
            api.camera(8)
          },
          'go',
        ) + b('Zeitreise', () => open('Zeitreise')),
      ) +
      (settled
        ? p('Das Team fand ' + island.secret + '.') +
          p('Gegründet von ' + settled.team.map((i) => esc(pname(c, i))).join(', ')) +
          (settled.trading
            ? p(
                settled.loads +
                  (settled.loads === 1 ? ' Lieferung · +' : ' Lieferungen · +') +
                  (2 + settled.team.length) +
                  ' ' +
                  trades[island.kind] +
                  ' je 500 m · Noch ' +
                  Math.ceil((settled.loads + 1) * 500 - l.walk + settled.since) +
                  ' m',
              )
            : b(
                'Handelsroute · 5 Holz',
                () => {
                  if (route(c, focus)) change('Handel eröffnet.')
                },
                '',
                c.stock.Holz < 5,
              ))
        : trip
          ? h('Expedition nach ' + place(c, trip.id).name) +
            progress(trip.total - trip.left, trip.total) +
            p('Noch ' + Math.ceil(trip.left) + ' m · ' + trip.team.map((i) => esc(pname(c, i))).join(', '))
          : h('Expedition · ' + island.distance + ' m') +
            p('Wähle bis zu drei Erwachsene. Jedes Mitglied erhöht den Ertrag pro Lieferung.') +
            line(
              party
                .map((i) =>
                  b(esc(pname(c, i)) + ' ×', () => {
                    party = party.filter((n) => n !== i)
                    redraw()
                  }),
                )
                .join(''),
            ) +
            (party.length < 3
              ? dropdown(
                  'Team ergänzen',
                  ['Person auswählen', ...teamIds.map((i) => esc(pname(c, i)))],
                  0,
                  'party',
                  (n) => {
                    if (n && !party.includes(teamIds[n - 1])) party.push(teamIds[n - 1])
                    redraw()
                  },
                )
              : '') +
            b(
              'Expedition starten',
              () => {
                if (embark(c, focus, party)) change('Das Team ist unterwegs!')
              },
              'go',
              !party.length,
            )) +
      '</div>'
    return (
      nav(c, 4) +
      cols(left, right) +
      h('Siedlungen · ' + l.outposts.length) +
      line(
        l.outposts
          .map((q) =>
            b(place(c, q.id).name + (q.trading ? ' ↔' : ''), () => {
              locate(c, q.id)
              redraw()
            }),
          )
          .join(''),
      )
    )
  }
  return {
    init,
    select: (i) => {
      citizenId = i
    },
    people,
    pages: [paper, mind, time, atlas],
  }
}
