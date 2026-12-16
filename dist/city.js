import { initialStyle, initLooks } from './looks.js'
export { options, styles } from './looks.js'
import { syncFolk, headline, ages, place, young } from './life.js'
import { dragonLevels } from './frontier.js'
import { note, bonus, checkWorld, progressWorld, size } from './journey.js'
import { goals, levelFor, sample, totals, rivals } from './game.js'

export const worlds = [
  [
    0,
    'Heimatdorf',
    'Mira',
    'Holz',
    'Dorfbrunnen',
    '#76c893',
    'Beleuchte den Marktplatz',
    'Richte das Dorffest aus',
  ],
  [
    5,
    'Flüsterwald',
    'Silva',
    'Harz',
    'Baumhaus',
    '#439779',
    'Folge den Leuchtkäfern',
    'Finde die versteckte Höhle',
  ],
  [15, 'Frostberge', 'Finn', 'Eisquarz', 'Bergbahn', '#a3daff', 'Markiere den Pass', 'Rette den Bergtrupp'],
  [30, 'Sonnenwüste', 'Nuri', 'Glas', 'Oasenmarkt', '#f1b85e', 'Suche die Oase', 'Berge den Sonnenschatz'],
  [
    50,
    'Koralleninsel',
    'Kaja',
    'Perlen',
    'Fischerhafen',
    '#43d4d3',
    'Kartiere das Riff',
    'Repariere den Leuchtturm',
  ],
  [
    75,
    'Vulkanregion',
    'Basalt',
    'Obsidian',
    'Schmiede',
    '#ee7858',
    'Überquere den Lavastrom',
    'Schmiede den Feuerkern',
  ],
  [100, 'Neonstadt', 'Ada', 'Chips', 'Datenturm', '#ee71c6', 'Finde den Sendemast', 'Starte das Stadtnetz'],
  [
    150,
    'Wolkenreich',
    'Cirrus',
    'Äther',
    'Luftdock',
    '#b8a2eb',
    'Spanne die Himmelsbrücke',
    'Starte das Luftschiff',
  ],
  [
    250,
    'Mondkolonie',
    'Luna',
    'Mondstaub',
    'Mondbasis',
    '#b2b7da',
    'Suche den Landeplatz',
    'Baue die Kuppel',
  ],
  [
    500,
    'Fremder Planet',
    'Zik',
    'Sporen',
    'Pilzgarten',
    '#93df79',
    'Entschlüssle das Signal',
    'Begrüße die Aliens',
  ],
  [
    1000,
    'Hamstergalaxie',
    'Orion',
    'Sternenkerne',
    'Orbitalrad',
    '#ffd770',
    'Finde den Sternenpfad',
    'Eröffne das galaktische Kraftwerk',
  ],
]
export const stages = [
  [0, 'Holzlaufrad'],
  [1, 'Metalllaufrad'],
  [5, 'Stirnband'],
  [10, 'Generator'],
  [25, 'Ingenieur'],
  [50, 'Turbinenkraftwerk'],
  [100, 'Direktor im Anzug'],
  [250, 'Professor'],
  [500, 'Roboteranzug'],
  [1000, 'Galaktischer Konzernchef'],
]
export const tier = (meters) => stages.findLastIndex(([km]) => km * 1000 <= meters)
export const residents = [
  ['Emma', 'Bäckerin', 'Nahrung', 'Bäckerei'],
  ['Oskar', 'Holzfäller', 'Holz', 'Sägewerk'],
  ['Ben', 'Mechaniker', 'Energie', 'Kraftwerk'],
  ['Lina', 'Gärtnerin', 'Nahrung', 'Garten'],
  ['Theo', 'Bürgermeister', 'Gold', 'Dorfplatz'],
  ['Ada', 'Forscherin', 'Forschung', 'Labor'],
  ['Mika', 'DJ', 'Gold', 'Dorfdisco'],
  ['Juri', 'Astronaut', 'Forschung', 'Raumhafen'],
]
export const duties = (index, hour) => {
  const night = index === 6
  if (night && hour >= 18) return 'legt in der Disco auf'
  if (hour < 6 || hour >= 22 || (night && hour < 10)) return 'schläft'
  if (hour < 8) return 'auf dem Weg zur Arbeit'
  if (hour === 12 || hour === 17) return 'auf dem Dorfplatz'
  if (hour >= 18) return 'im Café'
  return 'bei der Arbeit · ' + residents[index][3]
}
export const techs = [
  ['Batterien', 15, [], 'Doppelter Speicher'],
  ['Windenergie', 20, [], 'Windräder bauen'],
  ['Automatisierung', 30, [0], '+50 % Ertrag'],
  ['Solartechnik', 35, [1], 'Solaranlagen bauen'],
  ['Elektronik', 50, [2, 3], '+50 % Lagerplatz'],
  ['Robotik', 80, [4], 'Megafabrik und doppelter Ertrag'],
  ['Raumfahrt', 100, [4], 'Raumhafen und Mondbasis'],
]
export const categories = [
  'Wege & Natur',
  'Wohnen',
  'Energie',
  'Landwirtschaft',
  'Industrie',
  'Freizeit',
  'Infrastruktur',
  'Forschung',
  'Spezial',
]
const groups = [
  ['Straße', 'Weg', 'Baum', 'Laterne', 'Bank', 'Park', 'See', 'Garten'],
  ['Hütte', 'Einfamilienhaus', 'Wohnblock', 'Hochhaus'],
  ['Hamsterrad', 'Batterie', 'Windrad', 'Solaranlage', 'Kraftwerk'],
  ['Bauernhof', 'Gewächshaus', 'Mühle', 'Bäckerei'],
  ['Sägewerk', 'Steinbruch', 'Werkstatt', 'Fabrik', 'Megafabrik', 'Schmelzwerk', 'Frachtdepot'],
  ['Café', 'Kino', 'Disco', 'Stadion', 'Freizeitpark'],
  ['Bahnhof', 'Hafen', 'Brücke', 'Flughafen'],
  ['Bibliothek', 'Universität', 'Labor', 'Observatorium'],
  ['Schloss', 'Monument', 'Raumhafen', 'Hamster-Hauptquartier', 'Mondbasis'],
]
export const catalog = groups.flatMap((group, category) =>
  group.map((name, index) => {
    const price = category === 0 ? 2 : 6 + index * 4 + category
    const product =
      {
        Sägewerk: 'Holz',
        Steinbruch: 'Stein',
        Werkstatt: 'Holz',
        Fabrik: 'Stein',
        Garten: 'Nahrung',
        Batterie: 'Speicher',
      }[name] ??
      ['Gold', 'Einwohner', 'Energie', 'Nahrung', 'Gold', 'Gold', 'Gold', 'Forschung', 'Forschung'][category]
    const research = { Windrad: 1, Solaranlage: 3, Megafabrik: 5, Raumhafen: 6, Mondbasis: 6 }[name]
    return { name, category, price, product, research, yield: category ? 2 + index * 2 : 1 }
  }),
)
export const items = Object.fromEntries(catalog.map((item) => [item.name, item]))
export const events = [
  ['UFO-Landung', 'Ein Alien sucht den Weg zum Kiosk.'],
  ['Wanderhändler', 'Der Händler hat eine Kiste Gold dagelassen.'],
  ['Piratenschiff', 'Eine alte Seekarte treibt ans Ufer.'],
  ['Weißer Fuchs', 'Ein seltener Besucher huscht über den Weg.'],
  ['Sternschnuppe', 'Ein Wunsch für die nächste Runde!'],
  ['Dorffest', 'Die ganze Stadt tanzt.'],
  ['Riesenpizza', 'Der Hamster hat für 40 bestellt.'],
  ['Geheimtunnel', 'Hinter dem Felsen liegt ein alter Tunnel.'],
  ['Roboter', 'Ein Ersatzteil für den kleinen Blechmann!'],
  ['Entenparade', 'Vorfahrt für die Entenfamilie.'],
]
export const weatherNames = [
  'Automatisch',
  'Klar',
  'Regen',
  'Gewitter',
  'Schnee',
  'Nebel',
  'Wind',
  'Regenbogen',
]
export const times = ['Ortszeit', 'Sonnenaufgang', 'Morgen', 'Mittag', 'Abend', 'Dämmerung', 'Nacht']
export const seasons = ['Kalender', 'Frühling', 'Sommer', 'Herbst', 'Winter']
export const dateKey = (date) => new Date(date).toLocaleDateString('sv-SE')
export function atmosphere(city, now = new Date()) {
  const hour = city.time ? [0, 6, 9, 13, 18, 21, 23][city.time] : now.getHours()
  const phase = hour < 5 || hour >= 23 ? 6 : hour < 7 ? 1 : hour < 12 ? 2 : hour < 17 ? 3 : hour < 20 ? 4 : 5
  const season = city.season || [4, 4, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4][now.getMonth()]
  const cycle = [1, 1, 6, 2, 7, 1, 5, 1, 3, 7, 1, 6, 1, 1, 5, 2, 7, 1]
  let weather = city.weather || cycle[Math.floor(now / 900000) % cycle.length]
  if (!city.weather && season === 4 && [2, 3, 7].includes(weather)) weather = 4
  if (city.region >= 8 && !city.weather) weather = 1
  return { hour, phase, season, weather }
}
export function fresh() {
  return {
    version: 2,
    meters: 0,
    stock: { Energie: 0, Gold: 50, Holz: 25, Stein: 15, Nahrung: 10, Forschung: 5 },
    plots: {
      34: { name: 'Zuhause', level: 1 },
      35: { name: 'Laterne', level: 1 },
      45: { name: 'Hamsterrad', level: 1 },
    },
    land: 0,
    tech: [],
    region: 0,
    miles: worlds.map(() => 0),
    missions: worlds.map(() => 0),
    upgrades: 0,
    days: {},
    album: [],
    awards: [],
    name: 'Fips',
    style: initialStyle(),
    time: 0,
    weather: 0,
    season: 0,
    rival: 0,
    target: 3,
    pulse: true,
    vibrate: true,
    previewTier: null,
    lastGoal: 0,
    bonus: [],
    title: '',
    people: 3,
  }
}
export function available(city, index) {
  if (city.version === 4) {
    const edge = (64 - size(city)) / 2
    return (
      Number.isInteger(index) &&
      index % 64 >= edge &&
      index % 64 < 64 - edge &&
      Math.floor(index / 64) >= edge &&
      Math.floor(index / 64) < 64 - edge
    )
  }
  const x = index % 10,
    y = Math.floor(index / 10)
  return (
    index >= 0 &&
    index < 80 &&
    (city.land === 2 || (x >= 2 - city.land && x < 8 + city.land && y >= 2 - city.land && y < 6 + city.land))
  )
}
export function emptyPlot(c) {
  if (c.version === 4) {
    for (let r = 0; r < size(c) / 2; r++)
      for (let y = 31 - r; y <= 32 + r; y++)
        for (let x = 31 - r; x <= 32 + r; x++) {
          const k = y * 64 + x
          if (!c.plots[k] && !(k in c.transport.tracks)) return k
        }
    return undefined
  }
  return Array.from({ length: 80 }, (_, i) => i).find((i) => available(c, i) && !c.plots[i])
}
export function gridStats(c) {
  const result = {
    capacity: 100,
    storage: 300,
    load: 0,
    homes: 3,
    output: { Gold: 3, Holz: 2, Stein: 1, Forschung: 1, Nahrung: 1, Energie: 0 },
  }
  for (const plot of Object.values(c.plots)) {
    const item = items[plot.name]
    const amount = (item?.yield ?? 1) * plot.level
    if (item?.product === 'Einwohner') result.homes += amount
    else if (item?.product === 'Speicher') result.capacity += plot.level * 100
    else result.output[item?.product ?? 'Gold'] += amount
    if (plot.name === 'Hamsterrad') result.output.Energie -= item.yield
    if (item?.product !== 'Energie' && item?.category !== 0) result.load += plot.level
    if (plot.name === 'Werkstatt') result.storage += 200 * plot.level
  }
  if (c.tech.includes(0)) result.capacity *= 2
  if (c.tech.includes(4)) result.storage *= 1.5
  bonus(c, result.output)
  const factor = (c.tech.includes(2) ? 1.5 : 1) * (c.tech.includes(5) ? 2 : 1)
  for (const [i, [, , resource]] of residents.slice(0, c.people).entries())
    if (!c.life || !young(c, c.life.folk[i])) result.output[resource]++
  for (const key of Object.keys(result.output)) result.output[key] = Math.floor(result.output[key] * factor)
  return result
}
export function price(item, level = 1) {
  const amount = item.price * level
  const cost = { Gold: amount, Holz: Math.ceil(amount / 3) }
  if (item.category > 0) cost.Energie = Math.ceil(amount / 4)
  if (item.category > 1) cost.Stein = Math.ceil(amount / 5)
  return cost
}
export function pay(c, cost) {
  if (!Object.entries(cost).every(([k, n]) => c.stock[k] >= n)) return false
  for (const [k, n] of Object.entries(cost)) c.stock[k] -= n
  return true
}
function daily(c, date) {
  const key = dateKey(date)
  return (c.days[key] ??= { meters: 0, steps: 0, moving: 0, runs: 0, upgrades: 0, claimed: [] })
}
export function tasks(c, date = new Date()) {
  const d = daily(c, date)
  const today = dateKey(date)
  const past = Object.entries(c.days)
    .filter(([day, d]) => day < today && d.runs > 0)
    .sort()
    .slice(-7)
  const typical = past.length ? past.reduce((n, [, d]) => n + d.meters / d.runs, 0) / past.length : 1000
  const goal = Math.min(5000, Math.max(250, Math.round(typical / 250) * 250))
  const pool = [
    ['500 m gehen', d.meters, 500, 'Gold', 50],
    ['15 Minuten gehen', d.moving, 900000, 'Forschung', 25],
    ['1.500 Schritte', d.steps, 1500, 'Nahrung', 20, 'Futternapf'],
    ['Runde abschließen', d.runs, 1, 'Gold', 30, 'Überraschungskiste'],
    ['Gebäude verbessern', d.upgrades, 1, 'Holz', 100],
    [goal.toLocaleString('de-DE') + ' m zurücklegen', d.meters, goal, 'Stein', 40],
    ['5 Minuten gehen', d.moving, 300000, 'Gold', 15],
  ]
  const seed = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
  return [0, 2, 4].map((n) => pool[(seed + n) % pool.length])
}
export function claim(c, index) {
  const [name, value, goal, key, amount, extra] = tasks(c)[index]
  const d = daily(c, new Date())
  if (value < goal || d.claimed.includes(name)) return
  d.claimed.push(name)
  c.stock[key] += amount
  if (extra && !c.bonus.includes(extra)) c.bonus.push(extra)
  if (extra === 'Überraschungskiste') c.stock.Forschung += 5
}
export function upgrade(c, plot) {
  const item = items[plot.name] ?? { price: 10, category: 1 }
  if (plot.level >= 3 || !pay(c, price(item, plot.level + 1))) return false
  plot.level++
  c.upgrades++
  daily(c, new Date()).upgrades++
  return true
}
export function achievements(c, rounds) {
  return [
    ['Stadtgründer', c.awards.includes('Stadtgründer'), 'Ortsschild enthüllt · Gründerschal'],
    ['Städtefreund', !!c.tradeRoute, 'Erster Stadtbesuch · Freundschaftsfahne'],
    ['Bahnhofsduell', rounds.some((r) => r.partner && r.result), 'Erstes Freundesduell · Renntrikot'],
    ['Die ersten Schritte', c.meters >= 100, '100 m · Minzjacke'],
    ['Kaffeeläufer', c.meters >= 1000, '1 km · Sonnenbrille'],
    ['Stromanbieter', c.meters >= 10000, '1.000 Energie · Zylinder'],
    ['Geisterjäger', rounds.some((r) => r.result === 'win'), 'Rennsieg · goldene Schuhe'],
    ['Nachtwanderer', rounds.some((r) => new Date(r.date).getHours() >= 22), 'Ab 22 Uhr · Zauberhut'],
    ['Frühaufsteher', rounds.some((r) => new Date(r.date).getHours() < 7), 'Vor 7 Uhr · Eisjacke'],
    ['Marathon', c.meters >= 42195, '42,195 km · Krone'],
    ['Bürgermeister', c.people >= 100, '100 Einwohner · Monument'],
    ['Hamstermillionär', c.stock.Gold >= 1000000, '1 Million Gold · Goldgeist'],
    ['Weltenbummler', c.miles.every((m) => m > 0), 'Alle Regionen erkundet · Raumanzug'],
  ]
}
export function award(c, rounds) {
  const gained = []
  for (const [name, earned] of achievements(c, rounds)) {
    if (earned && !c.awards.includes(name)) {
      c.awards.push(name)
      gained.push(name)
      if (name === 'Bürgermeister') c.bonus.push('Monument|1')
    }
  }
  return gained
}

