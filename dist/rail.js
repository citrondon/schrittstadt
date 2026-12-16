export const trackNames = [
  'Gleis',
  'Weiche',
  'Kreuzung',
  'Tunnel',
  'Brücke',
  'Haltestelle',
  'Güterbahnhof',
  'Kanal',
  'Hafen',
  'Flugmast',
]
export const vehicles = ['Dampflok', 'Elektrozug', 'Magnetbahn', 'Straßenbahn', 'Schiff', 'Luftschiff']
export const limits = [0, 5, 50, 10, 30, 75]
export const cargo = ['Bretter', 'Getreide', 'Erz', 'Stahl', 'Kristalle', 'Spezialfracht']
const terminal = (kind, type) =>
  type === 5
    ? kind === 9 || kind === 5 || kind === 6
    : type === 4
      ? kind === 8 || kind === 5 || kind === 6
      : kind === 5 || kind === 6
export const stations = (c, type = 0) =>
  Object.keys(c.transport.tracks)
    .map(Number)
    .filter((k) => terminal(c.transport.tracks[k], type))
export function migrateRoutes(c) {
  // Preserve old ferries by carrying the original rails over navigable water.
  const t = c.transport
  for (const l of t.lines) if (l.type === 4) for (const k of l.path) if (t.tracks[k] < 4) t.tracks[k] = 4
  reroute(c)
}
export function adjacent(k) {
  return [k - 1, k + 1, k - 64, k + 64].filter(
    (q) => q >= 0 && q < 4096 && Math.abs((q % 64) - (k % 64)) <= 1,
  )
}
export function path(from, to, allowed) {
  const q = [from],
    seen = new Map([[from, null]])
  for (let i = 0; i < q.length; i++) {
    const k = q[i]
    if (k === to) {
      const result = []
      for (let v = k; v !== null; v = seen.get(v)) result.unshift(v)
      return result
    }
    for (const v of adjacent(k))
      if (!seen.has(v) && allowed(v)) {
        seen.set(v, k)
        q.push(v)
      }
  }
  return []
}
export function link(c, from, to, type = 0) {
  const tracks = c.transport.tracks
  if (from === to || ![from, to].every((k) => terminal(tracks[k], type))) return null
  const route =
    type === 5
      ? [from, to]
      : path(from, to, (k) => (type === 4 ? [4, 5, 6, 7, 8].includes(tracks[k]) || k === to : tracks[k] <= 6))
  return route.length ? { from, to, type, path: route } : null
}
export function reroute(c) {
  const t = c.transport
  let pairs = t.lines
  if (t.automatic) {
    pairs = []
    for (const type of [Math.min(t.mode, 3), 4, 5]) {
      const ss = stations(c, type).filter((k) => type < 4 || t.tracks[k] === type + 4)
      if (type < 4 && t.mode >= 4 && stations(c, t.mode).filter((k) => t.tracks[k] === t.mode + 4).length < 2)
        continue
      if (type >= 4 && t.mode === type && ss.length < 2)
        ss.push(...stations(c, type).filter((k) => t.tracks[k] < 7))
      for (let i = 1; i < ss.length; i++) pairs.push({ from: ss[i - 1], to: ss[i], type })
    }
  }
  t.lines = pairs.map((l) => link(c, l.from, l.to, l.type)).filter(Boolean)
  t.focus = Math.min(t.focus, Math.max(0, t.lines.length - 1))
}
export function starter(c) {
  const tracks = c.transport.tracks
  const off = 64 * 35 + 27
  for (let i = 0; i < 10; i++) tracks[off + i] = i === 0 ? 5 : i === 9 ? 6 : i === 4 ? 4 : 0
  reroute(c)
}
export function traffic(c) {
  const t = c.transport,
    g = t.goods
  const names = new Set(Object.values(c.plots).map((p) => p.name))
  if (names.has('Sägewerk') && c.stock.Holz > 1) {
    c.stock.Holz--
    g[0] += 2
  }
  if (names.has('Bauernhof')) g[1] += 3
  if (names.has('Bäckerei') && g[1]) {
    g[1]--
    c.stock.Nahrung += 2
  }
  if (names.has('Steinbruch')) g[2] += 2
  if (names.has('Schmelzwerk') && g[2]) {
    g[2]--
    g[3] += 2
  }
  if (c.region > 0) g[4]++
  if (names.has('Labor') && g[4]) {
    g[4]--
    c.stock.Forschung += 2
  }
  for (const line of t.lines) {
    if (c.stock.Energie < 1) break
    c.stock.Energie--
    t.loads++
    const freight = line.path.some((k) => t.tracks[k] === 6)
    if (freight && c.region > 0) g[5]++
    c.stock.Gold += freight ? 6 : 3
  }
}
export function trainAt(line, t, offset = 0) {
  if (line.type === 5) {
    const x = line.from % 64,
      y = Math.floor(line.from / 64),
      dx = (line.to % 64) - x,
      dy = Math.floor(line.to / 64) - y
    const n = Math.hypot(dx, dy),
      span = n + 3,
      at = (t * 1.65) % (2 * span)
    const f = Math.min(1, Math.max(0, ((at > span ? 2 * span - at : at) - 1.5) / n))
    return [x + f * dx, y + f * dy, f === 0 || f === 1]
  }
  const n = line.path.length - 1,
    span = n + 3
  const at = (t * (1.15 + line.type * 0.12) + offset + span * 4) % (span * 2)
  const reverse = at > span,
    u = Math.max(0, Math.min(n, (reverse ? 2 * span - at : at) - 1.5))
  const i = Math.floor(u),
    f = u - i,
    a = line.path[i],
    b = line.path[Math.min(n, i + 1)]
  return [
    (a % 64) + ((b % 64) - (a % 64)) * f,
    Math.floor(a / 64) + (Math.floor(b / 64) - Math.floor(a / 64)) * f,
    u === 0 || u === n,
  ]
}
