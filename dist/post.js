// Each island has a three-letter story. Later visits keep paying stamps.
export const islands = [
  {
    name: 'Leuchtbucht',
    friend: 'Pia',
    pet: 11,
    length: 250,
    plant: 'Sonnenmohn',
    letters: [
      [
        'Eine Glühbirne im Schuhkarton',
        'Das Licht geht wieder! Jetzt sehen die Boote, wo der Hafen ist. Nur die Möwen denken, es wäre schon morgen.',
      ],
      [
        'Ein winziger Schlafanzug',
        'Die jüngste Möwe schläft jetzt in meiner Mütze. Morgen bringe ich ihr bei, Briefe zu tragen.',
      ],
      [
        'Flugpost für Anfänger',
        'Wir haben geübt. Dieser Brief ist der erste, den die Kleine ganz allein zurückgebracht hat!',
      ],
    ],
  },
  {
    name: 'Moosinsel',
    friend: 'Juno',
    pet: 15,
    length: 450,
    plant: 'Mondfarn',
    letters: [
      [
        'Ein Päckchen mit Sporen',
        'Dein Päckchen hat geniest. Seitdem wachsen unter meinem Schreibtisch drei leuchtende Pilze.',
      ],
      [
        'Eine sehr kleine Gießkanne',
        'Ich habe die Pilze gegossen. Jetzt leuchten sie im Takt. Einer von ihnen kann sogar Walzer!',
      ],
      [
        'Noten für drei Pilze',
        'Das erste Waldkonzert war ausverkauft. In der ersten Reihe saßen zwölf Schnecken. Sie klatschen immer noch.',
      ],
    ],
  },
  {
    name: 'Frostgipfel',
    friend: 'Lumi',
    pet: 22,
    length: 600,
    plant: 'Eisstern',
    letters: [
      [
        'Ein Schal in Überlänge',
        'Der Schal reicht vom Observatorium bis zur Tür. Im Schneesturm finde ich endlich wieder heim.',
      ],
      [
        'Eine Linse aus Bergkristall',
        'Mit der neuen Linse sehe ich ganz unten ein winziges Laufrad. Kann es sein, dass es eure ganze Stadt antreibt?',
      ],
      [
        'Eine Karte des Nachthimmels',
        'Ich habe ein neues Sternbild eingezeichnet. Es hat zwei runde Ohren und ziemlich dicke Backen.',
      ],
    ],
  },
]
export const caveNames = ['Kristallhöhle', 'Pilzgrotte', 'Polarspalte']
export function newPost() {
  return {
    route: 0,
    last: -1,
    next: -1,
    meters: 0,
    visits: [0, 0, 0],
    beds: [0, 0, 0],
    stamps: 0,
    cave: { tickets: 1, clears: 0, active: false, auto: false, pos: 14, mask: 0, energy: 0, meters: 0 },
  }
}
const width = 13,
  height = 9