function produce(c) {
  const grid = gridStats(c)
  const stock = c.stock
  const cost = Math.max(1, Math.ceil(grid.load / 6))
  if (stock.Energie < cost) return
  stock.Energie -= cost
  for (const [key, value] of Object.entries(grid.output)) {
    const limit =
      key === 'Energie' ? grid.capacity : ['Gold', 'Forschung'].includes(key) ? Infinity : grid.storage
    stock[key] = Math.max(stock[key], Math.min(limit, stock[key] + value))
  }
  if (c.people < grid.homes && stock.Nahrung >= 3) {
    c.people++
    syncFolk(c)
    stock.Nahrung -= 3
  }
}

function discover(c) {
  if (Math.random() >= 0.65) return null
  const event = Math.floor(Math.random() * events.length)
  if (!c.album.includes(event)) c.album.push(event)
  c.stock.Gold += event === 1 ? 50 : 5
  return event
}

export function credit(c, total, ms = 0) {
  if (c.version !== 4) return creditTown(c, total)
  const before = c.meters
  let event = null
  while (total > c.meters) {
    const next = Math.min(total, (Math.floor(c.meters / 100) + 1) * 100)
    const d = next - c.meters
    event = creditTown(c, next) ?? event
    progressWorld(c, d, (ms * d) / (total - before))
    if (next % 1000 === 0) {
      const milestone = dragonLevels.find(([m]) => m === next)
      if (milestone) {
        headline(c, 'Drachenpost', c.frontier.dragon.name + ' erreicht die Stufe „' + milestone[1] + '“.')
        note(c, 'Drache · ' + milestone[1] + '! Mit R ansehen.')
      }
      const epoch = ages.find((a) => a[0] * 1000 === next)
      headline(c, 'Entdecker', place(c, next / 1000).name + ' ist jetzt im Atlas sichtbar.')
      if (epoch) headline(c, 'Zeitreise', 'Die Zeitmaschine erreicht die Epoche „' + epoch[1] + '“.')
    }
  }
  return event
}
function creditTown(c, total) {
  if (total <= c.meters) return null
  const previous = c.meters
  c.meters = total
  c.miles[c.region] += total - previous
  const first = Math.floor(previous / 10) + 1
  const last = Math.floor(total / 10)
  if (first > last && levelFor(total) === c.lastGoal) return null
  const { capacity } = gridStats(c)
  let event = null
  // Handle crossings in order even when the browser was sleeping.
  function unlock() {
    const next = goals[c.lastGoal + 1]
    const name = next[1]
    c.lastGoal++
    let slot = emptyPlot(c)
    if (slot === undefined && c.land < (c.version === 4 ? 5 : 2)) {
      c.land++
      slot = emptyPlot(c)
    }
    if (slot !== undefined) c.plots[slot] = { name, level: 1, original: true }
    else c.bonus.push(name)
  }
  for (let unit = first; unit <= last; unit++) {
    if (unit * 10 >= goals[c.lastGoal + 1]?.[0]) unlock()
    c.stock.Energie = Math.min(capacity, c.stock.Energie + 1)
    if (unit % 10 === 0) produce(c)
    if (unit % 25 === 0) event = discover(c) ?? event
  }
  if (levelFor(total) > c.lastGoal) unlock()
  return event
}

