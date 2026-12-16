import { games } from './journey.js'
import { sprite, pen } from './atlas.js'
const paper = '#fff1cc',
  sun = '#ffca44',
  dark = '#161634',
  aqua = '#82faec'
export function arcade(g, c, t) {
  const m = c.mini,
    i = m.active
  if (i < 0) return
  const r = pen(g),
    pct = m.meters / games[i][1],
    walk = Math.floor(m.meters * 1.1),
    f = Math.sin(t * 5)
  const sky = ['#254852', '#185075', '#61415c', '#483879', '#276299', '#7a4c88', '#191440'][i]
  r(0, 0, 208, 60, sky)
  for (let j = 0; j < 52; j++) r((j * 79) % 208, (j * 17) % 47, 1, 1, '#fffae995')
  const x = 12 + pct * 177
  const label = (s, x, y) => {
    g.font = '9px Jersey'
    g.fillStyle = paper
    g.textAlign = 'left'
    g.fillText(s, x, y)
  }
  if (i === 0) {
    r(0, 42, 208, 16, '#30674b')
    for (let j = 0; j < 14; j++) {
      const k = ((j * 19 + 250 - (walk % 19)) % 220) - 8
      r(k, 38, 12, 4, '#86ca59')
      r(k, 43, 3, 7, '#1c483c')
      if (k > 40) {
        r(k, 25 + f, 6, 9, '#c36f2e')
        r(k + 1, 25 + f, 5, 7, sun)
        r(k + 2, 26 + f, 1, 5, paper)
      }
    }
    sprite(g, 35, 34, 41 - Math.abs(f) * 5, t)
    label('× ' + Math.floor(m.meters / 10), 3, 13)
  } else if (i === 1) {
    for (let j = 0; j < 208; j++) r(j, 28 + Math.sin(j * 0.13 + t) * 2, 1, 34, j % 11 ? '#1889ab' : '#41b8bf')
    r(0, 23, 49, 6, '#a5654d')
    r(37, 27, 6, 33, '#674655')
    sprite(g, 35, 27, 24, t)
    const dx = 177 - pct * 113,
      dy = 45 - 12 * pct + f * 2
    for (let n = 0; n < 100; n++) r(40 + ((dx - 40) * n) / 100, 12 + ((dy - 12) * n) / 100, 2, 1, paper)
    r(dx - 7, dy - 4, 17, 9, sun)
    r(dx + 9, dy - 6, 5, 12, '#fc7a39')
    r(dx - 5, dy - 2, 2, 3, dark)
  } else if (i === 2) {
    for (let j = 0; j < 40; j++) {
      const a = (j % 10) * 20 + 5,
        b = Math.floor(j / 10) * 14 + 3
      r(a, b, 18, 12, j <= pct * 40 ? '#c79358' : dark)
      if (j <= pct * 40) r(a + 7, b + 5, 4, 2, paper)
    }
    r(185, 46, 16, 10, '#ed613b')
    r(185, 50, 16, 2, sun)
    r(191, 49, 4, 4, paper)
    sprite(g, 35, 13 + (Math.floor(pct * 40) % 10) * 20, 13 + Math.floor(pct * 4) * 14, t)
  } else if (i === 3) {
    for (let k = 0; k < 2; k++) {
      const y = 25 + k * 25
      r(0, y, 208, 3, paper)
      for (let n = 0; n < 12; n++) r(n * 18, y, 9, 3, '#ec5655')
      sprite(
        g,
        k ? 6 : 35,
        k ? Math.min(190, 12 + ((m.elapsed * m.pace) / 3600 / 400) * 177) : x,
        y,
        t,
        1,
        !!k,
      )
    }
    label(m.route ? 'Geist' : 'Emma', 161, 37)
  } else if (i === 4) {
    for (let j = 0; j < 208; j++) {
      const v = 56 - j * 0.23 + 3 * Math.sin(j / 13)
      r(j, v, 1, 60, j < 136 ? '#5c5782' : '#c7eaf9')
    }
    r(188, 3, 1, 14, dark)
    r(189, 3, 10, 6, '#ff6655')
    sprite(g, 35, x, 54 - x * 0.23, t)
  } else if (i === 5) {
    for (let j = 0; j < 208; j++) {
      r(j, 52 - Math.sin(j / 14) * 5, 1, 15, m.route ? '#674371' : '#3485ae')
    }
    const y = 31 - 17 * pct + f
    for (let j = -10; j <= 10; j++) {
      const q = Math.round(Math.sqrt(100 - j * j))
      r(x - q, y + j, 2 * q, 1, '#fa6b53')
      r(x - q / 2, y + j, q, 1, sun)
    }
    r(x - 4, y + 11, 8, 6, '#b06945')
  } else {
    const y = 36 - 21 * pct
    r(170, 5, 23, 18, '#d7c6ec')
    r(166, 9, 31, 9, '#d7c6ec')
    r(154, 13, 51, 2, '#ee9869')
    r(x - 4, y - 8, 9, 18, paper)
    r(x - 2, y - 11, 5, 4, '#fc6658')
    r(x - 2, y - 4, 5, 5, '#4380ad')
    r(x - 3, y + 10, 7, 5 + f * 3, '#ff673d')
    r(x - 1, y + 10, 3, 9 + f * 3, sun)
  }
  r(0, 57, 208, 3, dark)
  r(0, 57, 208 * pct, 3, aqua)
}
