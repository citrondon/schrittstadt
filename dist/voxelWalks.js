import { adjacent, path } from './rail.js'
import { point, xy } from './journey.js'

const noEntrance = new Set([
  'Laterne',
  'Park',
  'Garten',
  'Baum',
  'See',
  'Bank',
  'Hamsterrad',
  'Dorfplatz',
  'Monument',
  'Marathon-Denkmal',
  'Freizeitpark',
  'Jahrmarkt',
  'Windrad',
  'Solaranlage',
  'Batterie',
  'Steinbruch',
  'Stadion',
  'Hafen',
  'Flughafen',
  'Raumhafen',
  'Skyline',
])
const centre = (k) => Math.abs((k % 64) - 32) + Math.abs(Math.floor(k / 64) - 33)

// Use connected streets first. Only step off the road when a doorway needs a
// short connection or the town has no connected streets left.
export function streetRoutes(c, floors, free) {
  const walkable = (k) => free(k) && (!c.plots[k] || floors.has(k)) && !Object.hasOwn(c.transport.tracks, k)
  const streets = [...floors.keys()].filter(walkable).sort((a, b) => centre(a) - centre(b))
  const doors = Object.entries(c.plots)
    .filter(([k, p]) => !floors.has(+k) && !noEntrance.has(p.name) && walkable(+k + 64))
    .map(([k]) => +k + 64)
    .sort((a, b) => centre(a) - centre(b))
  const start = streets[0] ?? doors[0] ?? point(32, 33)
  if (!walkable(start)) return []
  const network = new Set([start])
  for (const k of network) for (const n of adjacent(k)) if (floors.has(n) && walkable(n)) network.add(n)
  const stops = []
  for (const k of doors.slice(0, 20)) {
    if (!network.has(k)) {
      const link = path(k, start, walkable)
      if (!link.length) continue
      for (const q of link) {
        if (network.has(q)) break
        network.add(q)
      }
    }
    stops.push(k)
  }
  if (network.size < 3)
    for (const k of network) {
      for (const n of adjacent(k)) if (walkable(n)) network.add(n)
      if (network.size >= 20) break
    }
  const corners = [point(28, 33), point(35, 33), point(32, 29), point(27, 29), point(36, 29), point(32, 36)]
  const nodes = [...network]
  const targets = corners.map((corner) => {
    const [u, v] = xy(corner)
    const dist = (k) => ((k % 64) - u) ** 2 + (Math.floor(k / 64) - v) ** 2
    return nodes.reduce((a, b) => (dist(a) < dist(b) ? a : b))
  })
  const destinations = [...new Set([...stops, ...targets])]
  if (destinations.length < 2 && nodes.length > 1) destinations.push(nodes.find((k) => k !== destinations[0]))
  const routes = []
  for (let i = 0; i < destinations.length; i++) {
    const from = destinations[i],
      to = targets[(i + 1) % targets.length]
    const end = to === from ? destinations[(i + 1) % destinations.length] : to
    if (from === end) continue
    const route = path(from, end, (k) => network.has(k))
    if (route.length > 1) routes.push(roundTrip(route, stops))
  }
  return routes
}

function roundTrip(route, doors) {
  const segments = []
  let duration = 0
  function add(x, z, seconds = 0, inside = false) {
    const prev = segments.at(-1)
    if (prev) duration += seconds || Math.hypot(x - prev.x, z - prev.z) / 0.68
    segments.push({ x, z, at: duration, inside })
  }
  for (const way of [route, route.slice().reverse()]) {
    const [x, z] = xy(way[0])
    add(x, z)
    if (doors.includes(way[0])) {
      add(x, z - 0.37)
      add(x, z - 0.37, 2.2, true)
      add(x, z)
    } else add(x, z, 0.85)
    for (let i = 1; i < way.length; i++) {
      const [u, v] = xy(way[i]),
        [a, b] = xy(way[i - 1])
      // Keep to the right, tapering back to the middle near the ends.
      const offsetX = -(v - b) * 0.17,
        offsetZ = (u - a) * 0.17
      add((a + u) / 2 + offsetX, (b + v) / 2 + offsetZ)
      if (i < way.length - 1) add(u + offsetX, v + offsetZ)
    }
  }
  const [x, z] = xy(route[0])
  add(x, z)
  return { segments, duration }
}

