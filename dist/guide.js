import { frontierBook, frontierPages } from './frontierBook.js'
import { universeBook, universePages } from './universeBook.js'
import { livingBook } from './livingBook.js'
import { syncFolk } from './life.js'
import { postbook } from './postbook.js'
import { arcade } from './arcade.js'
import {
  company,
  staff,
  offices,
  jobs,
  shades,
  chapters,
  expedition,
  startChapter,
  choose,
  eggNames,
  eggMeters,
  species,
  xp,
  games,
  colors,
  rooms,
  furniture,
  townAt,
  xy,
  center,
  size,
  festival,
  note,
} from './journey.js'
import { foods, hobbies, traits, mood, speech } from './speech.js'
import { mapDraw, sprite, egg, bossArt, roomArt, furnitureArt, pen } from './atlas.js'
import { worlds, available, pay, atmosphere, catalog } from './city.js'
import { stations, trackNames, vehicles, limits, cargo, starter, link, reroute, trainAt } from './rail.js'
import { sample, chooseGhost } from './game.js'
export const sections = [
  'Abenteuer',
  'Tiere',
  'Team',
  'Verkehr',
  'Zuhause',
  'Museum',
  'Minispiele',
  'Kamera',
  'Sternenpost',
  'Briefkasten',
  'Himmelsgarten',
  'Höhlen',
  'Stadtzeitung',
  'Pfotenbuch',
  'Zeitreise',
  'Atlas',
  ...universePages,
  ...frontierPages,
]
export const cameras = [
  'Dorfweg',
  'Vogelperspektive',
  '3D-Welt',
  'Mitfahren',
  'Hamsterkamera',
  'Kino',
  'Postflug',
  'Zeitenstraße',
  'Multiversum',
  'Drachenflug',
]
const num = (n) => Math.floor(n).toLocaleString('de-DE'),
  date = (n) => new Date(n).toLocaleDateString('de-DE')
const h = (s) => '<h3>' + s + '</h3>',
  p = (s) => '<p>' + s + '</p>',
  inline = (s) => '<div class="inline">' + s + '</div>',
  cards = (s) => '<div class="gallery">' + s + '</div>'