export const steps = [-width, 1, width, -1]
const layouts = new Map()
// Reconstruct the same cavern after a reload without persisting an editable grid.
export function layout(level) {
  const key = level % 97
  if (layouts.has(key)) return layouts.get(key)
  let seed = 2137 + key * 617
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tiles = new Set([14]),
    stack = [14]
  while (stack.length) {
    const pos = stack.at(-1)
    const options = steps.filter((d) => {
      const n = pos + 2 * d
      return (
        n > width &&
        n < width * (height - 1) &&
        Math.abs((n % width) - (pos % width)) <= 2 &&
        n % width > 0 &&
        n % width < width - 1 &&
        !tiles.has(n)
      )
    })
    if (!options.length) {
      stack.pop()
      continue
    }
    const d = options[Math.floor(random() * options.length)]
    tiles.add(pos + d)
    tiles.add(pos + 2 * d)
    stack.push(pos + 2 * d)
  }
  const odd = [...tiles].filter((n) => (n % width) % 2 && Math.floor(n / width) % 2)
  const result = { tiles, gems: [odd[5], odd[11], odd[17]], exit: odd.at(-1) }
  layouts.set(key, result)
  return result
}
export function enterCave(p) {
  const q = p.cave
  if (!q.tickets || q.active) return false
  q.tickets--
  Object.assign(q, { active: true, pos: 14, mask: 0 })
  return true
}
export function trail(q, goal) {
  const { tiles, gems, exit } = layout(q.clears)
  const queue = [[q.pos]],
    seen = new Set([q.pos])
  for (const path of queue) {
    const at = path.at(-1),
      i = gems.indexOf(at)
    if (goal !== undefined ? at === goal : q.mask === 7 ? at === exit : i >= 0 && !(q.mask & (1 << i)))
      return path.slice(1)
    for (const d of steps)
      if (tiles.has(at + d) && !seen.has(at + d)) {
        seen.add(at + d)
        queue.push([...path, at + d])
      }
  }
  return []
}
export function moveCave(c, to) {
  const p = c.post,
    q = p.cave,
    { tiles, gems, exit } = layout(q.clears)
  if (!q.active || !q.energy || !tiles.has(to) || !steps.includes(to - q.pos)) return false
  q.pos = to
  q.energy--
  const gem = gems.indexOf(to)
  if (gem >= 0) q.mask |= 1 << gem
  if (q.mask === 7 && to === exit) {
    q.active = false
    q.clears++
    q.pos = 14
    q.mask = 0
    p.stamps += 2
    c.stock.Forschung += 15
  }
  return true
}
export function navigate(c, goal) {
  const q = c.post.cave
  while (q.active && q.energy) {
    const path = trail(q, goal)
    if (!path.length) break
    for (const n of path) if (!moveCave(c, n)) return
    if (goal !== undefined) break
  }
}
export function plant(p, i) {
  const price = p.beds[i] + 1
  if (!p.visits[i] || price > 3 || price > p.stamps) return false
  p.stamps -= price
  p.beds[i]++
  return true
}
export function advancePost(c, d, note) {
  const p = c.post,
    q = p.cave
  p.meters += d
  while (p.meters + 1e-7 >= islands[p.route].length) {
    const i = p.route,
      island = islands[i]
    p.meters = Math.max(0, p.meters - island.length)
    p.last = i * 3 + (p.visits[i] % 3)
    p.visits[i]++
    p.stamps += i + 1
    c.stock.Gold += 5 * (i + 1)
    p.route = p.next < 0 ? (i + 1) % 3 : p.next
    note(c, 'Sternenpost · ' + island.friend + ' schreibt zurück! +' + (i + 1) + (i ? ' Marken' : ' Marke'))
  }
  q.meters += d
  const energy = Math.floor((q.meters + 1e-7) / 10)
  q.meters = Math.max(0, q.meters - energy * 10)
  q.energy = Math.min(120, q.energy + energy)
  if (q.active && q.auto && energy) {
    navigate(c)
    if (!q.active) note(c, 'Höhlenschatz · +2 Marken und 15 Forschung')
  }
}
export function validPost(p) {
  const int = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max
  const partial = (v, n) => Number.isFinite(v) && v >= 0 && v < n
  const trio = (a, max) => Array.isArray(a) && a.length === 3 && a.every((n) => int(n, max))
  const q = p?.cave
  return (
    !!q &&
    Number.isInteger(p.last) &&
    p.last >= -1 &&
    p.last <= 8 &&
    int(p.route, 2) &&
    Number.isInteger(p.next) &&
    p.next >= -1 &&
    p.next <= 2 &&
    partial(p.meters, islands[p.route].length) &&
    trio(p.visits) &&
    trio(p.beds, 3) &&
    int(p.stamps) &&
    int(q.tickets) &&
    int(q.clears) &&
    typeof q.active === 'boolean' &&
    typeof q.auto === 'boolean' &&
    layout(q.clears).tiles.has(q.pos) &&
    int(q.mask, 7) &&
    int(q.energy, 120) &&
    partial(q.meters, 10)
  )
}
