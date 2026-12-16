import { flag, paints } from './heraldry.js'
import { pen, sprite } from './atlas.js'
import { dragon } from './frontierArt.js'

// A small, hand-drawn platform on the evening line.
export function stationArt(canvas, partner, route, design) {
  const g = canvas.getContext('2d'),
    r = pen(g),
    ink = '#1b183c',
    lemon = '#ffdd79',
    cream = '#fff0c1'
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let last = -1
  function frame(now) {
    if (!canvas.isConnected || !canvas.closest('dialog')?.open) return
    if (!still) requestAnimationFrame(frame)
    if (now - last < 65 && last >= 0) return
    last = now
    const t = now / 1000
    const sky = g.createLinearGradient(0, 0, 0, 83)
    sky.addColorStop(0, '#444a9c')
    sky.addColorStop(0.58, '#dc8394')
    sky.addColorStop(1, '#ffcb8b')
    r(0, 0, 320, 100, sky)
    for (let j = 0; j < 52; j++) r((j * 79) % 320, (j * j * 23) % 42, 1, 1, cream)
    for (let j = -15; j <= 15; j++) {
      const a = Math.round(Math.sqrt(225 - j * j))
      r(232 - a, 43 + j, a * 2, 1, cream)
    }
    for (let j = 0; j < 5; j++) {
      const x = ((((j * 89 + 340 - t * 2) % 390) + 390) % 390) - 55
      r(x, 16 + j * 6, 39, 2, '#ffccafbb')
      r(x + 9, 13 + j * 6, 19, 3, '#ffccafbb')
    }
    for (let i = 0; i < 320; i += 2) {
      const y = 52 + 9 * Math.sin(i / 26) + 4 * Math.cos(i / 6)
      r(i, y, 2, 82 - y, '#855c91')
      const v = 63 + 5 * Math.sin(i / 18)
      r(i, v, 2, 85 - v, '#4e487d')
      if (i % 10 === 0) for (let k = 0; k < 6; k++) r(i - k, v - 14 + k * 2, 2 * k + 1, 3, '#383656')
    }
    r(0, 79, 320, 21, ink)
    r(0, 79, 320, 3, '#ffd285')
    r(0, 83, 320, 2, '#965e69')
    for (let x = 0; x < 320; x += 9) r(x, 90, 4, 10, '#8e5a56')
    r(0, 91, 320, 2, '#827899')
    r(0, 97, 320, 2, '#827899')
    r(26, 42, 105, 37, ink)
    r(29, 44, 99, 34, '#c96950')
    for (let x = 33; x < 127; x += 19) {
      r(x, 53, 14, 24, ink)
      r(x + 2, 55, 10, 14, lemon)
      r(x + 6, 54, 2, 17, '#9b544c')
      r(x + 2, 61, 10, 2, '#9b544c')
    }
    for (let j = 0; j < 9; j++) {
      r(27 - j, 31 + j * 2, 103 + 2 * j, 3, ink)
      r(30 - j, 31 + j * 2, 97 + j * 2, 2, j % 2 && design ? paints.Stadtfarbe[design.Stadtfarbe] : '#47979c')
    }
    r(16, 47, 125, 4, ink)
    r(20, 47, 117, 1, '#97dfca')
    r(61, 26, 34, 53, ink)
    r(64, 27, 28, 51, '#f1a662')
    for (let j = 0; j < 12; j++) {
      r(76 - j * 1.6, 8 + j * 1.6, 4 + j * 3.2, 3, ink)
      if (j > 1) r(78 - j * 1.6, 9 + j * 1.6, j * 3.2, 1, '#56aaab')
    }
    r(68, 53, 20, 26, ink)
    r(71, 55, 14, 23, '#653951')
    r(71, 55, 14, 4, lemon)
    r(78, 56, 1, 22, ink)
    for (let j = -10; j <= 10; j++) {
      const a = Math.round(Math.sqrt(100 - j * j))
      r(78 - a, 38 + j, a * 2 + 1, 1, Math.abs(j) > 8 ? ink : cream)
      r(78 - a, 38 + j, 2, 1, ink)
      r(77 + a, 38 + j, 2, 1, ink)
    }
    r(77, 32, 2, 8, ink)
    r(79, 38, 5, 2, ink)
    for (const x of [12, 152, 290]) {
      r(x, 50, 2, 29, ink)
      r(x - 3, 46, 8, 10, ink)
      r(x - 2, 47, 6, 6, lemon)
      r(x - 1, 44, 4, 2, ink)
    }
    if (design) flag(g, design, 154, 78, t)
    if (partner) dragon(g, 191, 28 + Math.sin(t) * 2, t, ...partner.dragon, 0.55)
    sprite(g, partner?.pets[0] ?? 0, 145, 78, t)
    const x = route ? ((t * 18) % 480) - 50 : 256
    for (let j = 0; j < 3; j++) {
      const a = x - j * 38
      r(a - 17, 68, 37, 21, ink)
      r(a - 15, 70, 33, 16, j ? '#438f91' : '#d7594d')
      for (let q = -11; q < 16; q += 10) {
        r(a + q, 72, 8, 8, ink)
        r(a + q + 1, 73, 6, 6, lemon)
      }
      for (const q of [-9, 9]) {
        r(a + q - 4, 86, 9, 7, ink)
        r(a + q - 2, 88, 5, 3, '#b89590')
      }
    }
    r(x + 6, 60, 8, 12, ink)
    r(x + 4, 58, 12, 4, ink)
    r(x + 17, 78, 4, 4, cream)
    for (let j = 0; j < 5; j++) {
      let v = (t * 7 + j * 3) % 15
      r(x + 7 - v, 54 - v, 3 + v * 0.45, 3 + v * 0.3, '#fff2dc90')
    }
  }
  frame(0)
}
