import {
  phases,
  phase,
  projects,
  kinName,
  coats,
  breeds,
  talents,
  moods,
  eligible,
  nest,
  invite,
  catchUp,
  slot,
  lanes,
} from './universe.js'
import { trades, firms, pname } from './life.js'
import { atmosphere, weatherNames } from './city.js'
import { sample } from './game.js'
import { planetRenderer, pet, raceTrack, studio } from './universeArt.js'

export const universePages = ['Planet', 'Evolution', 'Nachtschicht', 'Multiversum', 'Stadt-TV']
const inline = (s) => '<div class="inline">' + s + '</div>'
const panel = (s) => '<section class="lifeSheet">' + s + '</section>'
const cols = (a, b) => '<div class="columns cosmos"><div>' + a + '</div><div>' + b + '</div></div>'
const h = (s) => '<h3>' + s + '</h3>',
  p = (s) => '<p>' + s + '</p>'
const fmt = (m) => Math.floor(m).toLocaleString('de-DE') + ' m'
const time = (ts) =>
  new Date(ts).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
const descriptions = [
  'Aus glühendem Gestein kühlt eine Kruste aus. Der kleine Mond begleitet dich schon.',
  'Wasser füllt die tiefsten Becken. An den Küsten bildet sich heller Sand.',
  'Die höchsten Gipfel durchbrechen den Ozean. Dein Inselatlas wächst mit jedem Kilometer.',
  'Grün breitet sich im Tiefland aus. Auf den Bergen liegt schon Schnee.',
  'Landbrücken verbinden erste Inselketten. Im Hinterland wachsen dichte Wälder.',
  'Die ersten Dörfer leuchten auf der Nachtseite. Neue Siedlungen im Atlas bringen weitere Lichter.',
  'Die Dörfer sind zu Städten zusammengewachsen. Selbst aus dem All siehst du die Lichter.',
  'Eine Raumstation umkreist deine Welt. Wo früher nur Felsen waren, glitzern ganze Städte.',
]
export function universeBook(ui, canvas) {
  const { api, button: b, after, change, redraw, open, progress, row, escapeText: esc, dropdown } = ui
  let owner, view, focus, channel, autoplay, episode
  function nav(c, page) {
    if (owner !== c.universe) {
      owner = c.universe
      view = { zoom: 1, tilt: 0, yaw: 0, spin: !c.preferences.calm }
      focus = c.universe.helper
      channel = episode = 0
      autoplay = !c.preferences.calm
    }
    return (
      '<div class="lifeNav">' +
      b('‹ Stadt', () => open('Stadt')) +
      b('Königreiche', () => open('Königreiche')) +
      universePages.map((n, i) => b(n, () => open(n), page === i ? 'chosen' : '')).join('') +
      '</div>'
    )
  }
  const walk = () =>
    api.demo()
      ? b('500 m gehen', () => {
          api.simulate('offline')
          redraw()
        })
      : ''
  function planet(c) {
    const tabs = nav(c, 0)
    const zoom = (f) => {
      view.zoom = Math.min(3, Math.max(0.7, view.zoom * f))
    }
    after(() => {
      const el = document.getElementById('globe'),
        render = planetRenderer(el.getContext('2d'), c, view)
      const spin = document.getElementById('spinPlanet')
      function toggle(v) {
        view.spin = v
        spin.textContent = v ? 'Rotation stoppen' : 'Rotieren'
      }
      toggle(view.spin)
      spin.onclick = () => toggle(!view.spin)
      el.onpointerdown = (e) => {
        el.setPointerCapture(e.pointerId)
        view.drag = [e.clientX, e.clientY]
        toggle(false)
      }
      el.onpointermove = (e) => {
        if (!view.drag) return
        view.yaw -= ((e.clientX - view.drag[0]) * 5) / el.clientWidth / view.zoom
        view.tilt = Math.max(
          -1.57,
          Math.min(1.57, view.tilt + ((e.clientY - view.drag[1]) * 3) / el.clientHeight / view.zoom),
        )
        view.drag = [e.clientX, e.clientY]
      }
      el.onlostpointercapture = el.onpointercancel = () => {
        view.drag = null
      }
      el.onwheel = (e) => {
        e.preventDefault()
        zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12)
      }
      el.onkeydown = (e) => {
        const v = { ArrowLeft: [0.2, 0], ArrowRight: [-0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[
          e.key
        ]
        if (v) {
          e.preventDefault()
          toggle(false)
          view.yaw += v[0]
          view.tilt = Math.max(-1.57, Math.min(1.57, view.tilt + v[1]))
        }
      }
      let prev = -1,
        m = -1
      function draw(t) {
        if (!el.isConnected || !document.getElementById('dialog').open) {
          view.drag = null
          return
        }
        render(t / 1000)
        if (m !== Math.floor(c.meters)) {
          m = Math.floor(c.meters)
          const i = phase(c),
            next = phases[i + 1]
          if (prev !== i) {
            prev = i
            document.getElementById('phaseName').textContent = phases[i][1]
            document.getElementById('planetStory').textContent = descriptions[i]
            document
              .querySelectorAll('.phaseSteps span')
              .forEach((el, k) => (el.className = k < i ? 'past' : k === i ? 'current' : ''))
          }
          document.getElementById('planetNext').textContent = next
            ? 'Noch ' + fmt(next[0] - m) + ' bis zur Stufe „' + next[1] + '“'
            : 'Alle acht Stufen erreicht.'
          document.getElementById('planetBar').value = next
            ? (m - phases[i][0]) / (next[0] - phases[i][0])
            : 1
        }
        requestAnimationFrame(draw)
      }
      draw(performance.now())
    })
    return (
      tabs +
      cols(
        '<canvas class="illustration" id="globe" width="380" height="246" tabindex="0" aria-label="Planet mit der Maus oder den Pfeiltasten drehen"></canvas>' +
          inline(
            b('−', () => zoom(0.8)) +
              b('+', () => zoom(1.25)) +
              '<button id="spinPlanet"></button>' +
              b('Zentrieren', () => Object.assign(view, { zoom: 1, tilt: 0, yaw: 0 })),
          ) +
          p('Zum Drehen ziehen oder Pfeiltasten nutzen. Zum Zoomen das Mausrad oder + und − verwenden.') +
          (api.demo()
            ? inline(
                b(
                  'Nächste Stufe',
                  () => {
                    api.preview((phases[phase(c) + 1]?.[0] ?? 0) / 1000)
                  },
                  'go',
                ) + walk(),
              )
            : ''),
        panel(
          '<span>WELT ' +
            String(c.hamsters.seed).padStart(6, '0') +
            '</span><h3 id="phaseName"></h3><p id="planetStory"></p><progress id="planetBar" max="1"></progress><p id="planetNext"></p>' +
            '<div class="phaseSteps">' +
            phases.map(([m, title]) => '<span>' + title + '<b>' + fmt(m) + '</b></span>').join('') +
            '</div>',
        ) + inline(b('Inselatlas', () => open('Atlas')) + b('Zeitreise', () => open('Zeitreise'))),
      )
    )
  }
  function family(c) {
    const tabs = nav(c, 1),
      u = c.universe,
      all = u.family,
      v = all[focus],
      start = Math.floor(focus / 9) * 9
    const name = (i) => esc(kinName(c, i))
    const select = (i) => {
      focus = i
      redraw()
    }
    const portrait = (id, motion = false) =>
      canvas(
        52,
        31,
        (g, t) => {
          const a = all[id]
          g.fillStyle = a.rare ? '#294767' : '#433966'
          g.fillRect(0, 0, 52, 31)
          pet(g, a, 26, 28, motion ? t : 0)
        },
        null,
        motion,
        kinName(c, id),
      )
    const member = (i) =>
      b(
        portrait(i) + name(i) + '<small>Gen. ' + all[i].gen + (i === u.helper ? ' · Aktiv' : '') + '</small>',
        () => select(i),
        i === focus ? 'chosen' : '',
      )
    const links = (ids, empty) =>
      ids.length ? inline(ids.map((i) => b(name(i), () => select(i))).join('')) : p(empty)
    const available = all.map((_, i) => i).filter((i) => eligible(c, focus, i))
    let partner = available[0]
    const children = all.flatMap((e, i) => (e.parents.includes(focus) ? [i] : []))
    const active = all[u.helper],
      wait = 500 - Math.floor(u.walk % 500)
    after(() => {
      const status = document.getElementById('nestRemaining'),
        count = all.length,
        slots = Math.floor(u.walk / 500)
      const refresh = () => {
        if (!status.isConnected || !document.getElementById('dialog').open) return
        if (count !== u.family.length || slots !== Math.floor(u.walk / 500)) {
          redraw()
          return
        }
        status.textContent = u.nest ? 'Noch ' + Math.ceil(u.nest.left) + ' m' : ''
        if (u.nest) document.getElementById('nestBar').value = 500 - u.nest.left
        document.getElementById('helperWait').textContent = 500 - Math.floor(u.walk % 500)
        setTimeout(refresh, 500)
      }
      refresh()
    })
    const drawNest = () => {
      if (u.nest)
        return (
          h('Im Nest') +
          p(u.nest.parents.map(name).join(' und ') + ' · <span id="nestRemaining"></span>') +
          '<progress id="nestBar" max="500"></progress>'
        )
      return (
        '<span id="nestRemaining"></span>' +
        h('Nachwuchs') +
        (available.length
          ? inline(
              dropdown('Mit wem?', available.map(name), 0, 'partner', (n) => {
                partner = available[n]
              }) +
                b(
                  'Nest bauen',
                  () => {
                    if (nest(c, focus, partner, api.demo()))
                      change('Das Nest ist bereit. Nach 500 m kommt Nachwuchs.')
                  },
                  'go',
                ),
            )
          : p('Lade einen neuen Gast ein, um eine weitere Familienlinie zu beginnen.'))
      )
    }
    return (
      tabs +
      cols(
        inline(
          b('‹', () => select(start - 1), '', !start) +
            '<span>' +
            all.length +
            ' Hamster · Seite ' +
            (1 + start / 9) +
            '</span>' +
            b('›', () => select(start + 9), '', start + 9 >= all.length) +
            walk(),
        ) +
          '<div class="faces">' +
          all
            .slice(start, start + 9)
            .map((_, i) => member(start + i))
            .join('') +
          '</div>' +
          inline(
            b(
              'Gast einladen',
              () => {
                if (invite(c)) {
                  focus = all.length - 1
                  change('Ein neuer Hamster ist eingezogen.')
                }
              },
              '',
              u.visitors >= Math.floor(u.walk / 500),
            ) +
              '<span>' +
              (Math.floor(u.walk / 500) - u.visitors) +
              (Math.floor(u.walk / 500) - u.visitors === 1 ? ' Einladung' : ' Einladungen') +
              ' · eine je 500 m</span>',
          ) +
          p(
            name(u.helper) +
              ' sammelt in <span id="helperWait">' +
              wait +
              '</span> m wieder ' +
              (active.rare ? 4 : 2) +
              ' ' +
              trades[active.talent] +
              '.',
          ) +
          p(
            'Der Nachwuchs erbt Fell, Talent und Charakter. Mit etwas Glück entsteht ein seltenes Polarlichtfell. Verwandte teilen sich kein Nest.' +
              (api.demo() ? ' In der Demo ist jeder Nachwuchs selten.' : ''),
          ),
        panel(
          '<div class="profile">' +
            portrait(focus, true) +
            '<div><span>Generation ' +
            v.gen +
            '</span>' +
            h(name(focus)) +
            '</div></div>' +
            row('Art', breeds[v.breed]) +
            row('Fell', coats[v.coat]) +
            row('Charakter', moods[v.mood]) +
            row('Talent', talents[v.talent]) +
            inline(
              b(
                focus === u.helper ? 'Aktive Hilfe' : 'Als Hilfe wählen',
                () => {
                  u.helper = focus
                  change()
                },
                '',
                focus === u.helper,
              ),
            ) +
            drawNest() +
            h('Stammbaum') +
            '<small>Eltern</small>' +
            links(v.parents, 'Gründergeneration') +
            '<small>Kinder</small>' +
            links(children, 'Noch keine Kinder.'),
        ),
      )
    )
  }
  function night(c) {
    const tabs = nav(c, 2),
      u = c.universe,
      q = u.project
    const actor = q?.friend ?? 0
    const turn = u.turn
    after(() => {
      const el = document.getElementById('nightLog')
      function refresh() {
        if (!el.isConnected || !document.getElementById('dialog').open) return
        if (u.turn !== turn) {
          redraw()
          return
        }
        setTimeout(refresh, 1000)
      }
      refresh()
    })
    return (
      tabs +
      cols(
        panel(
          '<span id="nightLog">WÄHREND DU WEG WARST</span>' +
            h(esc(c.name) + ' · Nachtbuch') +
            (u.log.length
              ? u.log
                  .slice(0, 12)
                  .map(
                    (e) =>
                      '<div class="memory"><small>' +
                      time(e.at) +
                      ' · ' +
                      projects[e.kind][0] +
                      '</small>' +
                      esc(e.text) +
                      '</div>',
                  )
                  .join('')
              : p(
                  'Noch alles ruhig. Nach deiner ersten längeren Pause findest du hier die Erlebnisse von ' +
                    esc(c.name) +
                    '.',
                )),
        ),
        panel(
          '<span>' +
            (q ? 'IN ARBEIT' : 'FEIERABEND') +
            '</span>' +
            h(q ? projects[q.kind][0] : 'Der nächste Plan') +
            (q
              ? p(esc(pname(c, actor)) + ' hilft mit · ' + q.step + ' von 3 Schritten') + progress(q.step, 3)
              : '') +
            p(
              'Beim Zurückkommen zählt jede volle zweistündige Abwesenheit als ein Schritt, bis zu zwölf auf einmal. Pro Projekt gibt es sechs Rohstoffe und einen dauerhaften Bonus, bis zu drei je Gebäude.',
            ) +
            dropdown(
              'Nächstes Projekt',
              ['Selbst entscheiden', ...projects.map((v) => v[0])],
              u.direction + 1,
              'idea',
              (i) => {
                u.direction = i - 1
                change('Für das nächste Projekt vorgemerkt.')
              },
            ) +
            (api.demo()
              ? inline(
                  b(
                    '6 Stunden vorspulen',
                    () => {
                      catchUp(c, u.last + 3 * slot)
                      change('Drei Schritte simuliert. Deine Strecke bleibt gleich.')
                    },
                    'go',
                  ),
                )
              : '') +
            h('Ertrag je 500 m') +
            u.builds
              .map((n, i) => row(projects[i][0] + ' × ' + n, '+' + Math.min(n, 3) + ' ' + trades[i]))
              .join('') +
            inline(b('Stadtzeitung', () => open('Stadtzeitung')) + b('Pfotenbuch', () => open('Pfotenbuch'))),
        ),
      )
    )
  }
  function race(c) {
    const tabs = nav(c, 3),
      field = api.raceField(),
      run = api.run()
    const active = () => lanes(field, run)
    return (
      tabs +
      cols(
        canvas(
          390,
          190,
          (g, t) =>
            raceTrack(
              g,
              { lanes: active(), speed: api.scene().speed, meters: run ? sample(run).meters : 0 },
              t,
              true,
            ),
          null,
          true,
          'Vergleich auf sechs Laufbahnen',
        ) +
          inline(
            b('Auf die Strecke · 9', () => api.camera(9), 'go') +
              b('Training', () => open('Training')) +
              (!api.running() ? b('Demo spielen', api.demoStart) : ''),
          ) +
          p(
            'Plus bedeutet Vorsprung für dich. Beim Häkchen bleibt der Abstand nach exakt gleicher Zeit stehen. Deine normale Gegnerwahl bleibt erhalten.',
          ),
        panel(
          '<span>' +
            (api.demo() ? 'BEISPIELRUNDEN' : 'DEINE RUNDEN') +
            '</span>' +
            h('Fünf Versionen von dir') +
            active()
              .map((v, i) =>
                row(
                  v.name,
                  v.pace ? v.pace.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' km/h' : 'fehlt',
                  [
                    'Letzte Runde von gestern',
                    'Höchstes Ø-Tempo',
                    'Gesamtstrecke durch Rundenzeit',
                    'Gleicher Tag im Vormonat',
                    'Läuft im eingestellten Tempo',
                  ][i],
                ),
              )
              .join('') +
            dropdown(
              'Wunschtempo',
              Array.from({ length: 11 }, (_, i) => (1 + i * 0.5).toLocaleString('de-DE') + ' km/h'),
              Math.round((c.target - 1) * 2),
              'future',
              (n) => {
                c.target = 1 + n * 0.5
                change('Zieltempo ab der nächsten Runde gespeichert.')
              },
            ) +
            p(
              'Das Wunschtempo gilt wie beim Zieltempo im Training ab der nächsten Runde. Fehlende Läufe bleiben leer.',
            ),
        ),
      )
    )
  }
  function tv(c) {
    const tabs = nav(c, 4),
      list = ['Nachrichten', 'Interview', 'Wetter', 'Sport', 'Werbung']
    const switchTo = (n) => {
      channel = n
      episode++
      redraw()
    }
    after(() => {
      const frame = document.getElementById('studio'),
        g = frame.getContext('2d'),
        cap = document.getElementById('caption'),
        bar = document.getElementById('tvProgress')
      let start = performance.now(),
        last = -1,
        previous = -1
      function draw(ms) {
        if (!frame.isConnected || !document.getElementById('dialog').open) return
        requestAnimationFrame(draw)
        if (ms - last < 50) return
        last = ms
        if (autoplay && ms - start >= 10000) {
          start = ms
          channel = (channel + 1) % 5
          episode++
        }
        if (previous !== channel) {
          previous = channel
          document
            .querySelectorAll('.stations button')
            .forEach((el, i) => el.classList.toggle('chosen', i === channel))
        }
        const l = c.life,
          guest = episode % Math.max(1, c.people),
          v = l.folk[guest],
          weather = atmosphere(c).weather,
          s = api.scene()
        const round = api.run(),
          score = round && channel === 3 ? lanes(api.raceField(), round).filter((v) => v.pace) : []
        const company = l.mind.business[episode % Math.max(1, l.mind.business.length)]?.kind
        const lead = l.paper[0].stories[Math.floor(episode / 5) % l.paper[0].stories.length]
        const message = [
          lead.join(' · '),
          v
            ? '„Was gibt’s Neues, ' +
              pname(c, guest) +
              '?“ · „' +
              (v.story.length > 1
                ? v.story.at(-1)[1]
                : 'Ich bin gerade eingezogen. Mein Lieblingsort ist ' +
                  [
                    'die Bäckerei',
                    'das Sägewerk',
                    'das Kraftwerk',
                    'der Garten',
                    'der Dorfplatz',
                    'das Labor',
                    'die Dorfdisco',
                    'der Raumhafen',
                  ][v.job] +
                  '.') +
              (v.partner >= 0 ? ' Grüße an ' + pname(c, v.partner) + '!' : '') +
              '“'
            : 'Ein Platz auf dem Sofa ist noch frei.',
          weatherNames[weather] +
            ' in Schrittstadt · ' +
            [
              '',
              'Die perfekte Sicht vom Aussichtsturm.',
              'Regenschirme am Marktplatz erhältlich.',
              'Die Nachtfähre bleibt heute im Hafen.',
              'Schlitten frei am Hügel!',
              'Die Turmspitze versteckt sich.',
              'Hüte gut festhalten!',
              'Folgt den Farben bis zum Rathaus.',
            ][weather],
          round
            ? fmt(sample(round).meters) +
              ' · ' +
              (s.speed || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 }) +
              ' km/h. ' +
              (s.paused
                ? 'Pause im Stadion.'
                : score.filter((v) => v.gap > 0.05).length +
                  ' von ' +
                  score.length +
                  ' Gegnern liegen zurück.')
            : 'Streckenrekord · ' +
              fmt(l.mind.best) +
              '. ' +
              l.mind.rounds +
              ' Runden im Archiv. Starte eine Runde für den Live-Kommentar.',
          company === undefined
            ? 'Das Hamsterhaus sucht Verstärkung. ' +
              kinName(c, c.universe.helper) +
              ' empfiehlt einen Besuch bei der Familie!'
            : firms[company] +
              ' präsentiert · ' +
              [
                'Karten, auf denen sogar verlorene Socken auftauchen!',
                'Zwei Backen, zwei Törtchen. Jetzt auch im Dutzend!',
                'Räder, die sich drehen. Sogar im Kreis!',
                'Kissenkurier. Wir liefern, während du schon schläfst.',
              ][company],
        ][channel]
        if (cap.textContent !== message) cap.textContent = message
        bar.value = autoplay ? (ms - start) / 10000 : 1
        studio(g, c, channel, guest, ms / 1000, weather, s)
      }
      draw(start)
    })
    return (
      tabs +
      cols(
        '<div class="tvSet"><canvas class="illustration" id="studio" width="410" height="176" aria-label="Schrittstadt TV mit Hamstermoderator"></canvas><div id="caption" aria-live="off"></div><progress id="tvProgress" max="1"></progress></div>',
        panel(
          '<span>SCHRITTSTADT TV · PROGRAMM</span><div class="stations">' +
            list.map((title, i) => b('0' + (i + 1) + '　' + title, () => switchTo(i))).join('') +
            '</div>' +
            inline(
              b(autoplay ? 'Sender halten' : 'Automatik', () => {
                autoplay = !autoplay
                redraw()
              }) + b('Weiter ›', () => switchTo((channel + 1) % 5)),
            ) +
            p(
              autoplay
                ? 'Alle zehn Sekunden beginnt die nächste Sendung.'
                : 'Dieser Sender bleibt eingeschaltet.',
            ) +
            inline(b('Zur Zeitung', () => open('Stadtzeitung'))),
        ),
      )
    )
  }
  return [planet, family, night, race, tv]
}
