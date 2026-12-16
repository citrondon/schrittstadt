import { advanceTrade } from './trade.js'
import { headline, pname, trades, young } from './life.js'

export const dragonLevels = [
  [0, 'Drachenei'],
  [2000, 'Schlüpfling'],
  [10000, 'Wolkenflieger'],
  [25000, 'Reitdrache'],
  [100000, 'Sternenlegende'],
]
export const dragonRank = (c) => dragonLevels.findLastIndex(([m]) => c.meters >= m)
export const elements = [
  ['Moos', 'Nahrung', '#60d59a'],
  ['Glut', 'Gold', '#ff8057'],
  ['Gezeiten', 'Forschung', '#50cafa'],
]
export function element(c) {
  let meters = 0,
    time = 0,
    runs = 0
  for (const d of Object.values(c.days)) {
    meters += d.meters
    time += d.moving
    runs += d.runs
  }
  return runs && meters / runs >= 2000 ? 2 : time && (meters * 3600) / time >= 4 ? 1 : 0
}
export const vessels = [
  ['Perle', 5, 0],
  ['Manta', 12, 1],
  ['Nautilus', 20, 2],
]
export const seas = [
  ['Sonnenriff', 350, 'Ein Garten aus Fächerkorallen. Im Sand leuchtet eine Karte zur alten Hauptstadt.'],
  [
    'Glockenstadt',
    600,
    'In den versunkenen Türmen läuten die Glocken, wenn die Strömung dreht. Eine Spur führt in die Tiefe.',
  ],
  ['Flüstergraben', 850, 'Ein gewaltiger Schatten zieht vorbei. Die Töne aus der Tiefe ergeben ein Lied.'],
  [
    'Palast der Gezeiten',
    1100,
    'Luma, der letzte Sternenwal, trägt eine Stadt auf dem Rücken. Die Bewohner laden dich ein, ihr Riff zu schützen.',
  ],
]
export const fish = [
  'Sonnenflosse',
  'Kronenkrebs',
  'Goldseepferd',
  'Lampionqualle',
  'Streifenrochen',
  'Glasgarnelen',
  'Laternenfisch',
  'Nebelkrake',
  'Saphiraal',
  'Mondrochen',
  'Sternwal',
  'Prismenfalter',
]
export const countries = [
  ['Gurkenau', 'Königin Milla', 'Meerschweinchen · gesellig', 'Nahrung', '#8ece74', 'Hängende Gärten'],
  ['Frostholm', 'Jarl Ollo', 'Pinguine · erfinderisch', 'Forschung', '#7fcdfa', 'Kristallbibliothek'],
  ['Kupferfels', 'Baumeisterin Rika', 'Biber · fleißig', 'Holz', '#ee9972', 'Wolkenbrücke'],
  ['Nachtweide', 'Prinz Nox', 'Füchse · neugierig', 'Gold', '#c392e9', 'Mondpalast'],
]
export const destinations = ['Garten & Pool', 'Markthalle', 'Restaurant', 'Freizeitpark', 'Zu Besuch']
export const tales = [
  [
    'Sternenregen',
    'Ein Meteorit glüht im Gemüsebeet. Was soll daraus werden?',
    ['Sternenlabor', 'Forschung'],
    ['Glaswerk', 'Stein'],
  ],
  [
    'Der Wanderzirkus',
    'Der Zirkus sucht ein Winterquartier. Was bekommt der Park?',
    ['Akrobatenschule', 'Gold'],
    ['Tierzelt', 'Nahrung'],
  ],
  [
    'Sechs Richtige',
    'Dein Hamster hat im Lotto gewonnen. Wohin fließt der Gewinn?',
    ['Obstgarten', 'Nahrung'],
    ['Stadtwald', 'Holz'],
  ],
  [
    'Besuch vom Orion',
    'Eine außerirdische Familie braucht ein Zuhause. Wo zieht sie ein?',
    ['Sternenviertel', 'Forschung'],
    ['Hafenquartier', 'Gold'],
  ],
  [
    'Asche über dem Meer',
    'Ein Unterwasservulkan hat eine neue Insel geformt. Was bauen wir dort?',
    ['Steinbruch', 'Stein'],
    ['Mangrovenhain', 'Holz'],
  ],
  [
    'Post von morgen',
    'Dein zukünftiges Ich öffnet ein Portal und bietet dir einen Bauplan an.',
    ['Zeitspeicher', 'Forschung'],
    ['Schwebemarkt', 'Gold'],
  ],
  [
    'Der große Gurkenstreik',
    'Gurkenau stoppt den Export. Wer hilft beim Gipfel?',
    ['Saatgutbank', 'Nahrung'],
    ['Handelskammer', 'Gold'],
  ],
  [
    'Schlafender Mond',
    'Eine zweite Mondsichel sinkt aufs Meer. Sie besteht aus schimmernden Schuppen.',
    ['Mondobservatorium', 'Forschung'],
    ['Perlenfarm', 'Gold'],
  ],
]
const roll = (c, n, s, max) => {
  let x = c.hamsters.seed ^ Math.imul(n + 29, 0x9e3779b1) ^ Math.imul(s + 31, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  return ((x ^ (x >>> 15)) >>> 0) % max
}
const snap = (x) => (Math.abs(x - Math.round(x)) < 1e-7 ? Math.round(x) : x)
const clamp = (x) => Math.min(100, Math.max(0, x))
export function initFrontier(c) {
  if (c.frontier === undefined)
    c.frontier = {
      walk: 0,
      turn: 0,
      home: { pool: false, garden: 0, visits: {}, rides: 0, lastRide: -1, meals: 0, lastMeal: -1 },
      sea: { ship: -1, trip: null, visits: [0, 0, 0, 0], caught: Array(12).fill(0), reef: 0, accord: false },
      dragon: { name: 'Funke', flight: 0 },
      news: { next: 250, serial: 0, volcanoes: [], pending: [], choices: Array(16).fill(0), log: [] },
      realms: countries.map((_, i) => ({
        trust: 20 + i * 3,
        power: 4 + i,
        trade: false,
        ally: false,
        wonder: 0,
        loads: 0,
      })),
      summit: null,
      monument: null,
      history: [],
      banner: 0,
    }
  return c
}
function report(c, text) {
  const f = c.frontier
  f.history.unshift(text)
  if (f.history.length > 12) f.history.pop()
  headline(c, 'Königreiche', text)
}
export function localAction(c, what, i = 0) {
  const f = c.frontier,
    h = f.home,
    turn = Math.floor(f.walk / 250)
  const spend = (key, n) => {
    if (c.stock[key] < n) return false
    c.stock[key] -= n
    return true
  }
  if (what === 'pool' && !h.pool && spend('Stein', 10)) h.pool = true
  else if (what === 'garden' && h.garden < 3 && spend('Holz', 5)) h.garden++
  else if (what === 'buy' && spend('Gold', 4)) c.stock.Holz += 5
  else if (what === 'stone' && spend('Gold', 5)) c.stock.Stein += 5
  else if (what === 'meal' && h.lastMeal !== turn && spend('Nahrung', 2)) {
    h.lastMeal = turn
    h.meals++
    c.stock.Gold += 6
  } else if (what === 'ride' && h.lastRide !== turn) {
    h.lastRide = turn
    h.rides++
    c.stock.Gold += 2
  } else if (
    what === 'visit' &&
    Number.isInteger(i) &&
    c.life.folk[i] &&
    !c.life.trip?.team.includes(i) &&
    !f.sea.trip?.crew.includes(i) &&
    h.visits[i] !== turn
  ) {
    h.visits[i] = turn
    c.stock.Nahrung += 2
    c.life.folk[i].story.push([
      Math.floor(c.meters),
      'Besuch von ' + c.name + ' bekommen. Wir haben uns die letzten Kekse geteilt.',
    ])
    headline(c, 'Besuch', c.name + ' war bei ' + pname(c, i) + ' zum Tee.')
  } else return false
  return true
}
export function launchable(c, n) {
  const s = c.frontier.sea
  return Number.isInteger(n) && !!seas[n] && s.ship >= Math.min(n, 2) && (!n || s.visits[n - 1] > 0)
}
export function shipyard(c) {
  const s = c.frontier.sea,
    b = vessels[s.ship + 1]
  if (!b || s.trip || c.stock.Holz < b[1] || s.visits.filter(Boolean).length < b[2]) return false
  s.ship++
  c.stock.Holz -= b[1]
  return true
}
export function dive(c, n, crew) {
  const s = c.frontier.sea
  if (
    s.trip ||
    !launchable(c, n) ||
    !Array.isArray(crew) ||
    !crew.length ||
    crew.length > 3 ||
    new Set(crew).size !== crew.length ||
    crew.some(
      (i) =>
        !Number.isInteger(i) || !c.life.folk[i] || young(c, c.life.folk[i]) || c.life.trip?.team.includes(i),
    )
  )
    return false
  s.trip = { n, crew: [...crew], left: seas[n][1] }
  return true
}
export function seaAccord(c) {
  const s = c.frontier.sea
  if (!s.visits[3] || s.accord || s.reef < 4) return false
  s.accord = true
  headline(
    c,
    'Tiefsee',
    'Lumas Volk und Schrittstadt schützen das Riff gemeinsam. Perlentaucher liefern jetzt alle 500 m drei Gold.',
  )
  return true
}
export function sendEnvoy(c, i, who) {
  const f = c.frontier
  if (f.summit || !f.realms[i] || !Number.isInteger(i) || !Number.isInteger(who) || !c.universe.family[who])
    return false
  f.summit = { i, who, left: 1240 }
  return true
}
export function pact(c, i, kind) {
  const f = c.frontier,
    r = f.realms[i]
  if (!r) return false
  if (kind === 'trade' && r.trust >= 40 && !r.trade) r.trade = true
  else if (kind === 'ally' && r.trust >= 65 && r.trade && !r.ally) r.ally = true
  else if (kind === 'wonder' && r.ally && !f.monument && !(f.banner & (1 << i))) {
    f.monument = { i, left: 3000 }
  } else return false
  report(
    c,
    countries[i][0] +
      ' und Schrittstadt ' +
      {
        trade: 'öffnen eine Handelsroute.',
        ally: 'schließen ein Bündnis.',
        wonder: 'beginnen den gemeinsamen Bau von „' + countries[i][5] + '“.',
      }[kind],
  )
  return true
}
export function advanceRealms(c, ticks) {
  const f = c.frontier
  if (!f) return
  for (let k = 0; k < ticks; k++) {
    f.turn++
    for (const [i, r] of f.realms.entries()) {
      const country = countries[i]
      r.power += 1 + roll(c, f.turn, i, 3) + (i === 3 ? 1 : 0)
      if (!r.ally) r.trust = clamp(r.trust + roll(c, f.turn, i + 7, 5) - 2 + (i === 0 ? 1 : 0))
      if (r.wonder < 3000 && f.monument?.i !== i) {
        r.wonder = Math.min(3000, r.wonder + (i === 2 ? 85 : 50) + roll(c, f.turn, i + 12, 4) * 25)
        if (r.wonder === 3000) report(c, country[0] + ' vollendet „' + country[5] + '“ vor euch.')
      }
      if (r.trade) {
        const amount = (r.ally ? 4 : 2) + (f.banner & (1 << i) ? 2 : 0) + (i === 1 ? 1 : 0)
        r.loads++
        c.stock[country[3]] += amount
      }
    }
    if (f.turn % 4 === 0) {
      const i = roll(c, f.turn, 22, 4)
      report(
        c,
        countries[i][1] +
          ' ' +
          [
            'lädt zum Gurkenfest ein.',
            'gründet eine Polarakademie.',
            'eröffnet eine Holzmesse.',
            'lädt zur Nacht der Laternen ein.',
          ][i],
      )
    }
  }
}
export function enqueue(c, forced) {
  const n = c.frontier.news
  if (n.pending.length >= 6) return false
  const dice = roll(c, n.serial, 1, 1000)
  const id = forced ?? (dice < 5 ? 7 : dice < 35 ? 5 : [0, 1, 2, 3, 4, 6][roll(c, n.serial, 2, 6)])
  if (!tales[id]) return false
  n.serial++
  n.pending.push(id)
  return true
}
export function decide(c, option) {
  const f = c.frontier,
    n = f.news
  if (!n.pending.length || ![0, 1].includes(option)) return false
  const id = n.pending.shift(),
    [name, resource] = tales[id][2 + option]
  n.choices[id * 2 + option]++
  const amount = id === 7 ? 100 : id === 5 ? 40 : 12
  c.stock[resource] += amount
  if (id === 4) {
    let reef = -(1 + roll(c, n.serial, 18, 999983))
    const known = new Set(c.life.reefs)
    while (known.has(reef) && known.size < 999983) reef = reef === -999983 ? -1 : reef - 1
    if (!known.has(reef)) {
      c.life.reefs.unshift(reef)
      n.volcanoes.push(reef)
    }
  }
  if (id === 6) f.realms[0].trust = clamp(f.realms[0].trust + 15)
  if (id === 7) f.sea.reef = Math.min(24, f.sea.reef + 4)
  n.log.unshift([id, option, Math.floor(c.meters)])
  if (n.log.length > 20) n.log.pop()
  headline(
    c,
    'Sonderausgabe',
    tales[id][0] + ' · ' + name + ' eröffnet. Die Stadt erhält ' + amount + ' ' + resource + '.',
  )
  return true
}
export function progressFrontier(c, d, note) {
  const f = c.frontier,
    from = f.walk,
    sea = f.sea,
    news = f.news
  f.walk = snap(from + d)
  advanceTrade(c, d, note)
  const tick = (task) => {
    task.left = snap(task.left - d)
    return task.left <= 0
  }
  if (sea.trip && tick(sea.trip)) {
    const { n, crew } = sea.trip
    // A rare species can appear early, with a guaranteed sighting on the fifth dive.
    const rare = roll(c, sea.visits[n], n, 8) === 0 || sea.visits[n] % 5 === 4
    const id = n * 3 + (rare ? 2 : sea.visits[n] % 2)
    sea.visits[n]++
    sea.caught[id]++
    sea.trip = null
    sea.reef = Math.min(24, sea.reef + crew.length)
    c.stock.Forschung += crew.length * 3
    const story = seas[n][0] + ' · ' + fish[id] + ' entdeckt!'
    headline(c, 'Tiefsee', story + ' ' + seas[n][2])
    note(c, story)
  }
  if (f.summit && tick(f.summit)) {
    const { i, who } = f.summit,
      r = f.realms[i]
    const gain = 30 + (c.universe.family[who].rare ? 10 : 0)
    r.trust = clamp(r.trust + gain)
    f.summit = null
    report(
      c,
      'Der Gipfel in ' + countries[i][0] + ' endet mit einem Fest. Vertrauen jetzt bei ' + r.trust + '.',
    )
    note(c, 'Gipfel · ' + countries[i][0])
  }
  if (f.monument && tick(f.monument)) {
    const i = f.monument.i
    const first = !f.realms.some((r) => r.wonder === 3000)
    if (first) {
      c.stock.Gold += 100
      report(c, 'Schrittstadt gewinnt den Wettlauf um das erste Weltwunder! +100 Gold.')
    }
    f.realms[i].wonder = 3000
    f.banner |= 1 << i
    f.monument = null
    report(c, 'Gemeinsames Weltwunder vollendet · ' + countries[i][5] + '. Handelsbonus +2.')
    note(c, countries[i][5] + ' fertig!')
  }
  if (f.walk >= news.next) {
    if (enqueue(c) && news.pending.length === 1) note(c, 'Eilpost · ' + tales[news.pending[0]][0] + ' (J)')
    news.next += 500 + roll(c, news.serial, 8, 6) * 100
  }
  if (Math.floor(f.walk / 500) > Math.floor(from / 500)) {
    advanceRealms(c, 1)
    c.stock.Nahrung += f.home.garden + Number(f.home.pool)
    c.stock.Forschung += Math.floor(sea.reef / 4)
    if (sea.accord) c.stock.Gold += 3
    news.choices.forEach((v, i) => {
      if (v) c.stock[tales[i >> 1][2 + (i % 2)][1]] += Math.min(3, v)
    })
    const rank = dragonRank(c)
    if (rank) c.stock[elements[element(c)][1]] += rank
  }
  if (c.preferences.camera === 10 && dragonRank(c) >= 3) {
    const prev = f.dragon.flight
    f.dragon.flight = snap(prev + d)
    if (Math.floor(prev / 250) < Math.floor(f.dragon.flight / 250)) {
      c.stock.Gold += 5
      note(c, 'Drachenflug · +5 Gold')
    }
  }
}
export function checkFrontier(c) {
  const f = c.frontier
  if (f === undefined) return
  const int = (v, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max
  const dist = (v, max = Number.MAX_SAFE_INTEGER) => Number.isFinite(v) && v >= 0 && v <= max
  const list = (a, n, test) => Array.isArray(a) && a.length === n && a.every(test)
  const job = (task, m) => task === null || (int(task.i, 3) && dist(task.left, m) && task.left > 0)
  const h = f.home,
    s = f.sea,
    n = f.news,
    a = f.summit,
    b = f.monument
  const validTurn = (v) => v === -1 || int(v, Math.floor(f.walk / 250))
  if (
    !dist(f.walk) ||
    !int(f.turn) ||
    !int(f.banner, 15) ||
    !int(h.garden, 3) ||
    typeof h.pool !== 'boolean' ||
    !int(h.meals) ||
    !int(h.rides) ||
    !validTurn(h.lastRide) ||
    !validTurn(h.lastMeal) ||
    !h.visits ||
    typeof h.visits !== 'object' ||
    !Object.entries(h.visits).every(([i, v]) => int(+i, c.people - 1) && validTurn(v)) ||
    !Number.isInteger(s.ship) ||
    !int(s.ship + 1, 3) ||
    typeof s.accord !== 'boolean' ||
    (s.accord && !s.visits[3]) ||
    !list(s.visits, 4, (v) => int(v)) ||
    !list(s.caught, 12, (v) => int(v)) ||
    !int(s.reef, 24) ||
    !(
      s.trip === null ||
      (launchable(c, s.trip.n) &&
        dist(s.trip.left, seas[s.trip.n][1]) &&
        s.trip.left > 0 &&
        Array.isArray(s.trip.crew) &&
        s.trip.crew.length > 0 &&
        s.trip.crew.length <= 3 &&
        new Set(s.trip.crew).size === s.trip.crew.length &&
        s.trip.crew.every(
          (i) => int(i, c.people - 1) && !young(c, c.life.folk[i]) && !c.life.trip?.team.includes(i),
        ))
    ) ||
    typeof f.dragon.name !== 'string' ||
    f.dragon.name.length > 18 ||
    !dist(f.dragon.flight, f.walk + 1e-6) ||
    !Array.isArray(n.volcanoes) ||
    !n.volcanoes.every((i) => c.life.reefs.includes(i)) ||
    !int(n.next) ||
    n.next <= f.walk ||
    !int(n.serial) ||
    !Array.isArray(n.pending) ||
    n.pending.length > 6 ||
    !n.pending.every((i) => int(i, 7)) ||
    !list(n.choices, 16, (v) => int(v)) ||
    !Array.isArray(n.log) ||
    n.log.length > 20 ||
    !n.log.every((row) => Array.isArray(row) && int(row[0], 7) && int(row[1], 1) && int(row[2])) ||
    !job(a, 1240) ||
    (a && !int(a.who, c.universe.family.length - 1)) ||
    !job(b, 3000) ||
    !list(
      f.realms,
      4,
      (r) =>
        int(r.trust, 100) &&
        int(r.power) &&
        typeof r.trade === 'boolean' &&
        typeof r.ally === 'boolean' &&
        (!r.ally || r.trade) &&
        int(r.wonder, 3000) &&
        int(r.loads),
    ) ||
    !Array.isArray(f.history) ||
    f.history.length > 12 ||
    !f.history.every((v) => typeof v === 'string')
  )
    throw Error('Ungültige Spielwelt')
}
