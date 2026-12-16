import { flight, dragon } from './frontierArt.js'
import { dragonRank, element, seas } from './frontier.js'
import { raceTrack } from './universeArt.js'
import { boulevard, citizen } from './livingArt.js'
import { era, ages, place } from './life.js'
import { sky, balloon } from './sky.js'
import { islands } from './post.js'
import { arcade } from './arcade.js'
import { cameras } from './guide.js'
import { mapDraw, pen, workshop, egg, sprite, roomArt } from './atlas.js'
import { expedition, hatchLeft, games, rooms, festival, xy, point } from './journey.js'
import { trainAt, path } from './rail.js'
import { speech, mood } from './speech.js'
const get = (id) => document.getElementById(id)
export function makeViews(draw, notify, person, atlas, activity) {
  let residents = [],
    pending = null
  const canvas = get('view'),
    g = canvas.getContext('2d'),
    web = get('voxel'),
    tip = get('tip'),
    banner = get('trip'),
    art = get('tripIcon').getContext('2d')
  let active = 0,
    world,
    loading = false,
    bad = false,
    cinema = 1,
    next = 0,
    last = 0,
    room = -1,
    pos = [4, 5],
    steps = [],
    target = 0,
    prior = null
  let aerial = [31.5, 31.5],
    magnification = 1,
    scroll = null,
    factor = 24
  canvas.onpointerdown = (e) => {
    if (active === 2) {
      scroll = [e.clientX, e.clientY]
      canvas.setPointerCapture(e.pointerId)
    }
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    scroll = null
  }
  canvas.onpointermove = (e) => {
    if (!scroll) return
    const dx = scroll[0] - e.clientX,
      dy = scroll[1] - e.clientY
    const edge = 20 - 4 * prior.city.land
    aerial = aerial.map((n, i) =>
      Math.max(edge, Math.min(63 - edge, n + ((i ? dy : dx) * canvas.width) / canvas.clientWidth / factor)),
    )
    scroll = [e.clientX, e.clientY]
  }
  canvas.onwheel = (e) => {
    if (active === 2) {
      magnification = Math.max(0.24, Math.min(3, magnification * (e.deltaY > 0 ? 0.85 : 1.16)))
      e.preventDefault()
    }
  }
  const show = (id, v) => {
    get(id).hidden = !v
  }
  function enter(n) {
    pending = null
    get('placeAction').hidden = true
    room = n
    pos = [4, 5]
    steps = []
    target = 0
    if (active === 3) world?.enter(-1)
  }
  function waypoint(u, v) {
    if (u < 0 || u >= 10 || v < 0 || v >= 7) return
    steps = path(
      point(...pos),
      point(u, v),
      (k) =>
        k % 64 < 10 &&
        Math.floor(k / 64) < 7 &&
        !prior.city.interiors.rooms[room][(k % 64) + Math.floor(k / 64) * 10],
    ).slice(1)
  }
  canvas.onclick = (e) => {
    if (active === 8) {
      const b = canvas.getBoundingClientRect(),
        x = ((e.clientX - b.left) * canvas.width) / b.width,
        y = ((e.clientY - b.top) * canvas.height) / b.height
      const hit = residents.findLast(([u, v]) => Math.abs(u - x) < 10 && y >= v - 26 && y <= v + 4)
      if (hit) person(hit[2])
      return
    }
    if (room < 0) return
    const b = canvas.getBoundingClientRect(),
      s = Math.min(canvas.width / 210, canvas.height / 193)
    waypoint(
      Math.floor((((e.clientX - b.left) * canvas.width) / b.width - canvas.width / 2) / s / 20 + 5),
      Math.floor((((e.clientY - b.top) * canvas.height) / b.height - canvas.height * 0.58) / s / 20 + 3.5),
    )
  }
  function keys(e, down) {
    if (active === 3 && world) world.keyEvent(e, down)
    if (room >= 0 && down) {
      const delta = { a: [-1, 0], d: [1, 0], s: [0, 1], w: [0, -1] }[e.key.toLowerCase()]
      if (delta) waypoint(pos[0] + delta[0], pos[1] + delta[1])
      if (e.key.toLowerCase() === 'e') enter(-1)
    }
  }
  window.addEventListener('blur', () => world?.reset())
  window.addEventListener('keyup', (e) => keys(e, false))
  function render(t, s) {
    prior = s
    const c = s.city,
      v = c.preferences
    if (!v) return draw(t, s)
    const camera = s.trialFlight ? 10 : v.camera
    const isMovie = camera === 6
    if (!isMovie) next = 0
    if (isMovie && t >= next) {
      const choices = [1, 2, 5, 4, 3, 7].filter(
        (i) => i !== cinema && (i !== 4 || c.transport.lines.length) && (i !== 3 || !bad),
      )
      cinema = v.calm ? 1 : choices[Math.floor(Math.random() * choices.length)]
      next = t + 25 + Math.random() * 20
    }
    let mode = room >= 0 ? 11 : isMovie ? cinema : camera
    if (mode === 4 && !c.transport.lines.length) mode = 2
    if (mode === 3 && !world) {
      if (!loading && !bad) {
        loading = true
        import('./voxel.js')
          .then((m) => {
            world = m.createWorld(web, tip, activity)
          })
          .catch(() => {
            bad = true
            notify('3D braucht WebGL 2. Die Vogelperspektive bleibt verfügbar.')
          })
      }
      mode = 2
    }
    if (active !== mode) {
      if (active === 3) {
        world?.enter(-1)
        world?.reset()
      }
      active = mode
    }
    document.body.classList.toggle('cinema', isMovie)
    document.body.classList.toggle('onTrack', mode === 9)
    document.body.classList.toggle('inFlight', mode === 10)
    show('scene', mode === 1)
    show('voxel', mode === 3)
    show('view', mode !== 3 && mode !== 1)
    show('wheel', mode === 1)
    show('you', mode === 1)
    show('tip', [2, 3, 8, 11].includes(mode))
    show('placeAction', false)
    const n = c.frontier.news.pending.length
    const explore = get('explore7'),
      label = n ? 'Eilpost · ' + n : 'Entdecken'
    if (explore.textContent !== label) {
      explore.textContent = label
      explore.dataset.page = n ? 'Eilpost' : 'Stadtviertel'
    }
    explore.classList.toggle('urgent', n > 0)
    if (mode === 3 && pending) {
      world.visit(...pending)
      pending = null
    }
    if (mode === 1) draw(t, s)
    else if (mode === 3) world.draw(t, s)
    else {
      const width = canvas.clientWidth,
        height = canvas.clientHeight,
        unit = Math.max(1, Math.min(width / 480, height / 270))
      if (canvas.width !== Math.round(width / unit) || canvas.height !== Math.round(height / unit)) {
        canvas.width = Math.round(width / unit)
        canvas.height = Math.round(height / unit)
      }
      const w = canvas.width,
        h = canvas.height
      tip.onclick = null
      tip.textContent = cameras[mode - 1] || ''
      if (mode === 5) workshop(g, s, t)
      else if (mode === 7) sky(g, c, t)
      else if (mode === 8) {
        residents = boulevard(g, c, t)
        tip.textContent = place(c, c.life.port).name + ' · Atlas'
        tip.onclick = atlas
      } else if (mode === 9) raceTrack(g, s, t)
      else if (mode === 10) flight(g, c, t)
      else if (mode === 11) {
        const scale = Math.min(w / 210, h / 193)
        g.fillStyle = '#19233e'
        g.fillRect(0, 0, w, h)
        if (t > last + 0.28) {
          if (steps.length) pos = xy(steps.shift())
          else if (s.speed && v.auto) {
            const k = [
              [1, 1],
              [8, 1],
              [8, 5],
              [1, 5],
            ][target++ % 4]
            waypoint(...k)
          }
          last = t
        }
        g.save()
        g.translate(w / 2, h * 0.58)
        g.scale(scale, scale)
        g.translate(-100, -70)
        roomArt(g, c, room, -1, pos, t)
        g.restore()
        tip.textContent = rooms[room] + ' · E zurück'
        tip.onclick = () => enter(-1)
      } else {
        const line = c.transport.lines[c.transport.focus] || c.transport.lines[0]
        const follow = mode === 4
        factor = Math.max(5, Math.round(Math.max(w / 21, h / 14) * magnification))
        mapDraw(g, c, t, follow ? 42 : factor, follow ? trainAt(line, t + c.transport.focus * 5) : aerial)
        tip.textContent = 'Ziehen · Mausrad zum Zoomen'
        tip.onclick = () => {
          aerial = [31.5, 31.5]
          magnification = 1
        }
        if (v.camera === 4 && !follow) tip.textContent = 'Lege zuerst eine Linie unter Verkehr an'
      }
    }
    const a = expedition(c),
      e = c.pets.eggs[0],
      m = c.mini,
      game = games[m.active]
    show('arcade', !!game && !isMovie && mode === 1)
    if (game && !isMovie && mode === 1) arcade(get('arcade').getContext('2d'), c, t)
    let title = '',
      subtitle = '',
      fraction = 0,
      page = 'Tiere'
    art.clearRect(0, 0, 42, 36)
    if (mode === 10) {
      title = c.frontier.dragon.name
      page = 'Drache'
      if (s.trialFlight) subtitle = 'Probeflug · ohne Gold'
      else {
        fraction = (c.frontier.dragon.flight % 250) / 250
        subtitle = 'Noch ' + Math.ceil(250 - (c.frontier.dragon.flight % 250)) + ' m · 5 Gold'
      }
      dragon(art, 22, 22, t, Math.max(3, dragonRank(c)), element(c), 0.46)
    } else if (mode === 9) {
      title = 'Multiversum'
      page = 'Multiversum'
      const available = s.lanes.filter((v) => v.pace)
      subtitle = available.filter((v) => v.gap > 0.05).length + ' von ' + available.length + ' überholt'
      fraction = available.filter((v) => v.gap > 0.05).length / available.length
      citizen(art, 2, 21, 30, t)
    } else if (mode === 8) {
      const n = era(c)
      page = 'Zeitreise'
      title = ages[n][1]
      fraction = c.life.projects[n] / 1000
      subtitle = fraction === 1 ? ages[n][2] + ' ✓' : Math.floor(fraction * 1000) + ' / 1.000 m'
      citizen(art, n, 21, 30, t)
    } else if (mode === 7) {
      const isle = islands[c.post.route]
      title = isle.name
      subtitle = 'Post · noch ' + Math.ceil(isle.length - c.post.meters) + ' m'
      fraction = c.post.meters / isle.length
      page = 'Sternenpost'
      art.save()
      art.scale(0.55, 0.55)
      balloon(art, 38, 53, t, Math.max(0, c.pets.buddy))
      art.restore()
    } else if (c.frontier.sea.trip && Math.floor(t / 5) % 2 === 0) {
      const trip = c.frontier.sea.trip
      page = 'Tiefsee'
      title = seas[trip.n][0]
      fraction = 1 - trip.left / seas[trip.n][1]
      subtitle = 'Tauchfahrt · noch ' + Math.ceil(trip.left) + ' m'
      citizen(art, trip.crew[0], 21, 30, t)
    } else if (c.frontier.summit && Math.floor(t / 5) % 2 === 1) {
      const trip = c.frontier.summit
      page = 'Königreiche'
      title = 'Gipfeltreffen'
      fraction = 1 - trip.left / 1240
      subtitle = 'Noch ' + Math.ceil(trip.left) + ' m'
      citizen(art, trip.i, 21, 30, t)
    } else if (c.life.trip && Math.floor(t / 6) % 2 === 0) {
      const trip = c.life.trip
      page = 'Atlas'
      title = place(c, trip.id).name
      fraction = 1 - trip.left / trip.total
      subtitle = 'Expedition · ' + Math.ceil(trip.left) + ' m'
      citizen(art, trip.team[0], 21, 30, t)
    } else if (game && (!a || Math.floor(t / 6) % 2)) {
      title = game[0]
      page = 'Minispiele'
      fraction = m.meters / game[1]
      subtitle = game[2 + m.route] + ' · ' + Math.ceil(game[1] - m.meters) + ' m'
      drawMini(art, m, fraction, t)
    } else if (a) {
      page = 'Abenteuer'
      title = a.stage === 2 ? a.chapter[4] : a.chapter[2]
      fraction = a.p.meters / a.max
      subtitle = 'Etappe ' + (a.stage + 1) + ' / 3 · ' + a.left + ' m'
      sprite(art, 6 + a.i, 21, 31, t, 1, a.p.clears % 2, true)
    } else if (e) {
      title = 'Brutstation'
      subtitle = 'Noch ' + hatchLeft(c) + ' m'
      fraction = e.walk / (hatchLeft(c) + e.walk)
      art.save()
      art.scale(1.7, 1.7)
      egg(art, 12, 19, e.type, t)
      art.restore()
    } else {
      title = 'Tieralbum'
      subtitle = Object.keys(c.pets.list).length + ' von 36'
      fraction = Object.keys(c.pets.list).length / 36
      sprite(art, Math.max(0, c.pets.buddy), 21, 31, t, 2)
    }
    banner.dataset.dest = page
    for (const [id, value] of [
      ['tripLabel', title],
      ['tripSub', subtitle],
      ['camName', s.trialFlight ? 'Probeflug beenden' : isMovie ? 'Kino beenden' : cameras[camera - 1]],
    ])
      if (get(id).textContent !== value) get(id).textContent = value
    get('tripBar').style.width = fraction * 100 + '%'
    show('lab', s.demo)
    const bubble = get('quip')
    bubble.hidden = mode !== 1 || !!game || t % 22 > 5 || s.celebrate
    if (!bubble.hidden)
      bubble.textContent =
        (Math.floor(t / 22) % 4 === 0 && festival()) || speech(c, Math.floor(t / 22), mood(s))
  }
  return {
    render,
    enter,
    keys,
    visit: (i, who) => {
      pending = [i, who]
    },
  }
}
function drawMini(g, m, f, t) {
  const r = pen(g),
    v = Math.floor(28 * f),
    y = 27 - v * 0.72,
    c = '#ffcb53',
    w = '#fdf2d6'
  if (m.active === 0) {
    for (let j = 0; j < 4; j++) {
      r(4 + j * 9, 13 + Math.sin(j + t * 4) * 4, 6, 9, c)
      r(5 + j * 9, 14 + Math.sin(j + t * 4) * 4, 2, 6, w)
    }
  }
  if (m.active === 1) {
    r(0, 26, 42, 8, '#368cba')
    r(19, 3, 1, y, w)
    r(13, y, 14, 7, c)
    r(9, y - 1, 4, 9, c)
    r(23, y + 2, 2, 2, '#161637')
  }
  if (m.active === 2)
    for (let j = 0; j < 16; j++)
      r(5 + (j % 4) * 8, 3 + Math.floor(j / 4) * 8, 7, 7, j <= f * 16 ? c : '#565580')
  if (m.active === 3) {
    r(0, 26, 42, 1, w)
    r(1 + v, 17, 7, 9, c)
    r(1 + Math.min(28, ((m.elapsed * m.pace) / 3600 / 400) * 28), 5, 7, 9, '#73f4e3')
  }
  if (m.active === 4) {
    for (let j = 0; j < 30; j++) r(21 - j * 0.6, 3 + j, j * 1.2 + 1, 1, j < 9 ? w : '#7fa2ca')
    r(1 + v * 0.65, 29 - 24 * f, 5, 5, c)
  }
  if (m.active === 5) {
    r(14, y - 6, 14, 13, '#ec7664')
    r(18, y - 6, 6, 13, c)
    r(18, y + 8, 6, 3, w)
  }
  if (m.active === 6) {
    r(17, y - 5, 8, 12, w)
    r(19, y - 8, 4, 4, c)
    r(18, y + 6, 6, 4 + Math.sin(t * 7) * 2, '#ff815a')
  }
}
