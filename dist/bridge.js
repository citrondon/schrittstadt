import { pen } from './atlas.js'
import { animatePreview } from './studio.js'
// Two villages on opposite banks. Each construction stage keeps the earlier work.
export function bridge(canvas, stage) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ink = '#211a40',
    gold = '#ffd46b',
    cream = '#fff0bb',
    teal = '#68e1cf',
    red = '#e96059'
  animatePreview(canvas, (g, time) => {
    const t = still ? 4 : time,
      r = pen(g)
    const sky = g.createLinearGradient(0, 0, 0, 82)
    sky.addColorStop(0, '#32367a')
    sky.addColorStop(0.58, '#b96095')
    sky.addColorStop(1, '#ffb374')
    r(0, 0, 320, 100, sky)
    for (let i = 0; i < 60; i++) r((i * 71) % 320, (i * i * 7) % 40, 1, i % 12 === 0 ? 2 : 1, cream)
    for (let i = -12; i <= 12; i++) {
      const w = Math.sqrt(144 - i * i)
      r(211 - w, 35 + i, w * 2, 1, cream)
    }
    for (let j = 0; j < 2; j++)
      for (let x = 0; x < 320; x++) {
        const y = 49 + 11 * j + 8 * Math.sin(x / 22 + j * 4) + 3 * Math.cos(0.32 * x) + 4 * Math.cos(x / 8)
        r(x, y, 1, 86 - y, j ? '#484277' : '#855689')
      }
    r(0, 82, 320, 18, '#345486')
    for (let i = 0; i < 85; i++)
      r((i * 57 + 3 * t) % 320, 82 + ((i * i) % 18), 2 + (i % 8), 1, i % 4 ? '#497caa' : '#eba08b')
    for (let side = 0; side < 2; side++) {
      g.save()
      if (side) {
        g.translate(320, 0)
        g.scale(-1, 1)
      }
      for (let i = 0; i < 8; i++) {
        const x = i * 9 - 6,
          y = 40 + ((i * 19) % 13)
        r(x, y, 12, 22, ink)
        r(x + 1, y + 1, 10, 19, side ? '#638faf' : '#c97967')
        r(x - 1, y, 14, 2, ink)
        r(x + 2, y - 3, 8, 3, side ? teal : red)
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 2; k++) r(x + 2 + 5 * j, y + 4 + 5 * k, 2, 3, (i + j + k) % 3 ? gold : ink)
      }
      for (let x = 0; x < 82; x++) {
        const y = 62 + Math.floor(x / 16)
        r(x, y, 1, 34 - x * 0.13, ink)
        r(x, y, 1, 4, '#529782')
        r(x, y, 1, 1, teal)
        if (x % 7 < 3) r(x, y + 6, 1, 5 + (x % 9), '#473458')
      }
      r(65, 39, 2, 23, ink)
      r(67, 40, 11, 7, side ? teal : gold)
      r(68, 42, 5, 2, cream)
      g.restore()
    }
    for (let x of [99, 139, 181, 221]) {
      if (stage >= 1) {
        r(x - 9, 79, 18, 8, ink)
        r(x - 7, 79, 14, 4, '#ce8668')
        r(x - 8, 78, 16, 2, gold)
      }
      if (stage >= 2) {
        r(x - 5, 61, 10, 19, ink)
        r(x - 3, 63, 5, 15, '#af6365')
        r(x - 3, 65, 2, 13, '#ed9568')
        r(x - 7, 62, 14, 4, ink)
      }
    }
    if (stage >= 3) {
      r(70, 61, 180, 5, ink)
      r(70, 61, 180, 1, cream)
      for (let x = 70; x < 249; x += 5) r(x, 62, 2, 2, red)
      for (let x = 80; x < 239; x++) {
        const y = 64 + Math.floor(Math.abs(Math.cos(((x - 99) * Math.PI) / 41)) * 8)
        r(x, y, 1, 2, ink)
      }
    } else {
      const x = 120 + Math.sin(t * 0.4) * 31
      r(x, 84, 21, 3, ink)
      r(x + 3, 81, 12, 3, red)
      r(x + 6, 76, 6, 5, cream)
    }
    if (stage >= 4) {
      const phase = (t % 16) / 8
      g.save()
      if (phase > 1) {
        g.translate(320, 0)
        g.scale(-1, 1)
      }
      const x = (phase % 1) * 365 - 8
      for (let i = 0; i < 3; i++) {
        const a = x - i * 23
        r(a - 20, 49, 22, 10, ink)
        r(a - 19, 50, 20, 7, i ? teal : red)
        r(a - 21, 47, 22, 3, ink)
        for (let j = 0; j < 3; j++) r(a - 17 + 6 * j, 51, 4, 4, cream)
        for (const j of [4, 16]) r(a - j - 2, 57, 4, 4, ink)
      }
      r(x - 6, 43, 4, 7, ink)
      r(x - 7, 43, 6, 2, gold)
      for (let i = 0; i < 6; i++)
        r(x - 4 - i * 5, 39 - i * 3 + Math.sin(t * 5 + i) * 2, i + 2, i + 2, '#fff0bb96')
      g.restore()
      for (let n = 0; n < 3; n++) {
        const f = (t / 2.5 + n * 0.32) % 1
        if (f > 0.8) continue
        for (let i = 0; i < 14; i++) {
          const a = (i / 7) * Math.PI
          r(
            94 + n * 68 + Math.sin(a) * f * 25,
            18 + (n % 2) * 10 + Math.cos(a) * f * 25 + 8 * f * f,
            2,
            2,
            [teal, gold, cream][n],
          )
        }
      }
    }
  })
}
