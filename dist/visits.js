import { animatePreview, drawTeam } from './studio.js'
import { fresh, atmosphere, worlds } from './city.js'
import { upgradeWorld, size } from './journey.js'
import { mapDraw, sprite } from './atlas.js'
import { citizen } from './livingArt.js'
import { dragon } from './frontierArt.js'
import { dragonLevels } from './frontier.js'
import { esc } from './profiles.js'
import { validateCard } from './exchange.js'
import { goods } from './trade.js'

export function visitorWorld(card) {
  validateCard(card)
  const c = upgradeWorld(fresh())
  // No references to the home save or a friend's active game.
  c.townLabel = card.town
  if (card.style) {
    c.style = { ...card.style }
    c.design = { ...card.design }
  }
  c.land = card.land
  c.region = card.region
  c.people = card.people
  c.lastGoal = card.level
  c.plots = Object.fromEntries(card.plots.map(([key, name, level]) => [key, { name, level }]))
  c.transport.tracks = Object.fromEntries(card.tracks)
  c.pets.buddy = card.buddy
  c.preferences.auto = false
  return c
}

export function routeDetails(c) {
  if (!c.tradeRoute) return '<p>Beim ersten Besuch eröffnet ihr eine Handelsroute.</p>'
  const { meters, deliveries } = c.tradeRoute
  const [item, n] = goods[deliveries % 4]
  return (
    '<div class="route8"><b>Handelsroute · ' +
    deliveries +
    ' Lieferungen</b><span>Noch ' +
    Math.ceil(500 - meters) +
    ' m bis zu ' +
    n +
    ' ' +
    item +
    '</span><progress max="500" value="' +
    meters +
    '"></progress><small>5 Holz · 5 Stein · 5 Nahrung · 15 Gold</small></div>'
  )
}
export function visit(ui, card, back) {
  const c = visitorWorld(card),
    source = ui.city()
  if (!back && !source.tradeRoute) {
    source.tradeRoute = { meters: 0, deliveries: 0 }
    if (!source.awards.includes('Städtefreund')) source.awards.push('Städtefreund')
    ui.save()
  }
  const el = (id) => document.getElementById(id)
  ui.show(
    card.town,
    '<div class="welcome86"><canvas id="hosts86" aria-label="Gastgeber und Hamster" width="208" height="112"></canvas><p>Zu Gast bei ' +
      esc(card.player) +
      ' · ' +
      worlds[card.region][1] +
      ' · ' +
      card.people +
      ' Bewohner · ' +
      dragonLevels[card.dragon[0]][1] +
      '</p></div>' +
      '<div class="visitBar"><button id="map8">Stadtplan</button><button id="walk8">3D erkunden</button><button id="minus8" aria-label="Verkleinern">−</button><button id="plus8" aria-label="Vergrößern">+</button></div>' +
      '<canvas class="view8" width="640" height="336" id="plan8" aria-label="Partnerstadt von oben"></canvas><canvas class="view8" hidden id="world8" aria-label="Partnerstadt in 3D"></canvas><div id="status8" role="status"></div>' +
      (back ? '' : routeDetails(source)),
    [
      ['Zurück nach Hause', ui.close, 'primary'],
      [back ? 'Zu Online-Freunden' : 'Zum Bahnhof', back || ui.station],
    ],
  )
  ui.parent(back || ui.station)
  const dialog = el('dialog'),
    map = el('plan8'),
    web = el('world8'),
    status = el('status8')
  dialog.classList.add('friends', 'visiting')
  animatePreview(el('hosts86'), (g, t) => drawTeam(g, c, t, 2))
  const g = map.getContext('2d')
  const mid = [31.5, 31.5]
  let scale = 24,
    selected = -1,
    lookup,
    drag,
    world,
    active = false,
    last = -1,
    disposed = false
  const scene = { city: c, climate: atmosphere(c), speed: 0, demo: false }
  const controller = new AbortController()
  const signal = controller.signal
  const alive = () => dialog.open && map.isConnected
  function stop() {
    if (disposed) return
    disposed = true
    controller.abort()
    world?.dispose()
  }
  function mode(is3d) {
    active = is3d
    web.hidden = !active
    map.hidden = active
    el('plus8').hidden = el('minus8').hidden = active && !world.overhead()
    el('walk8').setAttribute('aria-pressed', String(active))
    el('map8').setAttribute('aria-pressed', String(!active))
    status.textContent = active
      ? 'WASD · Ziehen · Weg anklicken · V Kamera wechseln'
      : 'Karte ziehen · Gebäude antippen · Mit dem Mausrad zoomen'
    world?.reset()
  }
  function zoom(factor) {
    if (active) world.zoom(factor)
    else scale = Math.min(60, Math.max(6, scale * factor))
  }
  el('plus8').onclick = () => zoom(1.3)
  el('minus8').onclick = () => zoom(1 / 1.3)
  map.onwheel = (e) => {
    e.preventDefault()
    zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15)
  }
  map.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, ...mid]
    map.setPointerCapture(e.pointerId)
  }
  map.onpointermove = (e) => {
    if (!drag) return
    const edge = 32 - size(c) / 2
    for (const [i, v] of [e.clientX, e.clientY].entries())
      mid[i] = Math.max(
        edge,
        Math.min(63 - edge, drag[i + 2] - ((v - drag[i]) * 640) / map.clientWidth / scale),
      )
  }
  map.onpointercancel = () => {
    drag = null
  }
  map.onpointerup = (e) => {
    if (drag && lookup && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 5) {
      const b = map.getBoundingClientRect()
      const k = lookup(((e.clientX - b.left) * 640) / b.width, ((e.clientY - b.top) * 336) / b.height)
      const plot = c.plots[k]
      selected = plot ? k : -1
      status.textContent = plot ? plot.name + ' · Stufe ' + plot.level : 'Karte ziehen · Gebäude antippen'
    }
    drag = null
  }
  el('map8').onclick = () => mode(false)
  el('walk8').onclick = async () => {
    try {
      const module = await import('./voxel.js')
      if (!alive()) return
      world ??= module.createWorld(web, status, null, source.style)
      mode(true)
    } catch {
      mode(false)
      status.textContent = '3D braucht WebGL 2. Du kannst den Stadtplan weiter erkunden.'
    }
  }
  for (const type of ['keydown', 'keyup'])
    window.addEventListener(
      type,
      (e) => {
        if (
          active &&
          alive() &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'v'].includes(e.key.toLowerCase())
        ) {
          e.preventDefault()
          world.keyEvent(e, type === 'keydown')
          if (e.key.toLowerCase() === 'v') el('plus8').hidden = el('minus8').hidden = !world.overhead()
        }
      },
      { signal },
    )
  window.addEventListener('blur', () => world?.reset(), { signal })
  // A queued close from a previous visit may arrive after the dialog reopens.
  dialog.addEventListener(
    'close',
    () => {
      if (!alive()) stop()
    },
    { signal },
  )
  function render(now) {
    if (!alive()) return stop()
    requestAnimationFrame(render)
    if (now - last < 33 && last >= 0) return
    last = now
    const t = now / 1000
    if (active) {
      world.draw(t, scene)
      return
    }
    lookup = mapDraw(g, c, t, scale, mid, selected)
    const xy = (x, y) => [320 + (x - mid[0]) * scale, 168 + (y - mid[1]) * scale]
    for (let j = 0; j < Math.min(10, card.people); j++)
      citizen(g, j, ...xy(27 + ((t * 0.6 + j * 3) % 10), 33 + (j % 2)), t)
    card.pets.forEach((id, i) => sprite(g, id, ...xy(28 + (i % 9), 29 - Math.floor(i / 9)), t))
    dragon(g, ...xy(34, 30), t, ...card.dragon, 0.68)
  }
  mode(false)
  render(0)
}
