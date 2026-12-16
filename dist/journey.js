import { baseDesign, checkDesign } from './heraldry.js'
import { initLooks, checkLooks } from './looks.js'
import { validateCard } from './exchange.js'
import { initFrontier, progressFrontier, checkFrontier } from './frontier.js'
import { initUniverse, progressUniverse, checkUniverse } from './universe.js'
import { initLife, progressLife, checkLife, remember, wristLoot } from './life.js'
import { sample } from './game.js'
import { newPost, advancePost, validPost } from './post.js'
import { traffic, migrateRoutes } from './rail.js'
export const eggNames = ['Gewöhnlich', 'Ungewöhnlich', 'Selten', 'Episch', 'Legendär', 'Mysteriös']
export const eggMeters = [500, 2000, 5000, 10000, 25000, 50000]
export const species =
  'Feldmaus Hase Kater Welpe Spatz Igel Waschbär Otter Eichhörnchen Dachs Rehkitz Ente Rotfuchs Alpaka Eule Biber Robbe Panda Schneeluchs Papagei Axolotl Chamäleon Pinguin Mondhase Phönix Greif Einhorn Wolkenwal Sonnendrache Kristallwolf Zeitfuchs Nebelkatze Sternenhirsch Kometenbär Galaxiehai Kosmoshamster'.split(
    ' ',
  )
export const colors = ['#ffc16b', '#77df91', '#69cafa', '#c195ff', '#ffce46', '#ff84c8']
export const company = [
  [1, 'Hamsterwohnung'],
  [5, 'Erster Mitarbeiter'],
  [15, 'Hamsterwerkstatt'],
  [30, 'Forschungsabteilung'],
  [50, 'Büroturm'],
  [100, 'Hamsterkonzern'],
  [250, 'Automatisierte Produktion'],
  [500, 'Internationales Imperium'],
  [1000, 'Galaktischer Energiekonzern'],
]
export const staff = ['Momo', 'Tiffy', 'Bruno', 'Knopf', 'Tilda', 'Keks', 'Theo', 'Nova']
export const jobs = ['Holz', 'Nahrung', 'Forschung', 'Gold', 'Stein', 'Energie']
export const offices = ['Sägewerk', 'Küche', 'Labor', 'Büro', 'Mine', 'Generator']
export const chapters = [
  [
    2,
    1,
    'Die verlassene Mine',
    'Lotte',
    'Schleimkönig',
    'Rubinlaterne',
    'Lotte hört Klopfen unter dem alten Förderturm.',
    'Stollen erkunden|Lore folgen',
    'Kristall lösen|Quelle öffnen',
    'Pilzgrotte',
  ],
  [
    5,
    2,
    'Das Geheimnis des Waldes',
    'Silva',
    'Waldgeist',
    'Mooskrone',
    'Silvas Wald verliert seine Farben. Nur der älteste Baum kennt den Grund.',
    'Spuren lesen|Glühwürmchen folgen',
    'Baum wecken|Flöte spielen',
    'Wurzelkammer',
  ],
  [
    10,
    3,
    'Die versunkene Stadt',
    'Kaja',
    'Tiefseefisch',
    'Perlenschlüssel',
    'Kaja hat das Läuten eines versunkenen Glockenturms gehört.',
    'Korallenpfad|U-Boot nehmen',
    'Glocke läuten|Siegel lösen',
    'Muschelsaal',
  ],
  [
    25,
    5,
    'Die fliegende Festung',
    'Cirrus',
    'Messingwächter',
    'Wolkenkompass',
    'Der Antrieb der Festung steht still. Cirrus braucht einen mutigen Gast.',
    'Seilbrücke|Wolkenlift',
    'Getriebe ölen|Rotor tauschen',
    'Luftschiffhangar',
  ],
  [
    50,
    8,
    'Der schlafende Drache',
    'Nuri',
    'Lavadrache',
    'Drachenschuppe',
    'Nur der Drache weiß, wo die Sonne schläft. Nuri zeigt dir den Weg.',
    'Aschepass|Lavahöhle',
    'Kessel heizen|Eis bringen',
    'Feuerkammer',
  ],
  [
    100,
    12,
    'Das Dimensionsportal',
    'Ada',
    'Spiegelschatten',
    'Spektrallinse',
    'Adas Spiegel zeigt eine zweite Stadt hinter dem Horizont.',
    'Blauer Spiegel|Roter Spiegel',
    'Licht bündeln|Strahl teilen',
    'Prismenraum',
  ],
  [
    500,
    20,
    'Die Zeitreise',
    'Luna',
    'Zeitmonster',
    'Sternenuhr',
    'Luna hat morgen einen Brief aus der Vergangenheit erhalten.',
    'Gestern|Morgen',
    'Uhr aufziehen|Pendel anhalten',
    'Archiv der Zeit',
  ],
  [
    1000,
    30,
    'Das Hamsteruniversum',
    'Orion',
    'Galaktischer Hamster',
    'Orbitalkrone',
    'Orion braucht deine Hilfe beim Start des größten Laufrads aller Zeiten.',
    'Kometenpfad|Wurmloch',
    'Sterne ordnen|Schwerkraft lösen',
    'Kosmische Schatzkammer',
  ],
]
export const games = [
  ['Münzjagd', 200, 'Waldweg', 'Markt'],
  ['Angeln', 350, 'Mais', 'Glitzerköder'],
  ['Schatzsuche', 500, 'Sandbank', 'Ruine'],
  ['Dorfrennen', 400, 'Emma', 'Gestern'],
  ['Bergsteiger', 750, 'Grat', 'Nordwand'],
  ['Ballonfahrt', 600, 'Meer', 'Berge'],
  ['Raketenstart', 1000, 'Mond', 'Mars'],
]
export const rooms = [
  'Wohnzimmer',
  'Schlafzimmer',
  'Küche',
  'Badezimmer',
  'Hamsterzimmer',
  'Aquarium',
  'Garten',
  'Trophäenkeller',
  'Dachterrasse',
]
export const decor =
  'Sofa Sessel Bett Tisch Stuhl Regal Kommode Teppich Lampe Fernseher Kaffeemaschine Laufrad Spielball Aquarium Palme Brunnen Schrank Herd Kühlschrank Waschbecken Badewanne Fenster Bild Kamin Kaktus Bonsai Blumenkasten Uhr Bücherstapel Schreibtisch Klavier Gitarre Radio Pokal Statue Truhe Globus Teleskop Laterne Liege Hängematte Sonnenschirm Vogelhaus Teich Baum Zaun Bank Schaukel Barhocker Hocker Nachttisch Spiegel'.split(
    ' ',
  )
