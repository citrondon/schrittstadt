import { sample } from './game.js'

export const ages = [
  [0, 'Steinzeit', 'Feuerkreis'],
  [25, 'Antike', 'Säulenforum'],
  [50, 'Mittelalter', 'Burgfried'],
  [100, 'Industrie', 'Dampfwerk'],
  [250, 'Moderne', 'Fernsehturm'],
  [500, 'Zukunft', 'Schwebebahn'],
  [1000, 'Sternenzeitalter', 'Orbitalhafen'],
]
export const ageAt = (c) => ages.findLastIndex(([km]) => km * 1000 <= c.meters)
export const era = (c) => (c.life.era < 0 ? ageAt(c) : c.life.era)
export const trades = ['Holz', 'Nahrung', 'Stein', 'Forschung', 'Gold', 'Energie']
export const biomes = ['Zedernwald', 'Mangroven', 'Basaltklippen', 'Eisfjord', 'Dünen', 'Donnerberge']
export const gifts = ['Bernstein', 'Sternkern', 'Fossil', 'Mondglas']
export const firms = ['Pfotenatlas', 'Backentaschen-Bistro', 'Speichenwerk', 'Kissenkurier']
export const callings = ['Kartograf', 'Chefkoch', 'Ingenieur', 'Traumforscher']
const names = [
  'Emma',
  'Oskar',
  'Ben',
  'Lina',
  'Theo',
  'Ada',
  'Mika',
  'Juri',
  'Alva',
  'Elif',
  'Toni',
  'Kian',
  'Lio',
  'Ari',
  'Rosa',
  'Yara',
  'Luca',
  'Oda',
  'Mara',
  'Sami',
  'Ines',
  'Leon',
  'Pia',
  'Nils',
]
const surnames = [
  'Moos',
  'West',
  'Schnee',
  'Linde',
  'Berg',
  'Sommer',
  'Fink',
  'Stern',
  'Meer',
  'Nacht',
  'Gold',
  'Winter',
]
const dayKey = (now) => new Date(now).toLocaleDateString('sv-SE')
const seedFor = (seed, n) => {
  let x = seed ^ Math.imul(n + 1, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
export function place(c, id) {
  const watch = id < 0,
    k = seedFor(c.hamsters.seed, id)
  const stem = watch
    ? (c.frontier?.news.volcanoes.includes(id) ? 'Feuerinsel ' : 'Sternriff ') + -id
    : [
        'Wind',
        'Moos',
        'Kupfer',
        'Frost',
        'Abend',
        'Perl',
        'Korallen',
        'Wolken',
        'Mond',
        'Sonnen',
        'Birken',
        'Eis',
      ][(k >>> 7) % 12] +
      ['hain', 'bucht', 'fels', 'kap', 'holm', 'strand', 'grund', 'spitze', 'aue', 'hafen'][(k >>> 18) % 10]
  const name = watch ? stem : stem + ' ' + (id + 1)
  return {
    id,
    name,
    kind: k % 6,
    seed: k,
    distance: 250 + 50 * ((k >>> 10) % 8),
    secret: [
      'ein versunkenes Archiv',
      'eine singende Quelle',
      'ein Nest aus Goldfäden',
      'eine schlafende Sternwarte',
      'ein Mammutskelett',
      'ein verlassenes Luftschiff',
    ][(k >>> 13) % 6],
  }
}
export function known(c, id) {
  return Number.isSafeInteger(id) && (id < 0 ? c.life.reefs.includes(id) : id <= Math.floor(c.meters / 1000))
}
export function headline(c, section, text) {
  const news = c.life.paper[0].stories
  news.unshift([section, text])
  if (news.length > 40) news.pop()
}
function memory(c, text) {
  const h = c.life.mind
  h.memories.unshift([c.life.day, Math.floor(c.meters), text])
  if (h.memories.length > 60) h.memories.pop()
}
function biography(c, p, text) {
  p.story.push([Math.floor(c.meters), text])
}
export const pname = (c, id) => c.life.folk[id]?.name || 'Gast'
function addResident(c, parents = []) {
  const l = c.life,
    i = l.folk.length
  const name =
    names[i % names.length] +
    (i < 8
      ? ''
      : ' ' + surnames[Math.floor(i / 24) % surnames.length] + (i >= 288 ? ' ' + Math.floor(i / 288) : ''))
  const p = {
    name,
    job: i % 8,
    home: i,
    partner: -1,
    parents,
    children: [],
    friends: [],
    born: Math.floor(c.meters),
    story: [],
  }
  biography(
    c,
    p,
    parents.length
      ? 'Geboren in Schrittstadt. Eltern sind ' + parents.map((n) => pname(c, n)).join(' und ') + '.'
      : 'In Schrittstadt eingezogen.',
  )
  l.folk.push(p)
  if (parents.length) {
    p.home = l.folk[parents[0]].home
    for (const id of parents) {
      l.folk[id].children.push(i)
      biography(c, l.folk[id], name + ' ist zur Welt gekommen.')
    }
    headline(c, 'Familie', parents.map((n) => pname(c, n)).join(' und ') + ' begrüßen ' + name + '.')
  }
}
export function syncFolk(c, initial = false) {
  if (!c.life) return
  const l = c.life
  if (!Number.isSafeInteger(c.people) || c.people < 0 || c.people > 100000)
    throw Error('Ungültige Einwohnerzahl')
  while (l.folk.length < c.people) {
    const pair = !initial && l.folk.find((p, i) => p.partner > i && p.children.length === 0)
    addResident(c, pair ? [l.folk.indexOf(pair), pair.partner] : [])
    if (!initial && !pair)
      headline(c, 'Nachbarschaft', l.folk.at(-1).name + ' hat die Umzugskisten ausgepackt.')
  }
}
export const young = (c, p) => !!p.parents.length && c.meters - p.born < 5000
function socialize(c, turn) {
  const l = c.life,
    folk = l.folk
  if (folk.length < 2) return
  const i = (turn - 1) % folk.length,
    p = folk[i]
  const j = (i + 1) % folk.length,
    q = folk[j]
  if (!p.friends.includes(j)) {
    p.friends.push(j)
    q.friends.push(i)
    biography(c, p, 'Am Dorfplatz mit ' + q.name + ' angefreundet.')
    biography(c, q, 'Am Dorfplatz mit ' + p.name + ' angefreundet.')
  }
  const kin = (v, k) => [k, ...v.parents, ...v.parents.flatMap((id) => folk[id].parents)]
  const match = (v, k, n) =>
    n !== k &&
    folk[n].partner < 0 &&
    !young(c, folk[n]) &&
    !kin(v, k).some((id) => kin(folk[n], n).includes(id))
  const a = folk.findIndex((v, k) => v.partner < 0 && !young(c, v) && v.friends.some((n) => match(v, k, n)))
  if (a >= 0 && turn % 2 === 0) {
    const u = folk[a],
      b = u.friends.find((n) => match(u, a, n)),
      v = folk[b]
    u.partner = b
    v.partner = a
    v.home = u.home
    biography(c, u, 'In ' + v.name + ' verliebt. Wir wohnen jetzt zusammen.')
    biography(c, v, 'Mit ' + u.name + ' zusammengezogen.')
    headline(c, 'Herzblatt', u.name + ' und ' + v.name + ' haben sich verliebt und teilen jetzt ein Zuhause.')
  } else if (turn % 3 === 0 && p.partner < 0 && !young(c, p)) {
    p.home = (p.home + 1) % folk.length
    biography(c, p, 'In Wohnung ' + (p.home + 1) + ' umgezogen.')
    headline(
      c,
      'Stadtleben',
      p.name + ' zieht in Wohnung ' + (p.home + 1) + '. ' + q.name + ' hilft beim Tragen.',
    )
  } else if (turn % 5 === 0)
    headline(c, 'Kultur', p.name + ' und ' + q.name + ' organisieren einen Flohmarkt auf dem Dorfplatz.')
}
const ventures = [
  [
    'Eine Möwe hat unseren Kompass geklaut. Ich habe sie als Lotsin eingestellt.',
    'Der erste Atlas ist gedruckt. Auf Seite drei liegt eine echte Muschel.',
    'Wir vermessen jetzt auch die Schattenseite des Mondes.',
  ],
  [
    'Ich habe das Rezept verdoppelt. Jetzt müssen wir die Tür verbreitern.',
    'Unsere erste Filiale hat aufgemacht. Heute gibt es Törtchen in Radform.',
    'Die Raumstation bestellt jetzt jeden Mittwoch Apfelkuchen.',
  ],
  [
    'Die Werkstatt hat eine Probefahrt gemacht. Das Rad ist ohne uns losgefahren.',
    'Wir haben die erste lautlose Achse ausgeliefert. Endlich hört man die Grillen wieder.',
    'Unser Motor treibt jetzt eine ganze Wolkenfähre an.',
  ],
  [
    'Wir testen fünf Kissen. Ich nehme das sehr ernst und schlafe länger.',
    'Das erste Schlafabteil der Nachtbahn ist eingerichtet.',
    'Die Sternwarte hat unsere Decken bestellt. Die Nachtschicht ist begeistert.',
  ],
]
function company(c) {
  const h = c.life.mind
  const fav = h.scores.indexOf(Math.max(...h.scores))
  const kind = [0, 1, 2, 3].map((v) => (v + fav) % 4).find((k) => !h.business.some((b) => b.kind === k))
  if (kind === undefined) return
  h.business.push({ kind, sales: 0 })
  memory(c, 'Ich habe „' + firms[kind] + '“ gegründet. Mein erster Kunde war ' + pname(c, 0) + '.')
  headline(
    c,
    'Wirtschaft',
    c.name + ' eröffnet „' + firms[kind] + '“. Die erste Rechnung wurde mit Kernen bezahlt.',
  )
}
export function growDay(c, now = Date.now()) {
  const l = c.life,
    day = dayKey(now)
  if (day <= l.day) return false
  const elapsed = l.day ? Math.round((Date.parse(day) - Date.parse(l.day)) / 86400000) : 0
  l.day = day
  l.paper.unshift({ day, stories: [] })
  if (l.paper.length > 30) l.paper.pop()
  const id = seedFor(c.hamsters.seed, Math.floor(Date.parse(day) / 86400000)) % Math.max(1, c.people)
  headline(
    c,
    'Guten Morgen',
    pname(c, id) +
      ' ' +
      [
        'öffnet heute das Straßencafé.',
        'hat ein kleines Konzert angekündigt.',
        'liest am Brunnen aus dem Stadtarchiv vor.',
        'verteilt frische Brötchen.',
        'hat ein Drachenfest vorbereitet.',
      ][id % 5],
  )
  if (elapsed) {
    const tale = [
      'Ich habe eine Karte unter dem Teppich gefunden. Sie zeigt den Kühlschrank.',
      'Die Nachbarn haben meine Kernwaffeln probiert. Das Rezept bleibt geheim.',
      'Mein neues Laufrad hat jetzt eine Klingel. Alle sind begeistert. Fast alle.',
      'Ich habe das Rathaus mit Kissen ausgestattet. Die Sitzung dauert noch.',
    ][personality(c)]
    memory(c, (elapsed > 1 ? 'In den letzten ' + elapsed + ' Tagen war einiges los. ' : '') + tale)
    headline(c, 'Hamsterpost', c.name + ' berichtet „' + tale + '“')
    if (!l.mind.business.length) company(c)
  }
  return true
}
export function initLife(c, rounds = [], now = Date.now()) {
  if (c.life !== undefined) return c
  c.life = {
    day: '',
    paper: [],
    folk: [],
    era: -1,
    projects: Array(7).fill(0),
    walk: 0,
    port: 0,
    reefs: [],
    outposts: [],
    trip: null,
    mind: {
      scores: [1, 1, 1, 1],
      memories: [],
      business: [],
      rounds: 0,
      best: 0,
      last: 0,
      gifts: [0, 0, 0, 0],
      talk: -1,
    },
  }
  const h = c.life.mind
  h.scores[c.hamsters.trait]++
  syncFolk(c, true)
  growDay(c, now)
  for (const r of rounds) {
    const d = Math.floor(sample(r).meters)
    if (d > 0) {
      h.rounds++
      h.best = Math.max(h.best, d)
      h.last = d
    }
  }
  memory(
    c,
    h.rounds
      ? 'Ich erinnere mich an unsere ' + h.rounds + ' Runden. Unser Rekord liegt bei ' + h.best + ' m.'
      : 'Ich habe schon mal eine Karte für uns gezeichnet. Unser erstes Ziel ist ' + place(c, 0).name + '.',
  )
  return c
}
export function personality(c) {
  const s = c.life.mind.scores
  return s.indexOf(Math.max(...s))
}
export function counsel(c, kind) {
  const h = c.life.mind,
    turn = Math.floor(c.life.walk / 250)
  if (h.talk === turn || ![0, 1, 2, 3].includes(kind)) return false
  h.talk = turn
  h.scores[kind] += 3
  memory(
    c,
    [
      'Ich will die nächste Insel mit dir kartieren.',
      'Heute probiere ich ein Rezept mit Apfelchips.',
      'Die Werkstatt bekommt ein zweites Rad.',
      'Die besten Ideen kommen beim Ausruhen.',
    ][kind],
  )
  return true
}
export function remember(c, r) {
  const s = sample(r),
    d = Math.floor(s.meters),
    h = c.life.mind
  if (!d) return
  h.rounds++
  const better = d > h.best,
    delta = d - h.last
  h.scores[r.watch ? 0 : s.moving < r.elapsed * 0.7 ? 3 : d >= 2000 ? 2 : 1]++
  const text =
    better && h.best
      ? 'Persönlicher Rekord! ' + d + ' m, das sind ' + (d - h.best) + ' m mehr als unser alter Rekord.'
      : h.last
        ? 'Runde ' +
          h.rounds +
          ' · ' +
          d +
          ' m. ' +
          (delta === 0
            ? 'Genau wie letztes Mal!'
            : Math.abs(delta) + ' m ' + (delta > 0 ? 'mehr' : 'weniger') + ' als letztes Mal.')
        : 'Unsere erste Runde über ' + d + ' m kommt ins Album.'
  h.last = d
  h.best = Math.max(h.best, d)
  memory(c, text)
  headline(c, 'Sport', text)
}
export function wristLoot(c, id, steps, previous = 0) {
  const l = c.life,
    h = l.mind,
    base = parseInt(id.slice(0, 6), 16)
  if (!/^[a-f0-9]{32}$/.test(id) || !Number.isSafeInteger(steps) || steps < 0 || steps > 5000000) return
  const first = Math.floor(previous / 100) + 1,
    end = Math.floor(steps / 100)
  if (first > end) return
  let last = ''
  const reefs = new Set(l.reefs)
  for (let n = first; n <= end; n++) {
    if (n % 5 === 0) {
      const k = -(1 + ((base + n / 5) % 999983))
      if (!reefs.has(k)) {
        reefs.add(k)
        l.reefs.unshift(k)
      }
      last = place(c, k).name
    } else {
      const k = (base + n) % 4
      h.gifts[k]++
      last = gifts[k]
      c.stock[['Gold', 'Forschung', 'Stein', 'Holz'][k]] += 2
    }
  }
  const text = 'Von der Uhr mitgebracht · ' + (end - first + 1) + ' Funde. Zuletzt ' + last + '.'
  memory(c, text)
  headline(c, 'Reisepost', text)
}
export function embark(c, id, team) {
  const l = c.life
  if (
    l.trip ||
    !known(c, id) ||
    l.outposts.some((p) => p.id === id) ||
    team.length < 1 ||
    team.length > 3 ||
    new Set(team).size !== team.length ||
    team.some((n) => !l.folk[n] || young(c, l.folk[n]) || c.frontier?.sea.trip?.crew.includes(n))
  )
    return false
  const island = place(c, id)
  l.trip = { id, team: [...team], left: island.distance, total: island.distance }
  for (const n of team) biography(c, l.folk[n], 'Zur Expedition nach ' + island.name + ' aufgebrochen.')
  headline(c, 'Expedition', team.map((n) => pname(c, n)).join(', ') + ' unterwegs nach ' + island.name + '.')
  return true
}
export function route(c, id) {
  const p = c.life.outposts.find((p) => p.id === id)
  if (!p || p.trading || c.stock.Holz < 5) return false
  p.trading = true
  p.since = c.life.walk
  c.stock.Holz -= 5
  headline(c, 'Handel', 'Neue Handelsroute von ' + place(c, id).name + ' zur Heimatstadt.')
  return true
}
export function progressLife(c, d, note) {
  const l = c.life,
    h = l.mind,
    old = l.walk
  const snap = (n) => (Math.abs(n - Math.round(n)) < 1e-7 ? Math.round(n) : n)
  l.walk = snap(old + d)
  const a = l.era < 0 ? ages.findLastIndex(([km]) => km * 1000 < c.meters) : l.era
  const active = Math.max(0, a)
  const before = l.projects[active]
  l.projects[active] = Math.min(1000, snap(before + d))
  if (before < 1000 && l.projects[active] === 1000) {
    headline(c, 'Baukunst', ages[active][2] + ' vollendet.')
    note(c, ages[active][2] + ' fertig!')
  }
  const trip = l.trip
  if (trip) {
    trip.left = snap(trip.left - d)
    if (trip.left <= 0) {
      const island = place(c, trip.id)
      l.outposts.push({ id: trip.id, team: trip.team, trading: false, loads: 0 })
      l.trip = null
      for (const n of trip.team) biography(c, l.folk[n], 'Siedlung ' + island.name + ' mitgegründet.')
      headline(
        c,
        'Titelseite',
        island.name +
          ' besiedelt! Das Team fand ' +
          island.secret +
          '. ' +
          c.name +
          ' ernennt sich zum Gouverneur.',
      )
      memory(c, 'In ' + island.name + ' bin ich jetzt Gouverneur. Mein Schreibtisch ist eine Kokosnuss.')
      note(c, 'Neue Siedlung · ' + island.name)
    }
  }
  if (Math.floor(old / 500) < Math.floor(l.walk / 500)) {
    const turn = Math.floor(l.walk / 500)
    for (const p of l.folk)
      if (p.parents.length && !p.graduated && !young(c, p)) {
        p.graduated = true
        biography(c, p, 'Die Ausbildung abgeschlossen und den ersten Arbeitstag gefeiert.')
        headline(c, 'Nachbarschaft', p.name + ' beginnt heute im ersten eigenen Beruf.')
      }
    socialize(c, turn)
    if ([1, 5, 15, 40].includes(turn)) company(c)
    for (const b of h.business) {
      b.sales++
      c.stock[trades[b.kind]] += 2
      const milestone = [2, 6, 20].indexOf(b.sales)
      if (milestone >= 0) {
        const story = ventures[b.kind][milestone]
        memory(c, story)
        headline(c, firms[b.kind], story)
      }
    }
  }
  for (const p of l.outposts)
    if (p.trading && snap(l.walk - p.since) >= (p.loads + 1) * 500) {
      p.loads++
      const island = place(c, p.id),
        resource = trades[island.kind]
      c.stock[resource] += p.team.length + 2
      if (p.loads === 1 || p.loads % 10 === 0)
        headline(
          c,
          'Hafenblatt',
          'Lieferung ' +
            p.loads +
            ' aus ' +
            island.name +
            ' ist da. Die Stadt erhält ' +
            (p.team.length + 2) +
            ' ' +
            resource +
            '.',
        )
    }
}
export function checkLife(c) {
  const l = c.life
  if (l === undefined) return
  const h = l.mind,
    n = (x, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max,
    dist = (x, max = Number.MAX_SAFE_INTEGER) => Number.isFinite(x) && x >= 0 && x <= max,
    list = (a, test) => Array.isArray(a) && a.every(test),
    string = (s) => typeof s === 'string',
    date = (s) => string(s) && /^\d{4}-\d{2}-\d{2}$/.test(s),
    linked = (i) => n(i, c.people - 1),
    crew = (a) => list(a, linked) && a.length > 0 && a.length <= 3 && new Set(a).size === a.length
  const ok =
    date(l.day) &&
    list(
      l.paper,
      (p) =>
        date(p.day) &&
        p.stories.length > 0 &&
        list(p.stories, (row) => list(row, string) && row.length === 2),
    ) &&
    l.paper[0]?.day === l.day &&
    list(
      l.folk,
      (p) =>
        string(p.name) &&
        n(p.job, 7) &&
        n(p.home) &&
        (p.partner === -1 || linked(p.partner)) &&
        list(p.parents, linked) &&
        list(p.friends, linked) &&
        list(p.children, linked) &&
        dist(p.born) &&
        list(p.story, (r) => Array.isArray(r) && dist(r[0]) && string(r[1])),
    ) &&
    l.folk.length === c.people &&
    (l.era === -1 || n(l.era, ageAt(c))) &&
    list(l.projects, (v) => dist(v, 1000)) &&
    l.projects.length === 7 &&
    dist(l.walk) &&
    list(l.reefs, (k) => Number.isSafeInteger(k) && k < 0 && k >= -999983) &&
    known(c, l.port) &&
    new Set(l.outposts.map((p) => p.id)).size === l.outposts.length &&
    list(
      l.outposts,
      (p) =>
        known(c, p.id) &&
        crew(p.team) &&
        typeof p.trading === 'boolean' &&
        (!p.trading || dist(p.since, l.walk)) &&
        n(p.loads),
    ) &&
    (l.trip === null ||
      (known(c, l.trip.id) &&
        crew(l.trip.team) &&
        dist(l.trip.left, l.trip.total) &&
        l.trip.total === place(c, l.trip.id).distance &&
        l.trip.left > 0)) &&
    list(h.scores, (v) => n(v)) &&
    h.scores.length === 4 &&
    list(h.gifts, (v) => n(v)) &&
    h.gifts.length === 4 &&
    list(h.memories, (r) => Array.isArray(r) && date(r[0]) && dist(r[1]) && string(r[2])) &&
    list(h.business, (b) => n(b.kind, 3) && n(b.sales)) &&
    n(h.rounds) &&
    n(h.last) &&
    n(h.best) &&
    (h.talk === -1 || n(h.talk))
  if (ok)
    for (const [i, p] of l.folk.entries()) {
      if (
        p.partner === i ||
        (p.partner >= 0 && l.folk[p.partner].partner !== i) ||
        p.parents.some((n) => n >= i || !l.folk[n].children.includes(i)) ||
        p.friends.some((n) => n === i || !l.folk[n].friends.includes(i)) ||
        p.children.some((n) => n <= i || !l.folk[n].parents.includes(i))
      )
        throw Error('Ungültige Familienbeziehung')
    }
  if (!ok) throw Error('Beschädigtes Stadtleben')
}
