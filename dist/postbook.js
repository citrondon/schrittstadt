import { islands, caveNames, plant, navigate, enterCave, steps, moveCave, trail } from './post.js'
import { sky, cavern, postcard, bloom } from './sky.js'
import { pen } from './atlas.js'
export function postbook(ui, canvas) {
  const { button: b, api, change, redraw, dropdown: select, progress, open } = ui
  let reading = -1,
    owner
  const head = (c, active) =>
    '<div class="inline postnav">' +
    ['Stadt', 'Sternenpost', 'Briefkasten', 'Himmelsgarten', 'Höhlen']
      .map((name, i) => b(i === 0 ? '‹ Stadt' : name, () => open(name), i === active ? 'chosen' : ''))
      .join('') +
    '<span>✦ ' +
    c.post.stamps +
    ' Marken</span></div>'
  function mail(c) {
    const p = c.post,
      i = p.route,
      isle = islands[i]
    return (
      head(c, 1) +
      '<div class="columns"><div>' +
      canvas(340, 162, (g, t) => sky(g, c, t), null, true, 'Flug nach ' + isle.name) +
      '<div class="inline">' +
      b('Mitfliegen · 7', () => api.camera(7), 'go') +
      b('Post lesen', () => open('Briefkasten')) +
      (api.demo()
        ? b('500 m simulieren', () => {
            api.simulate('offline')
            redraw()
          })
        : '') +
      '</div></div>' +
      '<div class="postInfo"><small>UNTERWEGS ZU ' +
      isle.friend.toUpperCase() +
      '</small><h3>' +
      isle.name +
      '</h3>' +
      '<p>' +
      isle.letters[p.visits[i] % 3][0] +
      '</p>' +
      progress(p.meters, isle.length) +
      '<div class="inline"><span>Noch ' +
      Math.ceil(isle.length - p.meters) +
      ' m · +' +
      (i + 1) +
      (i ? ' Marken' : ' Marke') +
      '</span></div>' +
      select(
        'Nächster Flug',
        ['Inseln abwechseln', ...islands.map((v) => v.name + ' · ' + v.length + ' m')],
        p.next + 1,
        'nextIsland',
        (n) => {
          p.next = n - 1
          change('Die aktuelle Lieferung kommt zuerst an.')
        },
      ) +
      '</div></div>' +
      '<p>Jeder neue Meter bewegt dein Luftschiff. Es fliegt auch in den anderen Ansichten und bei nachgetragenen Uhrenrunden weiter. Auf jeder Insel warten drei Briefe.</p>' +
      '<div class="choices">' +
      islands
        .map((v, k) =>
          b(
            v.name +
              '<small>' +
              v.friend +
              ' · ' +
              Math.min(3, p.visits[k]) +
              '/3 Briefe · ' +
              p.visits[k] +
              ' Flüge</small>',
            () => {
              p.next = k
              change('Ab der nächsten Lieferung geht es immer nach ' + v.name + '.')
            },
            k === p.next ? 'chosen' : '',
          ),
        )
        .join('') +
      '</div>'
    )
  }
  function letters(c) {
    const p = c.post,
      ids = islands.flatMap((v, i) => v.letters.map((_, j) => i * 3 + j).filter((n) => n % 3 < p.visits[i]))
    if (owner !== p) {
      owner = p
      reading = -1
    }
    if (!ids.length)
      return (
        head(c, 2) +
        '<h3>Dein erster Brief ist unterwegs</h3><p>In ' +
        Math.ceil(islands[p.route].length - p.meters) +
        ' m antwortet ' +
        islands[p.route].friend +
        '.</p>' +
        b('Zum Luftschiff', () => api.camera(7), 'go')
      )
    const n = ids.includes(reading) ? reading : ids.includes(p.last) ? p.last : ids.at(-1),
      i = Math.floor(n / 3),
      j = n % 3,
      isle = islands[i],
      letter = isle.letters[j]
    return (
      head(c, 2) +
      '<div class="columns"><div class="paper">' +
      canvas(330, 145, (g) => sky(g, c, 1.3, i, 0.62), null, false, 'Postkarte aus ' + isle.name) +
      '<small>' +
      isle.name +
      ' · Brief ' +
      (j + 1) +
      ' von 3</small><h3>' +
      letter[0] +
      '</h3><p>' +
      letter[1] +
      '</p><strong>Viele Grüße von ' +
      isle.friend +
      '</strong></div>' +
      '<div><h3>' +
      ids.length +
      ' von 9 Briefen</h3><div class="postlist">' +
      ids
        .map((k) =>
          b(
            islands[Math.floor(k / 3)].friend + ' · ' + islands[Math.floor(k / 3)].letters[k % 3][0],
            () => {
              reading = k
              redraw()
            },
            k === n ? 'chosen' : '',
          ),
        )
        .join('') +
      '</div>' +
      b('Postkarte als PNG speichern', () => postcard(c, i, j), 'go') +
      '</div></div>'
    )
  }
  function garden(c) {
    const p = c.post
    return (
      head(c, 3) +
      '<h3>Dein Garten über den Wolken</h3><p>Die erste Lieferung pro Insel bringt dir eine Pflanze. Mit Marken wächst sie vom Keimling bis zur leuchtenden Blüte. Schau bei der nächsten Abfahrt nach links!</p>' +
      '<div class="choices">' +
      islands
        .map((v, i) => {
          const level = p.beds[i],
            price = level + 1
          return (
            '<div class="card">' +
            canvas(
              90,
              46,
              (g, t) => {
                const r = pen(g)
                r(0, 0, 90, 46, ['#653962', '#22495a', '#393f77'][i])
                r(0, 39, 90, 7, '#97565d')
                bloom(r, 45, 39, i, level, t)
              },
              null,
              true,
              v.plant,
            ) +
            '<b>' +
            v.plant +
            ' · ' +
            level +
            '/3</b><small>' +
            v.name +
            '</small>' +
            (!p.visits[i]
              ? b(
                  'Route vormerken',
                  () => {
                    p.next = i
                    change(v.name + ' ist dein nächstes Ziel.')
                  },
                  p.next === i ? 'chosen' : '',
                )
              : level === 3
                ? '<strong>Voll erblüht</strong>'
                : b(
                    (level ? 'Pflegen' : 'Pflanzen') + ' · ' + price + (price === 1 ? ' Marke' : ' Marken'),
                    () => {
                      if (plant(p, i)) change(v.plant + ' wächst!')
                    },
                    'go',
                    price > p.stamps,
                  )) +
            '</div>'
          )
        })
        .join('') +
      '</div>' +
      b('Zum Garten fliegen', () => api.camera(7))
    )
  }
  function cave(c) {
    const q = c.post.cave,
      name = caveNames[q.clears % 3]
    function done() {
      change(q.active ? '' : 'Schatz geborgen! +2 Marken und 15 Forschung.')
    }
    function walk(n) {
      if (!q.energy) return redraw('Gehe 10 m für einen Lichtpunkt.')
      if (!trail(q, n).length) return redraw('Wähle ein freies Feld im Gang.')
      navigate(c, n)
      done()
    }
    const intro =
      head(c, 4) +
      '<div class="inline"><h3>' +
      name +
      '</h3><span>' +
      q.energy +
      '/120 Licht · ' +
      q.tickets +
      ' Karten · ' +
      q.clears +
      ' Schätze</span></div>'
    const rules =
      '<p>Sammle drei Kristalle und erreiche die Truhe. Pro 10 m bekommst du einen Lichtpunkt für ein Feld. Vier Schatzkartenteile ergeben eine weitere Höhlenkarte.</p>'
    if (!q.active)
      return (
        intro +
        '<div class="columns"><div>' +
        canvas(260, 180, (g, t) => cavern(g, c, t), null, true, name) +
        '</div><div>' +
        rules +
        b(
          q.tickets ? 'Höhle betreten · 1 Karte' : 'Neue Karte benötigt',
          () => {
            if (enterCave(c.post)) {
              q.auto = false
              change()
            }
          },
          'go',
          !q.tickets,
        ) +
        '</div></div>'
      )
    const count = q.mask.toString(2).split('1').length - 1
    return (
      intro +
      '<div class="columns"><div>' +
      canvas(
        260,
        180,
        (g, t) => cavern(g, c, c.preferences.calm ? 0 : t),
        (x, y) => walk(Math.floor(x / 20) + 13 * Math.floor(y / 20)),
        true,
        'Wähle ein Ziel in der Höhle',
      ) +
      '</div><div>' +
      '<h3>' +
      count +
      '/3 Kristalle</h3><p>' +
      (count === 3 ? 'Jetzt zur goldenen Truhe!' : 'Klicke auf einen Kristall oder wähle ein Feld.') +
      '</p>' +
      '<div class="inline">' +
      steps
        .map((d, i) =>
          b(
            ['↑', '→', '↓', '←'][i],
            () => {
              if (moveCave(c, q.pos + d)) done()
            },
            '',
            !q.energy || trail(q, q.pos + d).length !== 1,
          ),
        )
        .join('') +
      '</div>' +
      '<div class="inline">' +
      b(
        q.auto ? 'Automatik aus' : 'Automatisch erkunden',
        () => {
          q.auto = !q.auto
          if (q.auto) navigate(c)
          done()
        },
        q.auto ? 'chosen' : '',
      ) +
      b('Zum nächsten Ziel', () => walk(trail(q).at(-1)), '', !q.energy) +
      '</div>' +
      rules +
      (q.auto ? '<p>Dein Begleiter sucht selbst weiter, sobald du Licht sammelst.</p>' : '') +
      '</div></div>'
    )
  }
  return [mail, letters, garden, cave]
}
