import { advanceRealms } from './frontier.js'
import { headline, personality, pname, trades, place } from './life.js'
import { sample, newRun, changeSpeed } from './game.js'

export const phases = [
  [0, 'Felsenkern'],
  [250, 'Ozeane'],
  [1000, 'Inseln'],
  [2500, 'Wälder'],
  [5000, 'Kontinente'],
  [10000, 'Dörfer'],
  [25000, 'Metropolen'],
  [100000, 'Raumfahrt'],
]
export const phase = (c) => phases.findLastIndex(([m]) => c.meters >= m)
export const coats = ['Honig', 'Kakao', 'Vanille', 'Zimt', 'Silber', 'Nachtblau', 'Polarlicht']
export const breeds = ['Feldhamster', 'Sternenschweif', 'Mondohren', 'Polarlichtkrone']
export const talents = ['Forstprofi', 'Backmeister', 'Baumeister', 'Erfinder', 'Schatzsucher', 'Radprofi']
export const moods = ['Mutig', 'Geduldig', 'Verspielt', 'Verträumt']
const names =
  'Mochi Keks Nori Pico Lucy Pünktchen Rufus Sunny Zora Milo Tofu Zimt Poppy Lou Peanut Mio'.split(' ')
const roll = (c, i, s, n) => {
  let x = c.hamsters.seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(s + 1, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) % n
}
export const kinName = (c, i) =>
  i ? names[(i - 1) % names.length] + (i > names.length ? ' ' + Math.ceil(i / names.length) : '') : c.name
