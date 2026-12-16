import { pen } from './atlas.js'
import { citizen } from './livingArt.js'
import { dragonRank, element, elements, countries, seas } from './frontier.js'

const ink = '#1c1a3e',
  cream = '#fff0c8',
  gold = '#ffd46b',
  tau = Math.PI * 2
const gradient = (g, colors) => {
  const fill = g.createLinearGradient(0, 0, 0, g.canvas.height)
  colors.forEach((v, i) => fill.addColorStop(i / (colors.length - 1), v))
  g.fillStyle = fill
  g.fillRect(0, 0, g.canvas.width, g.canvas.height)
}
function disk(r, x, y, size, color) {
  for (let j = -size; j <= size; j++) {
    const a = Math.round(Math.sqrt(size * size - j * j))
    r(x - a, y + j, 2 * a + 1, 1, color)
  }
}
function cloud(r, x, y, col) {
  r(x, y, 49, 4, col)
  r(x + 6, y - 5, 33, 7, col)
  r(x + 16, y - 10, 15, 7, col)
}
function label(g, x, y, text, size, color = cream) {
  g.fillStyle = color
  g.textAlign = 'center'
  g.font = size + 'px Jersey,monospace'
  g.fillText(text, x, y)
}
export function dragon(g, x, y, t, rank, k, scale = 1, rider = false) {
  const r = pen(g),
    color = elements[k][2],
    shade = ['#237469', '#aa3956', '#3b58a3'][k],
    shine = ['#cef779', '#ffce63', '#9ffff5'][k]
  g.save()
  g.translate(Math.round(x), Math.round(y + Math.sin(t * 2) * 2))
  g.scale(scale, scale)
  if (!rank) {
    for (let j = -13; j <= 12; j++) {
      const a = 3 + Math.round(7 * Math.sqrt(1 - (j / 14) ** 2) + j * 0.16)
      r(-a, j, 2 * a, 1, ink)
      r(-a + 1, j, 2 * a - 2, 1, j > 8 ? shade : color)
    }
    for (const [a, b] of [
      [-5, -8],
      [3, -4],
      [-6, 4],
      [4, 6],
    ]) {
      r(a, b, 4, 3, shine)
      r(a + 1, b - 1, 2, 5, shine)
    }
    r(-4, -10, 3, 2, cream)
    r(-13, 10, 26, 4, '#a55949')
    r(-16, 9, 10, 3, gold)
    r(5, 9, 11, 3, gold)
    g.restore()
    return
  }
  const wing = (dir, back) => {
    for (let i = 0; i < 26; i++) {
      const h = rank < 2 ? 0.36 : 0.75 + Math.sin(t * 4 + dir * 0.4) * 0.42
      const a = i / 25,
        u = -5 - i + dir * 6,
        v = -7 - (12 + 13 * a + Math.sin(a * 3) * 6) * h
      const base = -5 - a * 5 + Math.sin(a * Math.PI * 3) * 3
      r(u, v, 2, Math.max(1, base - v), back ? shade : color)
      r(u, v, 2, 2, back ? ink : shine)
      if (i % 8 === 0) r(u, v + 1, 1, Math.max(1, base - v), shade)
    }
  }
  for (let i = 0; i < 28; i++) {
    const h = Math.round(7 - i * 0.2),
      v = Math.sin(t * 3 + i * 0.16) * i * 0.25 + 2
    r(-9 - i, v, 2, h, shade)
    r(-9 - i, v, 2, Math.max(1, h - 2), color)
    if (i % 5 === 0) r(-9 - i, v - 2, 2, 3, shine)
  }
  wing(1, true)
  for (const a of [-1, 1]) {
    const h = rank > 1 ? 2 : 0
    r(a * 9 - 4, 5, 6, 9 - h, shade)
    r(a * 9 - 3, 11 - h, 8, 4, ink)
    r(a * 9 + 2, 11 - h, 4, 2, cream)
  }
  r(-16, -6, 32, 14, ink)
  r(-13, -10, 26, 21, ink)
  r(-15, -5, 31, 12, color)
  r(-12, -9, 24, 18, color)
  r(-9, 6, 20, 4, shine)
  r(5, -3, 9, 11, shine)
  r(10, -16, 11, 18, shade)
  r(12, -15, 10, 16, color)
  r(16, -9, 6, 11, shine)
  for (let i = 0; i < 4; i++) {
    r(7 - i, -17 + i * 4, 5, 3, gold)
    r(9 - i, -19 + i * 4, 4, 3, shine)
  }
  r(11, -23, 18, 15, ink)
  r(14, -25, 12, 16, ink)
  r(13, -22, 15, 13, color)
  r(15, -24, 10, 6, color)
  r(23, -17, 13, 9, ink)
  r(23, -16, 12, 6, color)
  r(20, -10, 14, 2, shine)
  r(31, -16, 2, 2, ink)
  r(21, -21, 5, 6, cream)
  r(23, -20, 3, t % 4 > 0.16 ? 5 : 1, ink)
  r(24, -20, 1, 1, cream)
  r(15, -27, 4, 5, gold)
  r(13, -30, 3, 5, cream)
  r(10, -31, 4, 3, cream)
  r(12, -19, 7, 3, shine)
  r(8, -21, 7, 4, color)
  if (rank === 4) {
    for (let i = 0; i < 3; i++) {
      r(17 + i * 4, -29, 2, 5, gold)
      r(17 + i * 4, -31, 2, 2, cream)
    }
    r(17, -26, 10, 3, gold)
    for (let i = 0; i < 13; i++) {
      const a = i * 0.9 + t * 0.48,
        b = 40 * Math.cos(a),
        d = -6 + Math.sin(a) * 31
      r(b, d, 3, 1, gold)
      r(b + 1, d - 1, 1, 3, cream)
    }
  }
  if (rider) {
    r(-7, -12, 16, 5, '#983c52')
    citizen(g, 2, 2, -10, 0)
  }
  wing(-1, false)
  g.restore()
}
export function flight(g, c, t, preview = false) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g),
    rank = preview ? dragonRank(c) : Math.max(3, dragonRank(c)),
    e = element(c),
    m = c.meters
  const flying = rank >= 2
  gradient(g, rank === 4 ? ['#171d50', '#774d9e', '#e68b9a'] : ['#475caa', '#ec9497', '#ffdb95'])
  for (let i = 0; i < 90; i++) r((i * 97) % w, (i * i * 31) % (h * 0.62), 1, 1, '#ffecb4')
  disk(r, w * 0.77, h * 0.36, Math.floor(h * 0.137), '#ffedab')
  for (let j = 0; j < 12; j++)
    cloud(
      r,
      ((((j * 91 - t * 3 - m * 0.1) % (w + 70)) + w + 70) % (w + 70)) - 55,
      h * (0.12 + (j % 5) * 0.084),
      '#ffd7bc88',
    )
  for (let j = 0; j < 3; j++) {
    const col = ['#84679e', '#554a88', '#323361'][j]
    for (let i = 0; i < w; i += 2) {
      const u = i + m * (0.08 + j * 0.22),
        height = h * (0.57 + j * 0.14 - 0.08 * Math.cos(u * 0.035 + 3 * j) - 0.035 * Math.sin(u * 0.083))
      r(i, height, 2, h - height, col)
      if (j === 2 && i % 8 === 0) {
        r(i, height - 11, 4, 12, col)
        r(i - 2, height - 6, 8, 6, col)
      }
    }
  }
  for (let j = 0; j < 6; j++) {
    const x = ((((j * 123 - m * 0.15) % (w + 140)) + w + 140) % (w + 140)) - 50,
      y = h * 0.7 + Math.sin(j) * h * 0.14
    r(x - 17, y, 35, 10, '#473966')
    for (const a of [-13, 0, 13]) {
      const v = y - 17 + (a ? 8 : 0)
      r(x + a - 4, v, 9, y + 8 - v, '#473966')
      for (let k = 0; k < 6; k++) r(x + a - k, v - 6 + k, 2 * k + 1, 1, '#473966')
      r(x + a - 1, v + 2, 2, 4, gold)
    }
  }
  const size = Math.min(w / 181, h / 93) * (rank === 1 ? 0.69 : 1)
  if (!flying) {
    const y = h * 0.7
    r(0, y, w, h - y, '#493764')
    r(0, y, w, 4, '#ab6a87')
    for (let j = 0; j < 40; j++) r((j * 37) % w, y + 5 + ((j * 11) % (h * 0.3)), 8, 2, '#72527b')
  }
  dragon(
    g,
    w * 0.5,
    h * (flying ? 0.61 : 0.7) - (!flying ? size * 14 : 0),
    t,
    rank,
    e,
    size,
    !preview && rank >= 3,
  )
}
function critter(g, k, x, y, t, s = 1) {
  const r = pen(g),
    col = [
      '#ffab5d',
      '#fc6a78',
      '#ffe166',
      '#e59dec',
      '#71e6e2',
      '#f6d2c3',
      '#91daeb',
      '#ae86f0',
      '#66dbbf',
      '#78a8ff',
      '#73ebde',
      '#fcc465',
    ][k]
  g.save()
  g.translate(Math.round(x), Math.round(y + Math.sin(t * 2 + k) * 2))
  g.scale(s, s)
  if (k === 3 || k === 7) {
    disk(r, 0, 0, 7, col)
    r(-8, 0, 17, 5, '#937fd6')
    for (let j = -3; j < 4; j++) r(j * 2 + Math.sin(t * 4 + j), 5, 1, 5 + Math.sin(t * 3 + j) * 3, col)
  } else if (k === 4 || k === 9) {
    for (let j = -9; j <= 9; j++) r(-4 + Math.abs(j) * 0.5, j, Math.max(1, 12 - Math.abs(j) * 1.25), 1, col)
    r(-16, -1, 14, 1, col)
    r(3, -2, 2, 2, ink)
  } else if (k === 8) {
    for (let j = 0; j < 20; j++) r(9 - j, Math.sin(j * 0.4 + t * 4) * 2, 2, 4 - j * 0.12, col)
    r(8, 1, 1, 1, ink)
  } else if (k === 2) {
    r(0, -7, 7, 5, col)
    r(0, -4, 4, 10, col)
    r(-3, 4, 7, 3, col)
    r(-4, 1, 2, 4, col)
    r(3, -6, 1, 1, ink)
  } else if (k === 1) {
    r(-6, -4, 12, 8, col)
    for (const d of [-1, 1]) {
      r(d * 7 - 1, -1, 3, 5, col)
      r(d * 10 - 2, -4, 5, 4, col)
      r(d * 3 - 1, -5, 2, 3, cream)
    }
  } else {
    r(-6, -2, 14, 6, col)
    r(-4, -4, 10, 9, col)
    r(-10, -4, 3, 10, col)
    r(-7, -2, 3, 5, col)
    r(-3, -6, 5, 3, col)
    r(0, -3, 2, 7, cream)
    r(4, -2, 2, 2, ink)
    if (k === 10) {
      r(-6, 2, 13, 2, cream)
      r(-8, -2, 3, 1, gold)
      r(-4, -3, 1, 1, cream)
    }
  }
  g.restore()
}
export function ocean(g, c, n, t) {
  const r = pen(g),
    w = g.canvas.width,
    h = g.canvas.height,
    s = c.frontier.sea,
    m = c.frontier.walk
  gradient(
    g,
    [
      ['#4fc4ca', '#286ba5', '#133053'],
      ['#309ab2', '#23488c', '#171f4a'],
      ['#4b447f', '#172b5b', '#10142e'],
      ['#28528f', '#3a3273', '#171633'],
    ][n],
  )
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < h * 0.73; j += 3)
      r(i * 47 - j * 0.44 + Math.sin(t + i) * 4, j, 10 + (i % 4) * 3, 3, '#a1fdfb0b')
  if (n === 1 || n === 3) {
    for (let i = 0; i < 11; i++) {
      const x = i * 36,
        y = h * 0.55 + Math.sin(i * 9) * h * 0.12
      r(x, y, 25, h - y, '#22355d')
      r(x - 2, y - 2, 29, 5, '#506594')
      r(x + 5, y - 12, 16, 10, '#334878')
      for (let j = 0; j < 4; j++) r(x + 6 + j * 4, y + 8, 2, 19, '#7f99ae')
      if (n === 3) r(x + 7, y - 7, 10, 3, '#7debd9')
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = (i * 67) % w,
      top = h * 0.81 + Math.sin(i * 5) * 10
    r(x - 8, top, 24, h, '#122344')
    if (i < 6 + s.reef) {
      const col = ['#e96587', '#f5a16d', '#58d0bd'][i % 3]
      for (let j = 0; j < 3; j++) {
        r(x + 5 * j - 5, top - 12 - ((j * 7 + i) % 11), 3, 12 + ((j * 7 + i) % 11), col)
        r(x - 6, top - 8, 14, 3, col)
      }
    }
  }
  for (let i = 0; i < 52; i++) {
    const y = h - ((i * 43 + t * 11) % h),
      x = ((i * 173) % w) + Math.cos(i + t) * 3
    r(x, y, (i % 3) + 1, (i % 3) + 1, '#b4ffff68')
  }
  for (let i = 0; i < 6; i++)
    critter(
      g,
      n * 3 + (i % 3),
      w - ((t * (8 + i) + i * 91 + m * 0.1) % (w + 34)) + 16,
      h * 0.17 + i * h * 0.11,
      t,
      i === 5 ? 1.4 : 1,
    )
  if (n === 3) critter(g, 10, w * 0.77, h * 0.45, t, 4)
  if (s.ship >= 0) {
    const x = w * (s.trip?.n === n ? 0.23 + 0.4 * (1 - s.trip.left / seas[n][1]) : 0.31),
      y = h * 0.41 + Math.sin(t * 1.7) * 3
    g.save()
    g.translate(Math.floor(x), Math.floor(y))
    const color = [gold, '#92d8ea', '#e9946a'][s.ship]
    for (let j = 1; j < 66; j++) r(22 + j, -j * 0.23, 1, j * 0.46, '#ffec9940')
    r(-24, -9, 45, 19, ink)
    r(-18, -13, 34, 26, ink)
    r(-21, -8, 40, 16, color)
    r(-17, -11, 32, 22, color)
    r(-20, 5, 39, 4, '#c45b42')
    r(-10, -17, 14, 6, ink)
    r(-5, -21, 3, 7, cream)
    r(-5, -21, 9, 3, cream)
    for (let i = 0; i < 3; i++) {
      disk(r, i * 11 - 10, -1, 5, ink)
      disk(r, i * 11 - 10, -1, 3, '#4ab8d2')
      r(i * 11 - 11, -3, 2, 2, cream)
    }
    r(-29, -3, 6, 6, '#697c9f')
    r(-31, -7, 3, 14, cream)
    r(19, -4, 4, 7, gold)
    g.restore()
  }
}
export function specimen(g, id, t) {
  critter(g, id, 23, 15, t, 1.5)
}
export const capitals = [
  [0.2, 0.27],
  [0.78, 0.26],
  [0.22, 0.74],
  [0.77, 0.75],
  [0.5, 0.5],
]
export function kingdomMap(g, c, selected, t) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g),
    f = c.frontier
  gradient(g, ['#285684', '#183353'])
  const color = [...countries.map((a) => a[4]), gold]
  for (let j = 0; j < h; j += 4)
    for (let i = 0; i < w; i += 4) {
      const a = i / w,
        b = j / h
      let best = 99,
        owner = 4
      for (let k = 0; k < 5; k++) {
        const [x, y] = capitals[k],
          power = k === 4 ? Math.floor(f.walk / 350) + 4 : f.realms[k].power
        const score =
          Math.hypot((a - x) * 1.3, b - y) -
          0.06 * Math.tanh(power / 45) +
          0.023 * Math.sin(i * 0.08 + k * 3) * Math.cos(j * 0.16)
        if (score < best) {
          best = score
          owner = k
        }
      }
      if (best > 0.2 + 0.022 * Math.sin(i * 0.24 + j * 0.1) + 0.018 * Math.cos(j * 0.16)) {
        if ((i * 17 + j * 31) % 81 === 0) r(i, j, 5, 1, '#6cb3c9')
        continue
      }
      r(i, j, 4, 4, color[owner])
      if ((i * 13 + j * 31) % 28 === 0) r(i, j, 3, 3, '#1c375632')
      if (selected !== owner && owner !== 4) r(i, j, 4, 4, '#14173538')
    }
  for (let k = 0; k < 4; k++) {
    const [x, y] = capitals[k],
      realm = f.realms[k]
    if (!realm.trade && f.summit?.i !== k) continue
    for (let j = 0; j < 18; j++) {
      const a = (j + (t % 1)) / 18
      r(w * (0.5 + (x - 0.5) * a), h * (0.5 + (y - 0.5) * a), 3, 3, realm.ally ? cream : ink)
    }
  }
  for (const [i, [a, b]] of capitals.entries()) {
    const x = a * w,
      y = b * h
    for (let j = -1; j < 2; j++) {
      r(x + 8 * j - 4, y - 8, 9, 15, ink)
      r(x + 8 * j - 3, y - 7, 7, 13, cream)
      for (let l = 0; l < 6; l++) r(x + 8 * j - l, y - 14 + l, 2 * l + 1, 1, i === 4 ? '#b84452' : '#414173')
      r(x + 8 * j - 1, y - 4, 2, 5, ink)
    }
    if (i === selected) {
      r(x - 1, y - 24, 2, 9, ink)
      r(x, y - 24, 12, 6, '#fa5a63')
    }
    const title = i === 4 ? 'Schrittstadt' : countries[i][0]
    r(x - 34, y + 6, 68, 16, '#161c39ed')
    label(g, x, y + 18, title, 14, i === selected ? gold : cream)
  }
}