export const furniture = decor.flatMap((n) => [n, 'Retro-' + n])
export const shades = ['#ee8867', '#81e0c3', '#ae92f6', '#efc768', '#74b4e8', '#f589b4']
export const center = 31 * 64 + 31
export const xy = (i) => [i % 64, Math.floor(i / 64)]
export const point = (x, y) => x + y * 64
export const size = (c) => 24 + 8 * c.land
export const xp = (p) => (p.walk >= 10000 ? 3 : p.walk >= 2000 ? 2 : 1)
export const firstEgg = (c) => c.pets.eggs[0]
export function hatchLeft(c) {
  const e = firstEgg(c)
  return e ? Math.ceil(eggMeters[e.type] - e.walk) : 0
}
const rand = (n) => {
  const x = Math.sin(n * 713.38 + 31.7) * 14721
  return x - Math.floor(x)
}
const count = (n, max) => Math.floor(rand(n) * max)
export function festival(date = new Date()) {
  const m = date.getMonth() + 1,
    d = date.getDate()
  return m === 12 && d === 31
    ? 'Silvester'
    : m === 12 && d <= 26
      ? 'Weihnachtsmarkt'
      : m === 10 && d >= 24
        ? 'Halloween'
        : m === 4
          ? 'Frühlingsfest'
          : ''
}
export function upgradeWorld(c, rounds = []) {
  initLooks(c)
  if (c.design === undefined) c.design = baseDesign()
  checkDesign(c.design)
  if (c.version === 4) {
    if (c.post === undefined) {
      c.post = newPost()
      migrateRoutes(c)
    }
    return initFrontier(initUniverse(initLife(c, rounds)))
  }
  if (c.version !== 2) throw Error('Unbekannter Spielstand')
  c.plots = Object.fromEntries(
    Object.entries(c.plots).map(([k, p]) => [point(27 + (k % 10), 28 + Math.floor(k / 10)), p]),
  )
  c.version = 4
  c.land = 0
  const seed = Math.floor(Math.random() * 1e6)
  const longest = rounds.reduce((n, r) => Math.max(n, sample(r).meters), 0)
  Object.assign(c, {
    hamsters: {
      seed,
      diary: [],
      team: [],
      meal: seed % 4,
      hobby: seed % 5,
      trait: seed % 4,
      friends: [],
      last: 0,
      feed: 0,
    },
    pets: {
      eggs: [{ type: 0, walk: 0, id: 0 }],
      slots: 1,
      list: {},
      buddy: -1,
      dust: 0,
      next: 2000,
      serial: 1,
    },
    adventures: {
      active: -1,
      progress: chapters.map(() => ({ meters: 0, clears: 0, choices: [-1, -1] })),
      next: 100,
      walk: 0,
      parts: 0,
      chests: [0, 0, 0],
      relics: [],
      log: [],
      events: 0,
    },
    transport: {
      tracks: {},
      lines: [],
      automatic: true,
      loads: 0,
      goods: [0, 0, 0, 0, 0, 0],
      mode: 0,
      focus: 0,
    },
    interiors: {
      rooms: rooms.map((_, i) => ({
        12: { id: [0, 2, 17, 20, 11, 13, 44, 33, 39][i] * 2, rot: 0, color: i % 6 },
        18: { id: [9, 8, 10, 5, 12, 14, 46, 34, 41][i] * 2, rot: 0, color: 1 },
      })),
      store: [],
    },
    museum: { longest, street: 'Rekordweg', marathon: longest >= 42195, photos: [], festivals: [] },
    timeline: [],
    post: newPost(),
    watchSync: { done: [] },
    preferences: { camera: 1, quality: 2, range: 32, auto: true, calm: false, gestures: false },
    mini: { active: -1, route: 0, meters: 0, wins: games.map(() => 0), elapsed: 0, pace: 3 },
    revision: 0,
  })
  snapshot(c, Date.now())
  return initFrontier(initUniverse(initLife(c, rounds)))
}
export function townAt(c, n) {
  const plots = {},
    tracks = {}
  for (const frame of c.timeline.slice(0, n + 1))
    for (const [target, changes] of [
      [plots, frame.plots],
      [tracks, frame.tracks],
    ])
      for (const [k, v] of changes) {
        if (v === null) delete target[k]
        else target[k] = v
      }
  return { ...c, plots, transport: { ...c.transport, tracks, lines: [] }, land: c.timeline[n].land }
}
function snapshot(c, date) {
  const last = c.timeline.length ? townAt(c, c.timeline.length - 1) : null
  function diff(old = {}, next) {
    return Array.from(new Set([...Object.keys(old), ...Object.keys(next)]))
      .filter((k) => JSON.stringify(old[k]) !== JSON.stringify(next[k]))
      .map((k) => [k, next[k] !== undefined ? structuredClone(next[k]) : null])
  }
  c.timeline.push({
    date,
    land: c.land,
    meters: Math.floor(c.meters),
    plots: diff(last?.plots, c.plots),
    tracks: diff(last?.transport.tracks, c.transport.tracks),
  })
}
export function journal(c, r) {
  const s = sample(r),
    m = c.museum,
    h = c.hamsters
  remember(c, r)
  if (r.watch) wristLoot(c, r.watch.id, s.steps || 0)
  const record = s.meters > m.longest
  if (record) {
    m.longest = s.meters
    m.street = 'Rekordweg ' + Math.floor(m.longest) + ' m'
  }
  if (s.meters >= 42195 && !m.marathon) {
    m.marathon = true
    note(c, 'Eine Statue für deinen Marathon!')
  }
  for (const km of [5, 10, 25, 50, 100, 250, 500, 1000])
    if (c.meters >= km * 1000 && c.meters - s.meters < km * 1000) {
      const fest = km + ' km · Stadtjubiläum'
      if (!m.festivals.includes(fest)) {
        m.festivals.push(fest)
        note(c, fest)
      }
    }
  const fest = festival(new Date(r.date))
  if (fest && !m.festivals.includes(fest)) m.festivals.push(fest)
  h.last = Date.now()
  h.trait = s.meters >= 3000 ? 2 : s.moving < r.elapsed * 0.7 ? 3 : h.feed > h.diary.length ? 1 : 0
  h.hobby = c.mini.active >= 0 ? c.mini.active % 5 : h.hobby
  const friend = ['Emma', 'Oskar', 'Ben', 'Lina', 'Theo', 'Ada', 'Mika', 'Juri'][
    h.diary.length % Math.min(c.people, 8)
  ]
  if (friend && !h.friends.includes(friend)) h.friends.push(friend)
  const text =
    (record ? 'Rekord! ' : '') +
    Math.floor(s.meters) +
    ' m mit ' +
    (friend || 'dir') +
    '. ' +
    (r.result === 'win'
      ? 'Wir sind schneller als der Geist!'
      : fest || speech(c, Math.floor(r.date / 1000), 'end'))
  h.diary.push([r.date, text])
  m.photos.push([r.date, c.region, Math.floor(s.meters), c.weather, record ? 1 : 0])
  snapshot(c, r.date)
}
export function note(c, text) {
  const a = c.adventures
  a.events++
  a.log.unshift([a.events, Math.floor(c.meters), text])
  a.log.length = Math.min(60, a.log.length)
}
export function expedition(c) {
  const i = c.adventures.active
  if (i < 0) return null
  const chapter = chapters[i],
    p = c.adventures.progress[i],
    max = chapter[1] * 1000
  return {
    i,
    chapter,
    p,
    max,
    stage: Math.min(2, Math.floor((p.meters * 3) / max)),
    left: Math.ceil(max - p.meters),
  }
}
export function startChapter(c, i) {
  const p = c.adventures.progress[i]
  if (p.meters >= chapters[i][1] * 1000) {
    p.meters = 0
    p.choices = [-1, -1]
  }
  c.adventures.active = i
}
export function choose(c, i, j, v) {
  const p = c.adventures.progress[i]
  if (p.choices[j] !== -1) return
  p.choices[j] = v
  const key = v ? 'Forschung' : 'Gold'
  c.stock[key] += v ? 3 : 12
  note(c, chapters[i][7 + j].split('|')[v] + ' · +' + (v ? 3 : 12) + ' ' + key)
}
export function addEgg(c) {
  const p = c.pets,
    id = p.serial++,
    roll = count(c.hamsters.seed + id, 100)
  const type = [45, 73, 88, 96, 99, 100].findIndex((x) => roll < x)
  p.eggs.push({ type, walk: 0, id })
  note(c, eggNames[type] + ' · Neues Ei!')
}
function nursery(c, meters) {
  const p = c.pets
  for (const pet of Object.values(p.list)) if (pet.role || p.buddy === pet.id) pet.walk += meters
  for (const e of p.eggs.slice(0, p.slots)) {
    e.walk += meters
    if (e.walk < eggMeters[e.type] - 1e-6) continue
    const id = e.type * 6 + count(c.hamsters.seed + e.id + 43, 6)
    const rare = rand(e.id + 513 + c.hamsters.seed) < 0.07
    if (p.list[id]) {
      p.dust++
      p.list[id].rare ||= rare
    } else {
      p.list[id] = { id, walk: 0, role: 0, rare }
      if (p.buddy < 0) p.buddy = id
    }
    p.eggs.splice(p.eggs.indexOf(e), 1)
    note(c, (rare ? 'Schillernd · ' : '') + species[id] + ' geschlüpft!')
  }
}
function explore(c, d) {
  const a = c.adventures,
    x = expedition(c)
  if (x) {
    const { p, chapter, max, i } = x
    p.meters = Math.min(max, p.meters + d)
    for (let j = 0; j < 2; j++)
      if (p.choices[j] === -1 && p.meters >= ((j + 1) * max) / 3)
        choose(c, i, j, count(c.hamsters.seed + i + j + p.clears, 2))
    if (p.meters >= max - 1e-6) {
      p.meters = max
      p.clears++
      a.active = -1
      c.stock.Gold += 100
      if (!a.relics.includes(chapter[5])) a.relics.push(chapter[5])
      note(c, chapter[4] + ' besiegt · ' + chapter[5] + ' und 100 Gold!')
    }
  }
  const m = c.mini
  if (m.active >= 0) {
    const [name, max] = games[m.active]
    m.meters += d
    if (m.meters >= max - 1e-6) {
      const win = m.active !== 3 || m.elapsed <= (max * 3600) / m.pace + 1e-6
      const reward = win ? 10 + 5 * m.route : 3
      if (win) m.wins[m.active]++
      m.meters = Math.max(0, m.meters - max)
      m.elapsed = 0
      c.stock.Gold += reward
      note(
        c,
        name +
          ' · ' +
          (win
            ? ['Münzbeutel', 'Fang', 'Truhe', 'Sieg', 'Gipfel', 'Landung', 'Umlaufbahn'][m.active]
            : 'Ziel erreicht') +
          ' +' +
          reward +
          ' Gold',
      )
    }
  }
}
function find(c) {
  const a = c.adventures,
    k = a.next + c.hamsters.seed
  a.next += 100 * (1 + count(k, 3))
  if (count(k + 1, 3) === 0) {
    a.parts++
    if (a.parts === 4) {
      a.parts = 0
      const relic = [
        'Mondsplitter',
        'Efeuring',
        'Sternenkarte',
        'Goldene Nuss',
        'Drachenkralle',
        'Korallenherz',
      ][count(k + 4, 6)]
      if (!a.relics.includes(relic)) a.relics.push(relic)
      c.stock.Forschung += 12
      c.post.cave.tickets++
      note(c, 'Neue Höhlenkarte · ' + relic)
    } else note(c, 'Schatzkarte · Teil ' + a.parts + ' von 4')
  } else {
    const i = rand(k + 5) < 0.1 ? 2 : rand(k + 3) < 0.35 ? 1 : 0
    a.chests[i]++
    const gold = [5, 15, 50][i]
    c.stock.Gold += gold
    note(c, ['Holztruhe', 'Silbertruhe', 'Goldtruhe'][i] + ' · +' + gold + ' Gold')
  }
}
// Advance at exact event boundaries. A long offline packet has the same effects as short live packets.
export function progressWorld(c, meters, ms = 0) {
  const a = c.adventures,
    p = c.pets
  const snap = (v) => (Math.abs(v - Math.round(v)) < 1e-7 ? Math.round(v) : v)
  const end = snap(a.walk + meters)
  while (a.walk < end) {
    const game = c.mini.active >= 0 ? games[c.mini.active] : null
    const next = Math.min(
      end,
      a.next,
      p.next,
      (Math.floor(a.walk / 100) + 1) * 100,
      game ? snap(a.walk + game[1] - c.mini.meters) : Infinity,
      ...p.eggs.slice(0, p.slots).map((e) => snap(a.walk + eggMeters[e.type] - e.walk)),
    )
    const d = next - a.walk
    if (d <= 0) throw Error('Ungültiger Fortschritt')
    a.walk = next
    if (c.mini.active >= 0) c.mini.elapsed += (ms * d) / meters
    nursery(c, d)
    explore(c, d)
    if (next === a.next) find(c)
    if (next === p.next) {
      p.next += 2000
      addEgg(c)
    }
    if (next % 100 === 0) traffic(c)
    advancePost(c, d, note)
    progressLife(c, d, note)
    progressUniverse(c, d, note)
    progressFrontier(c, d, note)
  }
}
export function bonus(c, output) {
  if (!c.hamsters) return
  for (const worker of c.hamsters.team) output[jobs[worker.job]] += 2
  for (const p of Object.values(c.pets.list)) if (p.role) output[jobs[p.role - 1]] += xp(p)
}
export function checkWorld(c) {
  checkLooks(c)
  if (
    c.founding !== undefined &&
    (!Number.isInteger(c.founding?.step) ||
      c.founding.step < 0 ||
      c.founding.step > 5 ||
      typeof c.founding.active !== 'boolean')
  )
    throw Error('Ungültiger Questfortschritt.')
  if (c.design !== undefined) checkDesign(c.design)
  if (c.partner !== undefined) validateCard(c.partner)
  if (c.tradeRoute !== undefined) {
    const r = c.tradeRoute
    if (
      !c.partner ||
      !Number.isFinite(r?.meters) ||
      r.meters < 0 ||
      r.meters >= 500 ||
      !Number.isSafeInteger(r.deliveries) ||
      r.deliveries < 0
    )
      throw Error('Ungültige Handelsroute')
  }
  checkLife(c)
  checkUniverse(c)
  checkFrontier(c)
  const assert = (v) => {
    if (!v) throw Error('Beschädigte Welt')
  }
  const valid = (v, n) => Number.isInteger(v) && v >= 0 && v < n
  const dist = (v) => Number.isFinite(v) && v >= 0
  const a = c.adventures,
    p = c.pets,
    t = c.transport
  assert(c.post === undefined || validPost(c.post))
  assert(
    Array.isArray(t.goods) &&
      t.goods.length === 6 &&
      valid(t.mode, 6) &&
      dist(t.focus) &&
      valid(p.buddy + 1, 37),
  )
  assert(
    typeof c.museum.street === 'string' &&
      Array.isArray(c.museum.festivals) &&
      Array.isArray(c.museum.photos),
  )
  assert(Array.isArray(c.interiors.store) && Array.isArray(c.interiors.rooms) && Array.isArray(a.progress))
  assert(
    Array.isArray(p.eggs) &&
      Array.isArray(t.lines) &&
      Array.isArray(c.hamsters.team) &&
      Array.isArray(c.timeline),
  )
  assert(Object.values(c.preferences).every((v) => typeof v === 'boolean' || Number.isFinite(v)))
  assert(
    dist(a.events) &&
      dist(a.parts) &&
      a.chests.length === 3 &&
      a.chests.every(dist) &&
      dist(p.dust) &&
      dist(p.serial) &&
      dist(t.loads) &&
      dist(c.museum.longest),
  )
  assert(
    c.mini.wins.length === games.length &&
      c.mini.wins.every(dist) &&
      valid(c.mini.route, 2) &&
      dist(c.mini.elapsed) &&
      dist(c.mini.pace),
  )
  assert(
    c.interiors.store.every((o) => valid(o.id, furniture.length) && valid(o.color, 6) && valid(o.rot, 4)),
  )
  assert(c.museum.photos.every((v) => Array.isArray(v) && valid(v[1], 11) && dist(v[2])))
  assert(
    c.adventures.log.every((l) => Array.isArray(l) && dist(l[0]) && dist(l[1]) && typeof l[2] === 'string'),
  )
  assert(
    c.timeline.every(
      (v) =>
        valid(v.land, 6) &&
        dist(v.meters) &&
        Array.isArray(v.tracks) &&
        Array.isArray(v.plots) &&
        [...v.tracks, ...v.plots].every((pair) => Array.isArray(pair) && valid(+pair[0], 4096)),
    ),
  )
  assert(c.watchSync.done.every((id) => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id)))
  assert(
    valid(c.hamsters.trait, 4) &&
      valid(c.hamsters.hobby, 5) &&
      valid(c.hamsters.meal, 4) &&
      dist(c.hamsters.seed),
  )
  assert(
    valid(c.land, 6) &&
      valid(c.preferences.camera - 1, 10) &&
      valid(c.preferences.quality, 4) &&
      [20, 32, 48, 64].includes(c.preferences.range),
  )
  assert(
    dist(a.walk) &&
      Number.isSafeInteger(a.next) &&
      Number.isSafeInteger(p.next) &&
      a.next > a.walk &&
      a.next <= a.walk + 300 &&
      p.next > a.walk &&
      p.next <= a.walk + 2000 &&
      [1, 2, 3].includes(p.slots),
  )
  assert(p.eggs.every((e) => valid(e.type, 6) && dist(e.walk) && e.walk < eggMeters[e.type] && dist(e.id)))
  assert(Object.values(p.list).every((v) => valid(v.id, 36) && dist(v.walk) && valid(v.role, 7)))
  assert(
    a.progress.length === 8 &&
      a.progress.every(
        (v, i) =>
          dist(v.clears) &&
          dist(v.meters) &&
          v.meters <= chapters[i][1] * 1000 &&
          v.choices.length === 2 &&
          v.choices.every((n) => valid(n + 1, 3)),
      ),
  )
  assert(
    valid(a.active + 1, 9) &&
      valid(c.mini.active + 1, 8) &&
      dist(c.mini.meters) &&
      Array.isArray(c.mini.wins),
  )
  if (c.mini.active >= 0) assert(c.mini.meters < games[c.mini.active][1])
  assert(
    c.interiors.rooms.length === 9 &&
      c.interiors.rooms.every((room) =>
        Object.values(room).every(
          (item) => valid(item.id, furniture.length) && valid(item.color, 6) && valid(item.rot, 4),
        ),
      ),
  )
  assert(c.timeline.length && c.timeline.every((s) => Array.isArray(s.plots) && Array.isArray(s.tracks)))
  assert(
    Array.isArray(c.watchSync.done) &&
      Array.isArray(c.museum.photos) &&
      Array.isArray(a.log) &&
      Array.isArray(a.relics),
  )
  assert(
    c.hamsters.team.every((v) => valid(v.job, 6)) &&
      Array.isArray(c.hamsters.diary) &&
      Array.isArray(c.hamsters.friends),
  )
  assert(
    Object.keys(t.tracks).every((k) => valid(+k, 4096) && valid(t.tracks[k], 10)) &&
      t.goods.every(dist) &&
      t.lines.every((l) => l.path.length >= 2 && l.path.every((k) => valid(k, 4096)) && valid(l.type, 6)),
  )
}
import { speech } from './speech.js'