export function guide(ui) {
  const {
    api,
    button: b,
    dropdown: select,
    open,
    redraw,
    change,
    row,
    progress: bar,
    after,
    escapeText: esc,
    wallet,
  } = ui
  let mid = [31.5, 31.5],
    zoom = 24,
    brush = 0,
    from = 0,
    to = 1,
    vehicle = 0,
    room = 0,
    slot = 33,
    id = 0,
    color = 0,
    animal = 0,
    chapter = 0,
    frame = -1,
    playing = false,
    owner = null
  const state = () => api.city()
  function canvas(w, h, draw, click, animate = false, label = 'Vorschau') {
    const name = 'art' + ui.serial()
    after(() => {
      const el = document.getElementById(name),
        g = el.getContext('2d')
      const render = (t) => {
        if (!el.isConnected || !document.getElementById('dialog').open) return
        g.clearRect(0, 0, w, h)
        g.imageSmoothingEnabled = false
        draw(g, t / 1000)
        if (animate) requestAnimationFrame(render)
      }
      render(performance.now())
      if (click)
        el.onclick = (e) => {
          const box = el.getBoundingClientRect()
          click(((e.clientX - box.left) * w) / box.width, ((e.clientY - box.top) * h) / box.height)
        }
    })
    return `<canvas id="${name}" width="${w}" height="${h}" class="illustration ${click ? 'interactive' : ''}" aria-label="${esc(label)}"></canvas>`
  }
  function board(c, selected, pick, rail = false) {
    let lookup
    const pan = (x, y) => {
      const a = 32 - size(c) / 2
      mid = mid.map((v, i) => Math.min(63 - a, Math.max(a, v + (i ? y : x))))
      redraw()
    }
    return (
      canvas(
        480,
        336,
        (g, t) => {
          lookup = mapDraw(g, c, t, zoom, mid, selected, true)
        },
        (x, y) => {
          const key = lookup(x, y)
          if (available(c, key)) pick(key)
        },
        rail || !!c.transport.lines.length,
        'Stadtplan',
      ) +
      inline(
        [
          ['←', -5, 0],
          ['↑', 0, -5],
          ['↓', 0, 5],
          ['→', 5, 0],
        ]
          .map(([l, x, y]) => b(l, () => pan(x, y)))
          .join('') +
          b('−', () => {
            zoom = Math.max(6, zoom - 6)
            redraw()
          }) +
          b('+', () => {
            zoom = Math.min(48, zoom + 6)
            redraw()
          }) +
          b('Mitte', () => {
            mid = [31.5, 31.5]
            zoom = 24
            redraw()
          }),
      ) +
      p(
        size(c) +
          ' × ' +
          size(c) +
          ' Felder · ' +
          (selected >= 0 ? 'Feld ' + xy(selected).join(' / ') : 'Zum Bauen ins Raster klicken'),
      )
    )
  }
  const living = livingBook(ui, canvas)
  const frontier = frontierBook(ui, canvas)
  function init(c) {
    living.init(c)
    if (owner === c) return
    owner = c
    vehicle = brush = 0
    room = 0
    slot = 33
    frame = -1
    playing = false
    animal = Math.max(0, c.pets.buddy)
    chapter = Math.max(0, c.adventures.active)
    mid = [31.5, 31.5]
    zoom = 24
  }
  function adventure(c) {
    const a = c.adventures,
      i = chapter,
      ch = chapters[i],
      v = a.progress[i],
      max = ch[1] * 1000,
      locked = !api.demo() && c.meters < ch[0] * 1000,
      active = i === a.active
    const art = canvas(
      204,
      93,
      (g, t) => {
        const r = pen(g)
        r(
          0,
          0,
          204,
          93,
          ['#3c2540', '#173846', '#194270', '#5e5989', '#551f36', '#362759', '#112b46', '#191339'][i],
        )
        for (let j = 0; j < 68; j++) r((j * 139) % 204, (j * 23) % 74, 1, 1, '#ffe9b7')
        for (let j = 0; j < 204; j++) r(j, 61 + Math.sin(j * 0.06 + i) * 10, 1, 40, shades[i % 6] + '55')
        for (let j = 0; j < 12; j++) {
          const x = j * 19 + 3,
            y = 14 + Math.sin(j * 37 + i) * 6
          if (i === 0 || i === 4) {
            for (let n = 0; n < y; n++) r(x + n / 3, n, 16 - n * 0.7, 1, '#21162b')
            r(x + 5, y, 3, 7, i ? '#ff8b38' : '#93e7fd')
          } else if (i === 1) {
            r(x, 46 + y, 3, 23, '#422739')
            for (let n = 0; n < 15; n++) r(x - n * 0.55, 37 + y + n, n + 1, 1, '#458256')
          } else if (i === 2) {
            r(x, (y * 4 - t * 5 + j * 18) % 85, 3, 3, '#82e1fa')
            r(x, 68, 6, 9, '#fe8585')
          } else if (i === 3) {
            r(x, 25 + y, 12, 42, '#8473b3')
            r(x - 1, 24 + y, 14, 4, '#dfcbff')
            r(x + 3, 31 + y, 4, 6, '#ffe389')
          } else {
            const a = (j * Math.PI) / 6 + t * 0.2
            r(133 + 30 * Math.cos(a), 43 + 30 * Math.sin(a), 4, 4, shades[i % 6])
          }
        }
        r(0, 79, 204, 18, '#252447')
        r(0, 77, 204, 2, shades[i % 6])
        bossArt(g, 140, 76, i, t, Math.floor((v.meters / max) * 3), v.clears % 2)
        sprite(g, 35, 42, 76, t, 2)
      },
      null,
      true,
    )
    const choices = v.choices
      .map(
        (choice, j) =>
          h(['Weg wählen', 'Rätsel lösen'][j]) +
          inline(
            ch[7 + j]
              .split('|')
              .map((name, k) =>
                b(
                  name,
                  () => {
                    choose(c, i, j, k)
                    change()
                  },
                  choice === k ? 'chosen' : '',
                  choice >= 0 || !active || v.meters < (j * max) / 3,
                ),
              )
              .join(''),
          ),
      )
      .join('')
    return (
      '<div class="columns"><div>' +
      art +
      h(ch[2]) +
      p(ch[3] + ' · ' + ch[5] + ' · ' + ch[9]) +
      p(ch[6]) +
      '</div><div>' +
      select(
        'Kapitel',
        chapters.map((l) => l[2] + ' · ' + l[0] + ' km'),
        i,
        'chapter',
        (n) => {
          chapter = n
          redraw()
        },
      ) +
      row(
        ch[4],
        num(v.meters) + ' / ' + num(max) + ' m',
        v.meters >= max
          ? 'Geschafft · ' + v.clears + ' Siege'
          : 'Etappe ' + (1 + Math.min(2, Math.floor((v.meters / max) * 3))) + ' von 3',
      ) +
      bar(v.meters, max) +
      b(
        locked
          ? 'Ab ' + ch[0] + ' km'
          : active
            ? 'Expedition pausieren'
            : v.meters >= max
              ? 'Revanche'
              : v.meters
                ? 'Fortsetzen'
                : 'Expedition starten',
        () => {
          if (active) a.active = -1
          else startChapter(c, i)
          change()
        },
        'go',
        locked,
      ) +
      choices +
      p('Am Etappenende wählt dein Team automatisch. Links gibt es Gold, rechts Forschung.') +
      '</div></div>' +
      h('Schatzkarte · ' + a.parts + ' / 4') +
      bar(a.parts, 4) +
      row('Geöffnete Truhen', a.chests.join(' / '), 'Holz · Silber · Gold') +
      inline(b('Museum', () => open('Museum')) + b('Minispiele', () => open('Minispiele'))) +
      h('Letzte Funde') +
      a.log
        .slice(0, 10)
        .map(([, m, text]) => row(esc(text), num(m) + ' m'))
        .join('')
    )
  }
  function animals(c) {
    const v = c.pets,
      pet = v.list[animal],
      cost = v.slots * 30
    return (
      h('Brutstation · ' + v.eggs.length + ' Eier') +
      cards(
        v.eggs
          .slice(0, Math.max(v.slots, 3))
          .map(
            (e, i) =>
              '<div class="card egg">' +
              canvas(48, 24, (g, t) => egg(g, 24, 21, e.type, t), null, true) +
              eggNames[e.type] +
              bar(e.walk, eggMeters[e.type]) +
              p(
                i < v.slots
                  ? num(eggMeters[e.type] - e.walk) + ' m bis zum Schlüpfen'
                  : 'Wartet auf Brutplatz',
              ) +
              '</div>',
          )
          .join(''),
      ) +
      p(
        'Nächstes Ei in ' +
          num(v.next - c.adventures.walk) +
          ' m · ' +
          v.slots +
          ' / 3 Brutplätze · ' +
          v.dust +
          ' Sternenstaub',
      ) +
      (v.slots < 3
        ? b(
            'Brutplatz erforschen · ' + cost + ' Forschung',
            () => {
              if (pay(c, { Forschung: cost })) {
                v.slots++
                change()
              } else redraw('Forschung fehlt.')
            },
            'go',
          )
        : '') +
      h('Tieralbum · ' + Object.keys(v.list).length + ' / 36') +
      (pet
        ? row(
            species[animal] + (pet.rare ? ' ✧' : ''),
            inline(
              b(
                v.buddy === animal ? 'Begleitet dich' : 'Mitnehmen',
                () => {
                  if (v.buddy === animal) v.buddy = -1
                  else {
                    v.buddy = animal
                    pet.role = 0
                  }
                  change()
                },
                v.buddy === animal ? 'chosen' : '',
              ) +
                select('Aufgabe', ['Freizeit', ...jobs], pet.role, 'role', (n) => {
                  pet.role = n
                  if (n && v.buddy === animal) v.buddy = -1
                  change()
                }) +
                b(
                  'Entwickeln · 1 Staub',
                  () => {
                    v.dust--
                    pet.walk += 2000
                    change()
                  },
                  '',
                  !v.dust || xp(pet) === 3,
                ),
            ),
            'Stufe ' + xp(pet) + ' · ' + num(pet.walk) + ' m · Entwicklung bei 2 und 10 km',
          )
        : '') +
      '<div class="zoo">' +
      species
        .map((name, i) =>
          b(
            canvas(42, 32, (g, t) =>
              sprite(g, i, 21, 29, t, v.list[i] ? xp(v.list[i]) : 1, v.list[i]?.rare),
            ) + name,
            () => {
              animal = i
              redraw()
            },
            animal === i ? 'chosen' : '',
            !v.list[i],
          ),
        )
        .join('') +
      '</div>'
    )
  }
  function team(c) {
    const v = c.hamsters,
      n = company.filter(([km]) => km * 1000 <= c.meters || api.demo()).length
    return (
      h(esc(c.name) + ' · ' + traits[v.trait]) +
      p('„' + speech(c, Math.floor(Date.now() / 7000), mood(api.scene())) + '“') +
      row(
        'Lieblingsessen',
        foods[v.meal],
        hobbies[v.hobby] + ' · Freunde ' + (v.friends.map(esc).join(', ') || 'noch keine'),
      ) +
      inline(
        b('Füttern · 1 Nahrung', () => {
          if (pay(c, { Nahrung: 1 })) {
            v.feed++
            change('Lecker!')
          } else redraw('Nahrung fehlt.')
        }) +
          b(
            'Hamsterwohnung',
            () => {
              room = 4
              open('Zuhause')
            },
            '',
            !n,
          ) +
          b('Zur Werkstatt', () => api.camera(5)),
      ) +
      h(n ? company[n - 1][1] : 'Kleines Laufrad') +
      p(
        n < 9
          ? 'Nächster Ausbau bei ' + company[n][0] + ' km · ' + company[n][1]
          : 'Alle Firmenstufen erreicht',
      ) +
      v.team
        .map((e, i) =>
          row(
            esc(e.name) + ' · ' + offices[e.job],
            inline(
              select('Beruf', jobs, e.job, 'job' + i, (j) => {
                e.job = j
                change()
              }) +
                select(
                  'Kittel',
                  ['Rot', 'Minze', 'Lila', 'Gelb', 'Blau', 'Rosa'],
                  e.coat,
                  'coat' + i,
                  (j) => {
                    e.coat = j
                    change()
                  },
                ),
            ),
            '+2 ' + jobs[e.job] + ' je 100 m',
          ),
        )
        .join('') +
      (v.team.length < 8
        ? b(
            staff[v.team.length] + ' einstellen · 25 Gold',
            () => {
              const i = v.team.length
              if (pay(c, { Gold: 25 })) {
                v.team.push({ name: staff[i], job: i % 6, coat: i % 6 })
                change()
              } else redraw('Gold fehlt.')
            },
            'go',
            v.team.length >= n - 1,
          )
        : '') +
      h('Tagebuch') +
      (v.diary
        .slice(-15)
        .reverse()
        .map(([d, text]) => row(esc(text), date(d)))
        .join('') || p('Nach der ersten Runde schreibe ich dir etwas.'))
    )
  }

  function rail(c) {
    const t = c.transport,
      ss = stations(c, t.automatic ? t.mode : vehicle)
    if (ss[from] === undefined) from = 0
    if (ss[to] === undefined) to = 1
    const labels = ss.map((k) => trackNames[t.tracks[k]] + ' ' + xy(k).join('/'))
    const routes = t.lines
      .map((l, i) =>
        row(
          vehicles[l.type] + ' ' + (i + 1),
          inline(
            b('Mitfahren', () => {
              t.focus = i
              api.camera(4)
            }) +
              (t.automatic
                ? ''
                : b('Fahrzeug ändern', () => {
                    if (api.demo() || limits[vehicle] * 1000 <= c.meters) {
                      const replacement = link(c, l.from, l.to, vehicle)
                      if (!replacement) return redraw('Das Fahrzeug braucht eine passende Strecke.')
                      t.lines[i] = replacement
                      change()
                    }
                  }) +
                  b('Entfernen', () => {
                    t.lines.splice(i, 1)
                    change()
                  })),
          ),
          xy(l.from).join('/') +
            ' → ' +
            xy(l.to).join('/') +
            ' · ' +
            (l.type === 5 ? 'Direktflug' : l.path.length + ' Felder'),
        ),
      )
      .join('')
    return (
      wallet(c) +
      '<div class="columns"><div>' +
      board(
        c,
        -1,
        (k) => {
          if (c.plots[k]) return redraw('Dieses Feld ist bebaut.')
          if (!api.demo() && brush >= 7 && brush <= 9 && c.meters < limits[brush === 9 ? 5 : 4] * 1000)
            return redraw('Noch gesperrt.')
          if (brush === trackNames.length) delete t.tracks[k]
          else {
            if (k in t.tracks && t.tracks[k] === brush) return
            if (t.goods[3] > 0) t.goods[3]--
            else if (!pay(c, { Gold: 1 })) return redraw('Stahl oder Gold fehlt.')
            t.tracks[k] = brush
          }
          reroute(c)
          change()
        },
        true,
      ) +
      p(
        'Gleise verbinden sich automatisch. Ab 30 km verbindest du zwei Häfen mit Kanälen, Brücken lassen Schiffe durch. Ab 75 km fliegen Luftschiffe direkt zwischen zwei Flugmasten. Pro Feld zahlst du 1 Stahl oder 1 Gold.',
      ) +
      b('Startstrecke bauen · 10 Gold', () => {
        for (let i = 0; i < 10; i++) {
          const k = 35 * 64 + 27 + i
          if (c.plots[k] || k in t.tracks) return redraw('Reihe 35, Spalten 27–36 müssen frei sein.')
        }
        if (!pay(c, { Gold: 10 })) return redraw('Zu wenig Gold.')
        t.automatic = true
        starter(c)
        change()
      }) +
      '</div><div>' +
      h('Streckenbau') +
      inline(
        [...trackNames, 'Entfernen']
          .map((name, i) =>
            b(
              name +
                (api.demo() || i < 7 || i > 9 || c.meters >= limits[i === 9 ? 5 : 4] * 1000
                  ? ''
                  : ' · ' + limits[i === 9 ? 5 : 4] + ' km'),
              () => {
                brush = i
                redraw()
              },
              brush === i ? 'chosen' : '',
              !api.demo() && i >= 7 && i <= 9 && c.meters < limits[i === 9 ? 5 : 4] * 1000,
            ),
          )
          .join(''),
      ) +
      h('Linienplanung') +
      select('Planung', ['Automatisch', 'Manuell'], +!t.automatic, 'routing', (n) => {
        t.automatic = !n
        reroute(c)
        change()
      }) +
      select(
        'Fahrzeug',
        vehicles.map(
          (v, i) => v + (api.demo() || c.meters >= limits[i] * 1000 ? '' : ' · ' + limits[i] + ' km'),
        ),
        t.automatic ? t.mode : vehicle,
        'train',
        (i) => {
          if (!api.demo() && c.meters < limits[i] * 1000) return redraw('Noch gesperrt.')
          vehicle = i
          if (t.automatic) {
            t.mode = i
            reroute(c)
          }
          change()
        },
      ) +
      (!t.automatic && ss.length >= 2
        ? inline(
            select('Start', labels, from, 'from', (n) => {
              from = n
              redraw()
            }) +
              select('Ziel', labels, to, 'to', (n) => {
                to = n
                redraw()
              }) +
              b(
                'Linie anlegen',
                () => {
                  const line = link(c, ss[from], ss[to], vehicle)
                  if (!line) return redraw('Zwei verbundene Stationen wählen.')
                  if (!api.demo() && limits[vehicle] * 1000 > c.meters) return redraw('Fahrzeug gesperrt.')
                  t.lines.push(line)
                  change()
                },
                'go',
              ),
          )
        : '') +
      (routes || p('Verbinde zwei Stationen, zwei Häfen oder zwei Flugmasten.')) +
      '</div></div>' +
      h(t.loads + ' Lieferungen') +
      inline(cargo.map((l, i) => '<span>' + l + ' · ' + num(t.goods[i]) + '</span>').join('')) +
      p(
        'Alle 100 m verbraucht eine Linie 1 Energie. Ein Güterbahnhof bringt 6 Gold und in fremden Regionen Spezialfracht. Personenverkehr bringt 3 Gold. Sägewerk, Bauernhof, Steinbruch, Schmelzwerk, Bäckerei und Labor verarbeiten Rohstoffe automatisch.',
      ) +
      b(
        'Frachtdepot bauen · 5 Spezialfracht',
        () => {
          for (let i = center; i < 4096; i++)
            if (available(c, i) && !c.plots[i] && !(i in t.tracks)) {
              t.goods[5] -= 5
              c.plots[i] = { name: 'Frachtdepot', level: 1 }
              return change('Depot errichtet.')
            }
          redraw('Kein freier Bauplatz.')
        },
        '',
        t.goods[5] < 5,
      )
    )
  }
  function house(c) {
    const r = c.interiors.rooms[room],
      item = r[slot],
      store = c.interiors.store
    const put = (v) => {
      r[slot] = v
      change()
    }
    return (
      wallet(c) +
      inline(
        rooms
          .map((name, i) =>
            b(
              name,
              () => {
                room = i
                redraw()
              },
              i === room ? 'chosen' : '',
              i === 4 && c.meters < 1000 && !api.demo(),
            ),
          )
          .join(''),
      ) +
      '<div class="columns"><div>' +
      canvas(
        200,
        140,
        (g) => roomArt(g, c, room, slot),
        (x, y) => {
          slot = Math.floor(x / 20) + 10 * Math.floor(y / 20)
          redraw()
        },
      ) +
      p('Wähle ein freies Feld oder ein Möbelstück.') +
      b('Raum betreten', () => api.enter(room), 'go') +
      '</div><div>' +
      (item
        ? h(furniture[item.id]) +
          inline(
            b('Drehen', () => {
              item.rot = (item.rot + 1) % 4
              change()
            }) +
              b('Farbe wechseln', () => {
                item.color = (item.color + 1) % 6
                change()
              }) +
              b('Einlagern', () => {
                store.push(item)
                delete r[slot]
                change()
              }),
          )
        : h('Einrichten') +
          canvas(72, 28, (g) => furnitureArt(g, { id, color, rot: 0 }, 36, 14)) +
          select('Möbel', furniture, id, 'item', (n) => {
            id = n
            redraw()
          }) +
          select('Farbe', ['Koralle', 'Minze', 'Lavendel', 'Honig', 'Blau', 'Rosa'], color, 'color', (n) => {
            color = n
            redraw()
          }) +
          b(
            'Platzieren · 2 Bretter oder 5 Gold',
            () => {
              if (c.transport.goods[0] >= 2) c.transport.goods[0] -= 2
              else if (!pay(c, { Gold: 5 })) return redraw('Zu wenig Gold.')
              put({ id, color, rot: 0 })
            },
            'go',
          ) +
          h('Lager') +
          inline(store.map((v, i) => b(furniture[v.id], () => put(store.splice(i, 1)[0]))).join(''))) +
      '</div></div>'
    )
  }
  function museum(c) {
    const m = c.museum,
      n = c.timeline.length
    if (frame < 0 || frame >= n) frame = n - 1

    let model = townAt(c, frame),
      at = performance.now(),
      idx = frame
    return (
      '<div class="columns"><div>' +
      canvas(
        384,
        288,
        (g, t) => {
          if (playing && t * 1000 - at > 1250) {
            at = t * 1000
            idx = (idx + 1) % n
            model = townAt(c, idx)
            document.getElementById('era').textContent = caption(idx)
          }
          mapDraw(g, model, t, Math.max(4, Math.floor(288 / size(model))), [31.5, 31.5])
        },
        null,
        true,
      ) +
      '<p id="era">' +
      caption(frame) +
      '</p>' +
      inline(
        b('‹', () => {
          frame = Math.max(0, idx - 1)
          playing = false
          redraw()
        }) +
          b(
            playing ? 'Anhalten' : 'Zeitraffer',
            () => {
              frame = playing ? idx : 0
              playing = !playing
              redraw()
            },
            'go',
          ) +
          b('›', () => {
            frame = Math.min(n - 1, idx + 1)
            playing = false
            redraw()
          }),
      ) +
      '</div><div>' +
      h('Ruhmeshalle') +
      row('Längste Runde', num(m.longest) + ' m', esc(m.street)) +
      row('Marathonstatue', m.marathon ? 'Errichtet' : '42.195 m in einer Runde') +
      row('Rennsiege', api.rounds().filter((r) => r.result === 'win').length) +
      row('Tiere', Object.keys(c.pets.list).length + ' / 36') +
      p(
        [...m.festivals, ...c.awards, ...c.adventures.relics].map(esc).join(' · ') ||
          'Hier ist Platz für deine ersten Funde.',
      ) +
      '</div></div>' +
      h('Erinnerungsbilder') +
      cards(
        m.photos
          .slice(-12)
          .reverse()
          .map(
            ([d, i, meters, w, record]) =>
              '<div class="card">' +
              canvas(166, 84, (g) => ui.preview(g.canvas, i)) +
              date(d) +
              ' · ' +
              num(meters) +
              ' m' +
              (record ? ' ★' : '') +
              '</div>',
          )
          .join(''),
      )
    )
    function caption(k) {
      return k + 1 + ' / ' + n + ' · ' + date(c.timeline[k].date) + ' · ' + num(c.timeline[k].meters) + ' m'
    }
  }
  function mini(c) {
    const m = c.mini,
      game = games[m.active]
    return (
      p(
        'Dein Spiel läuft automatisch mit. Die zurückgelegte Strecke zählt zusätzlich für Eier und Expeditionen.',
      ) +
      (game
        ? h(game[0]) +
          canvas(208, 60, (g, t) => arcade(g, c, t), null, true) +
          bar(m.meters, game[1]) +
          row(
            num(m.meters) + ' / ' + game[1] + ' m',
            inline(
              game
                .slice(2)
                .map((l, i) =>
                  b(
                    l,
                    () => {
                      m.route = i
                      pace()
                      change()
                    },
                    m.route === i ? 'chosen' : '',
                  ),
                )
                .join(''),
            ),
          ) +
          inline(
            b('Spielen', () => document.getElementById('dialog').close(), 'go') +
              b('Beenden', () => {
                m.active = -1
                change()
              }),
          )
        : '') +
      '<div class="choices">' +
      games
        .map(([name, max], i) =>
          b(
            name + '<small>' + max + ' m · ' + m.wins[i] + ' Erfolge</small>',
            () => {
              m.active = i
              m.route = 0
              m.meters = m.elapsed = 0
              pace()
              change()
            },
            m.active === i ? 'chosen' : '',
            m.active === i,
          ),
        )
        .join('') +
      '</div>'
    )
    function pace() {
      const g = chooseGhost(api.rounds(), Date.now()).ghost
      m.pace = m.route && g && g.elapsed ? Math.max(0.5, (sample(g).meters * 3600) / g.elapsed) : 3
    }
  }
  function camera(c) {
    const v = c.preferences
    return (
      '<div class="choices">' +
      cameras
        .map((name, i) =>
          b(((i + 1) % 10) + ' · ' + name, () => api.camera(i + 1), v.camera === i + 1 ? 'chosen' : ''),
        )
        .join('') +
      '</div>' +
      p(
        'Tasten 1–9 wechseln die Ansicht. Mit 0 fliegst du auf deinem Drachen. Bis 25 km ist es ein Probeflug, danach sammelst du Flugmeter und Gold. B öffnet dein Stadtviertel. Mit Z liest du die Stadtzeitung und mit K öffnest du den Atlas. Mit P öffnest du die Sternenpost. In 3D mit WASD gehen, mit der Maus ziehen, einen Wegpunkt anklicken und mit E Gebäude betreten. Mit Q wechselst du den Raum. Die freie Erkundung erzeugt keine Trainingsmeter.',
      ) +
      '<div class="range">' +
      select('Grafik', ['Sparsam', 'Mittel', 'Hoch', 'Ultra'], v.quality, 'quality', (i) => {
        v.quality = i
        change()
      }) +
      select(
        'Sichtweite',
        [20, 32, 48, 64].map((x) => x + ' Felder'),
        [20, 32, 48, 64].indexOf(v.range),
        'range',
        (i) => {
          v.range = [20, 32, 48, 64][i]
          change()
        },
      ) +
      select('Automatisch gehen', ['Aus', 'An'], +v.auto, 'auto', (i) => {
        v.auto = !!i
        change()
      }) +
      select('Kino', ['Kamerafahrten', 'Ruhig'], +v.calm, 'calm', (i) => {
        v.calm = !!i
        change()
      }) +
      select('Uhrgeste für Kamera', ['Aus', 'An'], +v.gestures, 'gestures', (i) => {
        v.gestures = !!i
        change()
      }) +
      '</div>'
    )
  }
  function demo(c) {
    return (
      h('Schrittstadt 7.0') +
      inline(frontierPages.map((n) => b(n, () => open(n))).join('')) +
      inline(universePages.map((n) => b(n, () => open(n))).join('')) +
      inline(
        b('Zeitreise', () => open('Zeitreise'), 'go') +
          b('Atlas', () => open('Atlas')) +
          b('Bewohner', () => open('Bewohner')) +
          b('Pfotenbuch', () => open('Pfotenbuch')) +
          b('Stadtzeitung', () => open('Stadtzeitung')),
      ) +
      h('Vorschauwerkstatt') +
      p('Eigener temporärer Spielstand. Alle Regionen und Kapitel sind offen.') +
      inline(
        '<input id="km" aria-label="Kilometer" min="0" max="10000" type="number" step=".1" value="100">' +
          b('Kilometer setzen', () => {
            api.preview(document.getElementById('km').valueAsNumber)
            redraw()
          }) +
          b('Alle Tiere', () => {
            species.forEach((_, id) => (c.pets.list[id] = { id, role: 0, walk: 10000, rare: id % 3 === 0 }))
            c.pets.buddy = 0
            c.pets.eggs = eggNames.map((_, type) => ({ type, walk: 0, id: type }))
            c.pets.dust = 20
            open('Tiere')
          }) +
          b('Metropole', () => {
            c.plots = { [center]: { name: 'Zuhause', level: 1 } }
            c.transport.tracks = {}
            c.transport.automatic = true
            starter(c)
            for (let i = 0; i < 180; i++) {
              const k = 64 * (25 + Math.floor(i / 15)) + 25 + (i % 15)
              if (
                k !== center &&
                !(k in c.transport.tracks) &&
                (k % 64 === 32 || Math.floor(k / 64) % 3 === 0)
              )
                c.plots[k] = { name: 'Straße', level: 1 }
              else if (k !== center && !(k in c.transport.tracks))
                c.plots[k] = { name: catalog[(i * 13) % catalog.length].name, level: 1 + (i % 3) }
            }
            const t = c.transport
            for (let x = 26; x <= 38; x++) {
              delete c.plots[34 * 64 + x]
              t.tracks[34 * 64 + x] = x === 26 || x === 38 ? 8 : 7
            }
            t.tracks[28 * 64 + 24] = t.tracks[33 * 64 + 40] = 9
            t.mode = 0
            reroute(c)
            c.people = Math.max(120, c.people)
            syncFolk(c, true)
            api.camera(2)
          }) +
          b('Wetter & Zeit', () => open('Einstellungen')) +
          b('Kamera', () => open('Kamera')),
      ) +
      h('Bossvorschau') +
      inline(
        chapters
          .map((ch, i) =>
            b(ch[4], () => {
              chapter = i
              startChapter(c, i)
              c.adventures.progress[i].meters = ch[1] * 700
              api.camera(1)
            }),
          )
          .join(''),
      ) +
      h('Virtuelle Pixel Watch') +
      inline(
        '<label>Puls<input id="vbpm" aria-label="Puls" type="number" value="112" min="40" max="220"></label><label>Schritte/min<input id="vstep" aria-label="Schritte pro Minute" type="number" min="0" max="200" value="98"></label>' +
          b(
            'Live simulieren',
            () =>
              api.simulate(
                'live',
                +document.getElementById('vbpm').value,
                +document.getElementById('vstep').value,
              ),
            'go',
          ) +
          b('Funkloch', () => api.simulate('lost')) +
          b('Verbinden', () => api.simulate('resume')) +
          b('Offline-Runde laden', () => {
            api.simulate('offline')
            redraw('500 m aus der simulierten Uhr nachgetragen.')
          }) +
          b('Simulation aus', () => api.simulate('stop')),
      )
    )
  }
  return {
    board,
    init,
    living,
    frontier,
    pages: [
      adventure,
      animals,
      team,
      rail,
      house,
      museum,
      mini,
      camera,
      ...postbook(ui, canvas),
      ...living.pages,
      ...universeBook(ui, canvas),
      ...frontier.pages,
      demo,
    ],
  }
}