function position(route, elapsed) {
  const t = elapsed % route.duration
  const i = route.segments.findIndex((s) => s.at > t)
  const a = route.segments[i - 1],
    b = route.segments[i]
  const dx = b.x - a.x,
    dz = b.z - a.z,
    progress = (t - a.at) / (b.at - a.at)
  return {
    x: a.x + progress * dx,
    z: a.z + progress * dz,
    inside: b.inside,
    yaw: Math.atan2(dx, dz),
    stride: dx || dz ? Math.sin(elapsed * 6.4) : 0,
    wave: false,
  }
}

// Animation state is private to this view. No trips, jobs or save data change.
export function streetLife(routes, count, visiting) {
  const people = []
  for (let id = visiting ? 1 : 0; id < Math.min(28, count) && routes.length; id++) {
    const route = routes[(id - Number(visiting)) % routes.length]
    people.push({ id, route, elapsed: route.duration * ((0.24 + id * 0.381966) % 1), pause: 0, cooldown: 0 })
  }
  return (dt, away, free, host, player) => {
    const visible = []
    for (const person of people) {
      if (away(person.id)) {
        person.last = null
        continue
      }
      person.cooldown = Math.max(0, person.cooldown - dt)
      person.pause = Math.max(0, person.pause - dt)
      if (person.pause === 0) person.elapsed += dt
      const pose = position(person.route, person.elapsed)
      if (pose.inside) {
        person.last = null
        continue
      }
      if (person.last) {
        const blend = Math.min(1, dt * 6)
        pose.x = person.last.x + (pose.x - person.last.x) * blend
        pose.z = person.last.z + (pose.z - person.last.z) * blend
      }
      pose.id = person.id
      pose.person = person
      if (person.pause > 0) {
        pose.stride = 0
        pose.yaw = person.facing
        pose.wave = true
      }
      for (const other of visible) {
        const dx = other.x - pose.x,
          dz = other.z - pose.z
        const d = Math.hypot(dx, dz)
        if (d > 0.7) continue
        if (d > 0.43 && !person.cooldown && !other.person.cooldown) {
          for (const [a, b] of [
            [pose, other],
            [other, pose],
          ]) {
            a.person.pause = 1.15
            a.person.cooldown = 10
            a.yaw = a.person.facing = Math.atan2(b.x - a.x, b.z - a.z)
            a.stride = 0
            a.wave = true
          }
        }
      }
      visible.push(pose)
    }
    // Carry the previous offset through a crossing so walkers pass each other
    // instead of swapping sides in a single frame.
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < visible.length; i++) {
        const a = visible[i]
        for (let j = 0; j < i; j++) separate(a, visible[j], 0.36, true)
        if (host) separate(a, host, 0.43, false)
        if (player) separate(a, player, 0.44, false)
      }
    }
    for (const a of visible) {
      const person = a.person
      if (person.last) {
        const dx = a.x - person.last.x,
          dz = a.z - person.last.z
        const factor = Math.min(1, (dt * 1.35) / (Math.hypot(dx, dz) || 1))
        a.x = person.last.x + dx * factor
        a.z = person.last.z + dz * factor
      }
      if (free && !free(point(Math.round(a.x), Math.round(a.z)))) {
        const planned = position(person.route, person.elapsed)
        a.x = planned.x
        a.z = planned.z
      }
      person.last = { x: a.x, z: a.z }
    }
    return visible
  }
}

function separate(a, b, space, both) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  if (Math.abs(dx) >= space || Math.abs(dz) >= space) return
  const d = Math.hypot(dx, dz)
  if (d >= space) return
  const push = (space - d) / (both ? 2 : 1)
  const x = (d ? dx / d : 1) * push,
    z = (d ? dz / d : 0) * push
  a.x -= x
  a.z -= z
  if (both) {
    b.x += x
    b.z += z
  }
}
