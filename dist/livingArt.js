import { pen } from './atlas.js'
import { place, era, known, young } from './life.js'
const ink = '#201b3e',
  cream = '#fff1c7',
  gold = '#ffd25d',
  mint = '#7ff2d7'
const coats = ['#f58c5a', '#59d7c8', '#f4bd46', '#ac94fa', '#ed6c89', '#629eee', '#75c564', '#fce5a2']
const hair = ['#563442', '#bd5b38', '#39233f', '#86432b', '#e6a544', '#372850']
const ground = ['#699a58', '#68b382', '#a47a67', '#aed9e4', '#d9a367', '#7979ac']
export const skies = ['#92d3dd', '#7fc7da', '#98b4da', '#ce9283', '#65bdda', '#62589f', '#252455']
export function citizen(g, id, x, y, t, child = false) {
  const r = pen(g),
    shirt = coats[id % 8],
    locks = hair[(id * 5) % 6],
    skin = ['#ffbe87', '#f8a975', '#b87552', '#ef975e'][id % 4]
  g.save()
  g.translate(Math.round(x), Math.round(y))
  if (child) g.scale(0.77, 0.77)
  r(-6, -1, 12, 2, '#19193166')
  for (const d of [-1, 1]) {
    const f = t === 0 ? 0 : Math.round(d * Math.sin(t * 6 + id))
    r(d * 2 - 1, -5 + f, 3, 5, ink)
    r(d * 2 - 1, -2 + f, 4, 2, '#5d3946')
    r(d * 5 - 1, -10 - f, 2, 5, skin)
  }
  r(-4, -11, 9, 7, ink)
  r(-3, -10, 7, 5, shirt)
  r(0, -10, 1, 4, cream)
  r(-5, -19, 11, 9, ink)
  r(-4, -18, 9, 7, skin)
  r(-5, -20, 11, 4, locks)
  r(-6, -18, 3, 5, locks)
  r(4, -18, 2, 4, locks)
  r(-3, -21, 6, 2, locks)
  r(-2, -15, 1, 2, ink)
  r(2, -15, 1, 2, ink)
  if (id % 3 === 0) {
    r(-5, -21, 11, 3, shirt)
    r(-5, -19, 13, 2, cream)
  }
  if (id % 3 === 1) {
    r(-3, -12, 7, 2, locks)
    r(-2, -12, 4, 1, skin)
  }
  if (id % 3 === 2) {
    r(-4, -16, 4, 3, ink)
    r(1, -16, 4, 3, ink)
    r(-3, -16, 2, 2, mint)
    r(2, -16, 2, 2, mint)
  }
  g.restore()
}
const logo = ['#e87b41', '#ecc88e', '#c26c5e', '#ce7452', '#4a89be', '#7962d2', '#879ed9']
function house(r, a, x, y, n, t, hero = false) {
  const s = hero ? 1.32 : 1
  const b = (u, v, w, h, col) => r(x + u * s, y - (v + h) * s, w * s, h * s, col)
  const color = logo[a]
  const windows = (h, bright = gold) => {
    for (let j = 0; j < h; j++)
      for (let k = 0; k < 3; k++) b(k * 8 - 10, 6 + j * 8, 4, 5, (k + j + n) % 3 ? bright : ink)
  }
  if (a === 0) {
    if (hero) {
      for (let i = 0; i < 6; i++) b(i * 6 - 18, 0, 6, 5 + (i % 2) * 2, '#595166')
      for (let i = 0; i < 8; i++) {
        const h = 10 + Math.sin(i * 8 + t * 4) * 6
        b(i * 3 - 13, 5, 4, h, '#fa6339')
        b(i * 3 - 13, 5, 3, h * 0.52, gold)
      }
      for (let i = 0; i < 4; i++) {
        const v = (i * 8 + t * 7) % 32
        b(Math.sin(v * 0.24) * 5, 13 + v, 1, 2, gold)
      }
    } else {
      for (let j = 0; j < 20; j++) {
        b(-20 + j, j, 41 - j * 2, 2, j % 3 ? '#a95f3c' : '#d18a49')
        b(-15 + j * 0.8, j, 3, 2, '#e3ac63')
      }
      b(-4, 0, 9, 10, ink)
      b(-2, 9, 5, 4, ink)
      b(1, 18, 2, 7, '#784543')
      b(-3, 19, 2, 6, '#754843')
    }
  } else if (a === 1) {
    b(-21, 0, 43, 4, cream)
    b(-18, 4, 37, 20, '#a26554')
    for (let j = -16; j <= 16; j += 8) {
      b(j - 1, 4, 4, 20, cream)
      b(j - 2, 20, 6, 4, '#eeb880')
    }
    b(-21, 24, 43, 3, cream)
    for (let j = 0; j < 11; j++) b(-21 + j * 2, 27 + j, 43 - j * 4, 1, j === 0 ? gold : '#c66749')
  } else if (a === 2) {
    b(-16, 0, 32, 28, '#75677c')
    b(-14, 0, 17, 28, '#ad9c99')
    windows(2)
    for (let k of [-17, 9]) {
      b(k, 0, 9, 34, '#c4b8aa')
      b(k + 3, 19, 2, 8, ink)
      for (let j = 0; j < 7; j++) b(k - 2 + j, 34 + j * 2, 13 - j * 2, 2, '#ab414a')
    }
    b(-4, 0, 8, 13, ink)
    b(0, 27, 1, 19, ink)
    b(1, 40, 9, 6, gold)
  } else if (a === 3) {
    b(-14, 0, 29, 25, '#934b42')
    b(-12, 23, 8, 20, '#ae5f4b')
    b(-13, 40, 10, 4, ink)
    windows(2)
    for (let j = 0; j < 4; j++) {
      let v = (t * 6 + j * 5) % 20
      b(-10 + v * 0.45, 43 + v, 6 + v * 0.3, 5, '#fff6dd70')
    }
    for (let k of [-14, -4, 6]) for (let j = 0; j < 10; j++) b(k + j, 22, 1, j + 1, color)
  } else if (a === 4) {
    const h = hero ? 7 : 3 + (n % 3)
    b(-13, 0, 27, 9 * h + 4, ink)
    b(-12, 2, 24, 9 * h, color)
    windows(h, '#a6edf1')
    b(-14, 9 * h + 3, 29, 3, cream)
    b(2, 9 * h + 6, 2, 8, ink)
    b(1, 9 * h + 13, 4, 2, '#e95662')
  } else {
    const h = hero ? 50 : 29 + n * 3
    b(-8, 0, 16, h, ink)
    b(-6, 0, 10, h, color)
    b(-5, 0, 2, h, mint)
    for (let k = 0; k < 3; k++) {
      b(-14, h - 8 - k * 9, 28, 5, ink)
      b(-15, h - 6 - k * 9, 30, 2, k % 2 ? mint : '#fb8cc0')
    }
    if (a === 6) {
      for (let k = 0; k < 13; k++) {
        let v = Math.sqrt(169 - k * k)
        b(-v, h + k, 2 * v, 1, '#93e4ff')
      }
      b(0, h + 10, 1, 10, cream)
      b(-1, h + 19, 3, 3, gold)
    } else {
      b(-5, h, 10, 7, '#ffb385')
      b(-2, h + 7, 4, 6, mint)
    }
  }
}
export function boulevard(g, c, time, age = era(c), port = c.life.port) {
  const r = pen(g),
    w = g.canvas.width,
    h = g.canvas.height,
    t = c.preferences.calm ? 0 : time
  const island = place(c, port),
    kind = island.kind,
    y = Math.round(h * 0.72),
    night = age >= 5
  r(0, 0, w, h, skies[age])
  for (let i = 0; i < 18; i++)
    r(
      0,
      (h * i) / 27,
      w,
      h / 27 + 1,
      (night ? '#f282c4' : '#ffce87') + (10 + i * 9).toString(16).padStart(2, '0'),
    )
  for (let i = 0; i < 60; i++) {
    const x = (i * 109 + (island.seed % 111)) % w,
      v = (i * 83) % (y - 10)
    if (night) r(x, v, 1, i % 8 ? 1 : 3, cream)
    else if (i % 11 === 0) {
      const u = ((x + t * 2) % (w + 50)) - 35
      r(u, v, 38, 5, '#fff4d8ac')
      r(u + 6, v - 5, 20, 5, '#fff4d8ac')
    }
  }
  const sun = w * 0.73
  for (let j = -16; j <= 16; j++) {
    let n = Math.sqrt(256 - j * j)
    r(sun - n, h * 0.32 + j, 2 * n, 1, night ? '#e1e4ff' : cream)
  }
  if (age === 6) {
    r(sun - 24, h * 0.32 + 3, 48, 3, '#f9a4c4')
    r(sun - 15, h * 0.32 + 6, 28, 1, '#f9a4c4')
  }
  for (let layer = 0; layer < 2; layer++)
    for (let x = 0; x < w; x++) {
      const u = x + (island.seed % 180)
      const dy =
        Math.sin(u * 0.035 + layer * 7) * 10 +
        Math.cos(u * 0.019 + layer) * 13 +
        Math.abs(Math.sin(u * 0.123)) * 4
      const v = y - 46 + layer * 19 + dy
      r(x, v, 1, y - v + 1, night ? ['#494579', '#343464'][layer] : ['#779bad', '#487488'][layer])
      if (kind === 3 && dy < -12) r(x, v, 1, -dy - 12, cream)
    }
  r(0, y - 18, w, 26, '#438eaf')
  for (let j = 0; j < 36; j++) r((j * 79 + t * 6) % w, y - 18 + (j % 15), 8, 1, '#8bd3ce')
  const boat = (w + 60) * ((t * 0.025) % 1) - 30
  r(boat, y - 13, 24, 4, ink)
  r(boat + 10, y - 29, 1, 16, ink)
  for (let i = 0; i < 12; i++) r(boat + 12, y - 29 + i, i, 1, cream)
  r(0, y - 4, w, h, ground[kind])
  r(0, y + 6, w, 3, ink)
  const first = Math.floor(w / 2),
    colony = c.life.outposts.find((p) => p.id === port)
  const wild = port !== 0 && !colony
  // Each shore keeps its silhouette, vegetation and rock formations on every visit.
  function terrain(x, k) {
    const tall = 17 + ((island.seed >>> Math.abs(k % 20)) % 17)
    for (let j = 0; j < 3; j++) {
      const u = x + j * 14 - 14,
        v = y + 2 - (j % 2) * 4
      if (kind === 1 || kind === 0) {
        r(u - 2, v - tall, 4, tall, '#644347')
        if (kind === 1) {
          for (let a = -2; a <= 2; a++)
            for (let q = 0; q < 7; q++)
              r(u + a * q, v - tall - 5 + q * q * 0.19, 5, 4, a % 2 ? '#206551' : '#6aa456')
          r(u - 2, v - tall, 4, 4, gold)
        } else
          for (let q = 0; q < 3; q++)
            for (let z = 0; z < 8; z++)
              r(u - 9 + z, v - 7 - q * 7 - z * 2, 19 - 2 * z, 3, ['#28514e', '#367354', '#529151'][q])
      } else if (kind === 4) {
        r(u - 3, v - tall * 0.7, 6, tall * 0.7, '#276255')
        r(u - 2, v - tall * 0.7, 2, tall * 0.7, '#66a364')
        for (let s of [-1, 1]) {
          r(u + s * 4 - 3, v - 8, 6, 3, '#276255')
          r(u + s * 7 - 1, v - 13, 3, 7, '#276255')
        }
        r(u - 2, v - tall * 0.7 - 3, 4, 3, '#ff8369')
      } else {
        for (let q = 0; q < tall; q++) {
          const width = Math.ceil((1 - q / tall) * 14)
          r(u - width, v - q, 2 * width, 1, kind === 3 ? '#8ebbd2' : kind === 2 ? '#614858' : '#58578a')
          r(u - width, v - q, width, 1, kind === 3 ? '#c2eff6' : '#897897')
          if (q > tall * 0.7) r(u - width, v - q, 2 * width, 1, kind === 2 ? '#ff8b4e' : cream)
        }
      }
    }
  }
  for (let j = -Math.ceil(w / 100); j <= Math.ceil(w / 100); j++) {
    const x = first + j * 58
    if (!j) continue
    if (wild || Math.abs(j) % 3 === 0) terrain(x, j)
    else house(r, age, x, y + 1, Math.abs(j), t)
  }
  if (colony) {
    r(first + 29, y - 45, 2, 46, ink)
    for (let i = 0; i < 16; i++)
      r(
        first + 31 + i,
        y - 44 + Math.sin(i * 0.32 + t * 3) * 2,
        1,
        10,
        i < 5 ? gold : coats[colony.team[0] % 8],
      )
  }
  const f = c.life.projects[age] / 1000
  g.save()
  g.beginPath()
  g.rect(first - 30, y - 110 * f - 3, 60, 112 * f + 4)
  g.clip()
  house(r, age, first, y, 1, t, true)
  g.restore()
  if (f < 1) {
    const hh = 13 + 64 * f
    r(first - 22, y - hh, 2, hh, ink)
    r(first + 20, y - hh, 2, hh, ink)
    r(first - 24, y - hh, 48, 3, gold)
    for (let n = 0; n < 11; n++) r(first - 22 + n * 4, y - hh, 2, 3, ink)
    r(first - 12, y - 7, 24, 7, '#a55939')
    r(first - 5, y - 12, 17, 5, '#e29352')
  }
  r(0, y + 9, w, 22, night ? '#414768' : '#d59d72')
  r(0, y + 10, w, 2, night ? mint : cream)
  r(0, y + 30, w, 2, ink)
  for (let i = 0; i < 65; i++) r((i * 97) % w, y + 13 + ((i * 11) % 16), 3 + (i % 3), 1, '#271d443b')
  const people = []
  const visitors = colony?.team ?? Array.from({ length: Math.min(11, c.people) }, (_, k) => k)
  for (const i of visitors) {
    const p = c.life.folk[i],
      x = Math.floor(((i * 73 + 25 + t * (8 + (i % 4))) % (w + 24)) - 12),
      v = y + 19 + (i % 3) * 4
    citizen(g, i, x, v, t, young(c, p))
    people.push([x, v, i])
  }
  if (age === 5) {
    const x = ((t * 31) % (w + 90)) - 90
    r(0, y - 36, w, 2, ink)
    r(x, y - 48, 68, 10, mint)
    for (let j = 0; j < 8; j++) r(x + 3 + j * 8, y - 46, 5, 4, ink)
  }
  if (age === 6) {
    let u = w * 0.27 + Math.sin(t) * 18,
      v = h * 0.28 + Math.sin(t * 1.6) * 5
    r(u, v, 27, 4, mint)
    r(u + 6, v - 4, 15, 4, cream)
    r(u + 9, v + 4, 8, 3, gold)
  }
  return people
}
export function islandMap(g, c, t, ids, selected) {
  const r = pen(g),
    w = g.canvas.width,
    h = g.canvas.height
  r(0, 0, w, h, '#17415c')
  for (let j = 0; j < 144; j++) r(((j * 97 + t * 2) % (w + 9)) - 9, (j * 53) % h, 3 + (j % 7), 1, '#2c627a')
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 3; k++) {
      const id = ids[j * 3 + k],
        x = 54 + k * 108,
        y = 32 + j * 76
      if (id == null) continue
      const q = place(c, id),
        open = known(c, id),
        out = c.life.outposts.find((p) => p.id === id)
      if (selected === id) {
        r(x - 50, y - 30, 101, 72, '#eac56c')
        r(x - 48, y - 28, 97, 68, '#235375')
      }
      if (!open) {
        for (let z = 0; z < 4; z++) r(x - 22 + z * 3, y - 9 - z * 2, 50 - z * 7, 16 + z * 3, '#56748d')
      } else {
        for (let d = -18; d <= 18; d++) {
          const n = Math.sqrt(324 - d * d) * 1.6 + Math.sin(d * 0.44 + q.seed) * 3,
            u = x + Math.sin(q.seed + d * 0.17) * 5
          r(u - n - 4, y + d + 1, 2 * n + 8, 4, '#70c9cc')
          r(u - n - 2, y + d, 2 * n + 4, 2, '#f4cb83')
          r(u - n, y + d, 2 * n, 1, ground[q.kind])
        }
        for (let a = 0; a < 8; a++) {
          const u = x + ((q.seed >>> a) % 35) - 17,
            v = y + ((q.seed >>> (a + 6)) % 17) - 10
          if (q.kind < 2) {
            r(u, v, 2, 7, ink)
            r(u - 3, v - 3, 8, 6, '#256659')
            r(u - 2, v - 5, 5, 3, '#a0d767')
          } else for (let z = 0; z < 6; z++) r(u - 5 + z, v - z * 2, 11 - 2 * z, 2, z > 3 ? cream : '#695878')
        }
        if (out) {
          r(x - 5, y - 4, 11, 10, cream)
          r(x - 7, y - 6, 15, 4, '#db5744')
          r(x, y, 3, 6, ink)
          r(x + 7, y - 17, 1, 14, ink)
          r(x + 8, y - 17, 7, 4, gold)
        }
        if (out?.trading) {
          const u = x - 28 + ((t * 7) % 54)
          r(u, y + 15, 9, 3, ink)
          r(u + 3, y + 10, 4, 5, cream)
        }
      }
      g.fillStyle = open ? (selected === id ? gold : cream) : '#b6cadd'
      g.font = '14px Jersey'
      g.textAlign = 'center'
      g.fillText(open ? q.name : id + ' km', x, y + 34, 95)
    }
}