export function finalize(c, run) {
  const s = sample(run)
  const d = daily(c, run.date)
  d.meters += s.meters
  d.moving += s.moving
  d.steps += s.steps ?? Math.round(s.meters / 0.7)
  if (s.meters > 0) d.runs++
}
export function migrate(rounds, active) {
  const c = fresh()
  for (const r of rounds) finalize(c, r)
  credit(c, totals(rounds).meters + (active ? sample(active).meters : 0))
  award(c, rounds)
  return c
}
export function backupData(data) {
  if (!['Schrittstadt-2', 'Schrittstadt-4'].includes(data?.format) || !Array.isArray(data.rounds))
    throw Error()
  const c = data.city
  const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
  if (![c?.days, c?.plots, c?.stock].every(record) || (data.active != null && !record(data.active)))
    throw Error()
  initLooks(c)
  if (c?.version === 4) checkWorld(c)
  if (data.format !== 'Schrittstadt-' + c?.version || !Object.keys(fresh()).every((k) => Object.hasOwn(c, k)))
    throw Error()
  for (const r of [...data.rounds, ...(data.active ? [data.active] : [])]) {
    if (
      !Number.isFinite(r.date) ||
      !Number.isFinite(new Date(r.date).getTime()) ||
      !Number.isFinite(r.elapsed) ||
      !Number.isFinite(r.speed) ||
      r.speed < 0 ||
      r.elapsed < 0 ||
      !Array.isArray(r.changes) ||
      r.changes[0]?.at !== 0
    )
      throw Error()
    let last = 0,
      meters = 0,
      moving = 0,
      steps = 0
    if (r.rival !== undefined && (!Number.isInteger(r.rival) || !rivals[r.rival])) throw Error()
    if (r.target !== undefined && (!Number.isFinite(r.target) || r.target < 1 || r.target > 6)) throw Error()
    for (const point of r.changes) {
      if (
        ![point.at, point.meters, point.speed, point.moving, point.bpm ?? 0, point.steps ?? 0].every(
          (n) => Number.isFinite(n) && n >= 0,
        ) ||
        point.at < last ||
        point.at > r.elapsed
      )
        throw Error()
      if (
        point.meters < meters ||
        point.moving < moving ||
        (point.steps != null && (!Number.isSafeInteger(point.steps) || point.steps < steps)) ||
        point.moving > point.at + 0.001 ||
        !Number.isFinite(point.cadence ?? 0)
      )
        throw Error()
      last = point.at
      meters = point.meters
      moving = point.moving
      steps = point.steps ?? steps
    }
    if (
      r.watch &&
      (!Number.isFinite(r.watch.stride) || r.watch.stride <= 0 || !Number.isFinite(r.changes.at(-1).steps))
    )
      throw Error()
    if (r.result && !['win', 'loss', 'tie'].includes(r.result)) throw Error()
  }
  if (Object.keys(c.stock).length !== Object.keys(fresh().stock).length) throw Error()
  for (const key of Object.keys(fresh().stock))
    if (!Number.isFinite(c.stock[key]) || c.stock[key] < 0) throw Error()
  if (
    !Number.isInteger(c.region) ||
    !worlds[c.region] ||
    typeof c.name !== 'string' ||
    !Number.isFinite(c.meters) ||
    !Number.isFinite(c.target) ||
    !rivals[c.rival]
  )
    throw Error()
  for (const key of ['miles', 'missions', 'tech', 'album', 'awards', 'bonus'])
    if (!Array.isArray(c[key])) throw Error()
  if (
    c.miles.length !== worlds.length ||
    c.missions.length !== worlds.length ||
    !c.miles.every((n) => Number.isFinite(n) && n >= 0) ||
    !c.missions.every((i) => [0, 1, 2].includes(i))
  )
    throw Error()
  if (
    c.exchanged !== undefined &&
    (!Array.isArray(c.exchanged) ||
      c.exchanged.length !== worlds.length ||
      !c.exchanged.every((v, i) => Number.isSafeInteger(v) && v >= 0 && v <= c.miles[i] / 100))
  )
    throw Error()
  if (
    !(c.version === 4 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2]).includes(c.land) ||
    !Number.isSafeInteger(c.people) ||
    c.people < 0 ||
    c.lastGoal !== levelFor(c.meters) ||
    c.meters < 0
  )
    throw Error()
  for (const [key, values] of [
    ['time', times],
    ['weather', weatherNames],
    ['season', seasons],
    ['rival', rivals],
  ]) {
    if (!Number.isInteger(c[key]) || !values[c[key]]) throw Error()
  }
  if (c.previewTier !== null || typeof c.title !== 'string' || !c.bonus.every((v) => typeof v === 'string'))
    throw Error()
  if (
    c.target < 1 ||
    c.target > 6 ||
    !Number.isSafeInteger(c.upgrades) ||
    typeof c.pulse !== 'boolean' ||
    typeof c.vibrate !== 'boolean'
  )
    throw Error()
  if (
    !c.bonus.every((label) => {
      if (['Futternapf', 'Überraschungskiste'].includes(label)) return true
      const [name, level, ...extra] = label.split('|')
      if (!level) return goals.some(([, g]) => g === label)
      return (
        !extra.length &&
        ['1', '2', '3'].includes(level) &&
        (Object.hasOwn(items, name) || goals.some(([, g]) => g === name))
      )
    })
  )
    throw Error()
  if (!c.awards.every((v) => achievements(c, []).some(([name]) => name === v))) throw Error()
  if (
    !c.tech.every((v) => Number.isInteger(v) && techs[v]) ||
    !c.album.every((v) => Number.isInteger(v) && events[v])
  )
    throw Error()
  for (const [slot, plot] of Object.entries(c.plots)) {
    if (!Number.isInteger(+slot) || !available(c, +slot) || typeof plot.name !== 'string') throw Error()
    if (
      ![1, 2, 3].includes(plot.level) ||
      !(Object.hasOwn(items, plot.name) || goals.some(([, name]) => name === plot.name))
    )
      throw Error()
  }
  if (
    !Object.values(c.days).every(
      (day) =>
        Array.isArray(day.claimed) &&
        ['meters', 'steps', 'moving', 'runs', 'upgrades'].every(
          (key) => Number.isFinite(day[key]) && day[key] >= 0,
        ),
    )
  )
    throw Error()
  const total = totals(data.rounds).meters + (data.active ? sample(data.active).meters : 0)
  if (!Number.isFinite(total) || Math.abs(c.meters - total) > 0.01) throw Error()
  return data
}
