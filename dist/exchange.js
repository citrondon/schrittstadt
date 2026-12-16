import { checkLook } from './looks.js'
import { checkDesign } from './heraldry.js'
import { available, items, worlds } from './city.js'
import { goals, sample } from './game.js'
import { dragonRank, element } from './frontier.js'

export const maxCardBytes = 8 * 1024 * 1024
export const validName = (s) =>
  typeof s === 'string' && s === s.trim() && s.length > 0 && s.length <= 24 && !/[<>\p{C}]/u.test(s)
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
const decimal = (n, max) => Number.isFinite(n) && n >= 0 && n <= max
const assert = (v) => {
  if (!v) throw Error('Diese Stadtkarte ist ungültig oder stammt aus einer anderen Version.')
}
function fields(obj, list) {
  const names = list.split(' ')
  assert(
    obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      Object.keys(obj).length === names.length &&
      names.every((k) => Object.hasOwn(obj, k)),
  )
}
const uuid = (id) => typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
export function cardFor(c, profile, run, legacy = false) {
  const card = {
    format: legacy ? 'Schrittstadt-Freund-1' : 'Schrittstadt-Freund-2',
    id: profile.publicId,
    player: profile.player,
    town: profile.town,
    region: c.region,
    land: c.land,
    people: legacy ? Math.min(c.people, 28) : c.people,
    level: c.lastGoal,
    plots: Object.entries(c.plots).map(([k, p]) => [+k, p.name, p.level]),
    tracks: Object.entries(c.transport.tracks).map(([k, v]) => [+k, v]),
    pets: Object.values(c.pets.list).map((p) => p.id),
    buddy: c.pets.buddy,
    dragon: [dragonRank(c), element(c)],
    ghost: null,
  }
  if (!legacy) {
    card.style = { ...c.style }
    card.design = { ...c.design }
  }
  if (run) {
    const points = run.changes.map((p) => [p.at, p.meters, p.speed])
    const last = sample(run)
    if (points.at(-1)[0] !== run.elapsed) points.push([run.elapsed, last.meters, last.speed])
    card.ghost = { sampled: !!run.watch && !run.watch.manual, points }
  }
  validateCard(card)
  if (new TextEncoder().encode(JSON.stringify(card)).length > maxCardBytes)
    throw Error('Diese Runde ist zu groß. Wähle eine kürzere Runde oder nur die Stadt.')
  return card
}
export function validateCard(card) {
  const modern = card?.format === 'Schrittstadt-Freund-2'
  fields(
    card,
    'format id player town region land people level plots tracks pets buddy dragon ghost' +
      (modern ? ' style design' : ''),
  )
  if (modern) {
    checkLook(card.style)
    checkDesign(card.design)
  }
  assert(
    (modern || card.format === 'Schrittstadt-Freund-1') &&
      uuid(card.id) &&
      validName(card.player) &&
      validName(card.town),
  )
  assert(
    integer(card.region, worlds.length - 1) &&
      integer(card.land, 5) &&
      integer(card.people, modern ? 1000000 : 28) &&
      integer(card.level, goals.length - 1),
  )
  assert(
    Array.isArray(card.dragon) &&
      card.dragon.length === 2 &&
      integer(card.dragon[0], 4) &&
      integer(card.dragon[1], 2),
  )
  assert(
    Array.isArray(card.pets) &&
      card.pets.length <= 36 &&
      card.pets.every((p) => integer(p, 35)) &&
      new Set(card.pets).size === card.pets.length,
  )
  assert(card.buddy === -1 || card.pets.includes(card.buddy))
  const seen = new Set()
  for (const list of [card.plots, card.tracks]) {
    assert(Array.isArray(list) && list.length <= 4096)
    for (const tuple of list) {
      const isPlot = list === card.plots
      assert(Array.isArray(tuple) && tuple.length === (isPlot ? 3 : 2))
      const [k, v, l] = tuple
      assert(integer(k, 4095) && !seen.has(k) && available({ version: 4, land: card.land }, k))
      seen.add(k)
      if (isPlot)
        assert(
          typeof v === 'string' &&
            (Object.hasOwn(items, v) || goals.some(([, name]) => name === v)) &&
            integer(l - 1, 2) &&
            Number.isInteger(l),
        )
      else assert(integer(v, 9))
    }
  }
  if (card.ghost !== null) {
    fields(card.ghost, 'sampled points')
    const { sampled, points } = card.ghost
    assert(
      typeof sampled === 'boolean' && Array.isArray(points) && points.length >= 2 && points.length <= 100001,
    )
    let time = -1,
      distance = 0,
      pace = 0
    for (const point of points) {
      assert(Array.isArray(point) && point.length === 3)
      const [t, m, speed] = point
      assert(
        decimal(t, 604800000) && decimal(m, 8000000) && decimal(speed, 3600) && t >= time && m >= distance,
      )
      if (time < 0) assert(t === 0 && m === 0)
      else if (!sampled) assert(speed <= 6 && Math.abs(m - distance - ((t - time) * pace) / 3600) < 0.001)
      time = t
      distance = m
      pace = speed
    }
    assert(time > 0 && distance > 0)
  }
  return card
}
export function importCard(c, p, card) {
  validateCard(card)
  if (p.publicId === card.id) throw Error('Das ist deine eigene Stadtkarte.')
  if (c.partner?.id !== card.id) delete c.tradeRoute
  c.partner = card
  if (!card.ghost && c.rival === 7) c.rival = 0
}
export function partnerRace(card) {
  if (!card?.ghost) return { title: 'Freies Gehen' }
  const { points, sampled } = card.ghost
  return {
    title: card.player,
    ghost: {
      elapsed: points.at(-1)[0],
      sampled,
      changes: points.map(([at, meters, speed]) => ({ at, meters, speed, moving: 0 })),
    },
  }
}