function founder(c, i) {
  return {
    parents: [],
    gen: 1,
    coat: i ? 1 + ((c.hamsters.seed + i) % 5) : 0,
    mood: i ? roll(c, i, 2, 4) : c.hamsters.trait,
    talent: (c.hamsters.seed + i) % 6,
    rare: false,
    breed: 0,
  }
}
export function initUniverse(c, now = Date.now()) {
  if (c.universe === undefined)
    c.universe = {
      family: [founder(c, 0), founder(c, 1), founder(c, 2)],
      nest: null,
      helper: 0,
      walk: 0,
      visitors: 0,
      last: now,
      turn: 0,
      project: null,
      builds: [0, 0, 0, 0],
      log: [],
      direction: -1,
    }
  return c
}
export function eligible(c, a, b) {
  const family = c.universe.family
  if (!family[a] || !family[b] || a === b) return false
  // Inspect both ancestral lines, including grandparents shared many generations ago.
  const lineage = (i) => {
    const ids = new Set([i])
    for (const k of ids) for (const parent of family[k].parents) ids.add(parent)
    return ids
  }
  const left = lineage(a)
  return ![...lineage(b)].some((k) => left.has(k))
}
export function invite(c) {
  const u = c.universe
  if (u.visitors >= Math.floor(u.walk / 500)) return false
  const i = u.family.length
  u.family.push(founder(c, i))
  u.visitors++
  headline(c, 'Neuzugang', kinName(c, i) + ' ist mit der Fähre angekommen und zieht ins Hamsterhaus.')
  return true
}
export function nest(c, a, b, preview = false) {
  const u = c.universe
  if (u.nest || !eligible(c, a, b)) return false
  u.nest = { parents: [a, b], left: 500, preview }
  return true
}
const round = (x) => (Math.abs(x - Math.round(x)) < 1e-7 ? Math.round(x) : x)
export function progressUniverse(c, d, note) {
  const u = c.universe,
    old = u.walk
  u.walk = round(old + d)
  if (u.nest) {
    u.nest.left = round(u.nest.left - d)
    if (u.nest.left <= 0) {
      const parents = u.nest.parents,
        i = u.family.length,
        [a, b] = parents.map((k) => u.family[k])
      const pick = (key, s) => (roll(c, i, s, 2) ? a : b)[key]
      const rare = u.nest.preview || roll(c, i, 3, 10) === 0 || ((a.rare || b.rare) && roll(c, i, 4, 4) === 0)
      const child = {
        parents,
        gen: Math.max(a.gen, b.gen) + 1,
        coat: rare ? 6 : pick('coat', 0),
        mood: pick('mood', 1),
        talent: pick('talent', 2),
        rare,
      }
      child.rare = child.coat === 6
      child.breed = child.rare ? a.breed || b.breed || 1 + roll(c, i, 5, 3) : 0
      u.family.push(child)
      u.nest = null
      const text =
        kinName(c, i) +
        ' ist da! ' +
        (child.rare ? breeds[child.breed] : coats[child.coat]) +
        ' · Generation ' +
        child.gen
      headline(
        c,
        'Familienalbum',
        parents.map((k) => kinName(c, k)).join(' und ') + ' haben Nachwuchs. ' + text,
      )
      note(c, text)
    }
  }
  if (Math.floor(old / 500) < Math.floor(u.walk / 500)) {
    const helper = u.family[u.helper]
    c.stock[trades[helper.talent]] += helper.rare ? 4 : 2
    u.builds.forEach((v, k) => {
      if (v) c.stock[trades[k]] += Math.min(3, v)
    })
  }
}
export const projects = [
  [
    'Sternwarte',
    'entdeckt einen Lichtpunkt über',
    'baut eine Linse aus Marmeladenglas',
    'eröffnet die Sternwarte. Der Lichtpunkt war eine Glühwürmchenfamilie.',
  ],
  [
    'Waffelstube',
    'plant einen Frühstücksstand in',
    'backt eine Waffel, die durch keine Tür passt',
    'eröffnet die Waffelstube. Jetzt gibt es Fensterverkauf.',
  ],
  [
    'Nachtfähre',
    'prüft die Anlegestelle in',
    'montiert ein Laufrad auf einem alten Ruderboot',
    'weiht die Nachtfähre ein. Die erste Überfahrt ist ausgebucht.',
  ],
  [
    'Kissenkino',
    'sucht einen ruhigen Saal in',
    'näht zwölf Sitzkissen und testet jedes einzeln',
    'eröffnet das Kissenkino. Der erste Film heißt „Bis morgen“.',
  ],
]
export const slot = 2 * 3600000
// Resolve absent hours once on return. No walking credit, resource costs or background process.
export function catchUp(c, now = Date.now()) {
  const u = c.universe
  if (now <= u.last) return 0
  const ticks = Math.min(12, Math.floor((now - u.last) / slot))
  const end = u.last + Math.floor((now - u.last) / slot) * slot
  u.last = now
  for (let n = ticks - 1; n >= 0; n--) {
    if (!u.project) {
      const kind =
        u.direction >= 0 ? u.direction : roll(c, u.turn, 9, 3) ? personality(c) : roll(c, u.turn, 7, 4)
      u.direction = -1
      u.project = { kind, step: 0, friend: roll(c, u.turn, 6, Math.max(1, c.people)), island: c.life.port }
    }
    const p = u.project,
      k = p.kind,
      who = pname(c, p.friend),
      where = place(c, p.island).name
    const again = u.builds[k] > 0
    const action = projects[k][++p.step]
    let text =
      p.step === 1
        ? c.name + ' ' + action + ' ' + where + '. ' + who + ' hilft mit.'
        : c.name + ' ' + action + (p.step === 2 ? '.' : '')
    if (again) {
      const idea = [
        'ein drehbares Dach',
        'einen Lieferservice',
        'eine zweite Anlegestelle',
        'eine Bühne für Stummfilme',
      ][k]
      const mishap = [
        'Das Sternbild entpuppt sich als Krümel auf dem Objektiv.',
        'Der erste Teig klebt noch an der Decke.',
        'Eine Ente besteht auf einer eigenen Kabine.',
        'Beim Probelauf klatscht nur der Vorführer.',
      ][k]
      text =
        p.step === 1
          ? who + ' schlägt für das Projekt „' + projects[k][0] + '“ in ' + where + ' ' + idea + ' vor.'
          : p.step === 2
            ? c.name + ' macht einen Probelauf. ' + mishap
            : c.name + ' und ' + who + ' feiern in ' + where + ' den Ausbau von „' + projects[k][0] + '“.'
    }
    if (p.step === 3) {
      u.builds[k]++
      c.stock[trades[k]] += 6
      text += ' +6 ' + trades[k] + '.'
      u.project = null
      headline(c, 'Nachtschicht', text)
    }
    u.log.unshift({ at: end - n * slot, kind: k, text })
    if (u.log.length > 36) u.log.pop()
    u.turn++
  }
  if (ticks) {
    advanceRealms(c, ticks)
    const h = c.life.mind
    h.memories.unshift([c.life.day, Math.floor(c.meters), u.log[0].text])
    h.memories.length = Math.min(60, h.memories.length)
    if (u.project) headline(c, 'Nachtschicht', u.log[0].text)
  }
  return ticks
}
export function checkUniverse(c) {
  const u = c.universe
  if (u === undefined) return
  const int = (v, n = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= n
  const dist = (v) => Number.isFinite(v) && v >= 0
  const pair = (ids, i) =>
    Array.isArray(ids) && ids.length === 2 && ids.every((k) => int(k, i - 1)) && ids[0] !== ids[1]
  const p = u.project
  if (
    !Array.isArray(u.family) ||
    u.family.length < 3 ||
    !int(u.helper, u.family.length - 1) ||
    !u.family.every(
      (v, i) =>
        Array.isArray(v.parents) &&
        int(v.coat, 6) &&
        int(v.mood, 3) &&
        int(v.talent, 5) &&
        v.rare === (v.coat === 6) &&
        int(v.breed, 3) &&
        v.rare === v.breed > 0 &&
        (v.parents.length === 0
          ? v.gen === 1
          : pair(v.parents, i) && v.gen === 1 + Math.max(...v.parents.map((k) => u.family[k].gen))),
    ) ||
    !dist(u.walk) ||
    !int(u.visitors, Math.floor(u.walk / 500)) ||
    !int(u.last, 8640000000000000) ||
    !int(u.turn) ||
    !(u.direction === -1 || int(u.direction, 3)) ||
    !(
      u.nest === null ||
      (pair(u.nest.parents, u.family.length) &&
        typeof u.nest.preview === 'boolean' &&
        eligible(c, ...u.nest.parents) &&
        dist(u.nest.left) &&
        u.nest.left > 0 &&
        u.nest.left <= 500)
    ) ||
    !(
      p === null ||
      (int(p.kind, 3) &&
        int(p.step, 2) &&
        p.step > 0 &&
        int(p.friend, Math.max(0, c.people - 1)) &&
        Number.isSafeInteger(p.island))
    ) ||
    !Array.isArray(u.builds) ||
    u.builds.length !== 4 ||
    !u.builds.every((x) => int(x)) ||
    !Array.isArray(u.log) ||
    u.log.length > 36 ||
    !u.log.every((e) => int(e.at, 8640000000000000) && int(e.kind, 3) && typeof e.text === 'string')
  )
    throw Error('Ungültiges Universum')
}
export const rivals = ['Gestern', 'Bestes Ich', 'Durchschnitt', 'Vormonat', 'Wunsch-Ich']
export const laneColors = ['#78ebff', '#ff9e7a', '#b5a2ff', '#ff91c1', '#87ee9f', '#ffda65']
function earlier(start, months) {
  const d = new Date(start)
  if (!months) d.setDate(d.getDate() - 1)
  else {
    const day = d.getDate()
    d.setDate(1)
    d.setMonth(d.getMonth() - 1)
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  }
  return d.toDateString()
}
export function lineup(history, start, target, demo = false) {
  const yesterday = earlier(start, false),
    month = earlier(start, true)
  const valid = history.filter((r) => r.date < start && r.elapsed > 0 && sample(r).meters > 0)
  const on = (day) => valid.findLast((r) => new Date(r.date).toDateString() === day)
  const pace = (r) => (sample(r).meters * 3600) / r.elapsed
  let best,
    meters = 0,
    ms = 0
  for (const r of valid) {
    meters += sample(r).meters
    ms += r.elapsed
    if (!best || pace(r) > pace(best)) best = r
  }
  const rows = [on(yesterday), best, null, on(month), null].map((run, i) => ({
    name: rivals[i],
    run,
    pace: run ? pace(run) : i === 4 ? target : i === 2 && ms ? (meters * 3600) / ms : 0,
  }))
  if (demo)
    for (const [i, speed] of [2.6, 4.2, 3.2, 2.1].entries()) {
      const r = newRun(speed, start - 86400000)
      r.elapsed = 45000
      changeSpeed(r, speed + 0.6)
      r.elapsed = 110000
      changeSpeed(r, speed - 0.8)
      r.elapsed = 360000
      rows[i].run = i === 2 ? null : r
      rows[i].pace = i === 2 ? speed : pace(r)
    }
  return rows
}
export function lanes(rows, run) {
  return rows.map(({ name, run: past, pace }, i) => {
    const at = Math.min(run?.elapsed || 0, past?.elapsed ?? Infinity)
    const v = past ? sample(past, at) : { meters: (at * pace) / 3600, speed: pace }
    const gap = (run ? sample(run, at).meters : 0) - v.meters
    return {
      name,
      color: laneColors[i],
      pace,
      gap,
      meters: v.meters,
      speed: run ? v.speed : 0,
      done: !!past && at === past.elapsed,
    }
  })
}
