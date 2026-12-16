import { signboard } from './heraldry.js'
import { paintTile, hamster } from './art.js'
import { use, ctx } from './scenery.js'
import { shades, colors, xp, xy, size, expedition, festival, rooms } from './journey.js'
import { trainAt, adjacent } from './rail.js'
import { speech, mood } from './speech.js'
const ink = '#191632',
  white = '#fff2ca'
export function pen(g) {
  return (x, y, w, h, color) => {
    g.fillStyle = color
    g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h))
  }
}
export function sprite(g, id, x, y, t = 0, stage = 1, rare = false, boss = false) {
  const r = pen(g),
    n = id % 6,
    a = rare ? '#fefac4' : colors[Math.floor(id / 6) % 6],
    c = rare ? '#58e1dd' : shades[n],
    b = Math.round(Math.sin(t * 5) * 1.3)
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(1 + (stage - 1) * 0.18, 1 + (stage - 1) * 0.18)
  r(-7, -1, 14, 2, '#24193855')
  g.translate(0, b)
  if (n === 1 || n === 4 || (boss && id === 4)) {
    for (const s of [-1, 1]) {
      r(s * 8 - 2, -11 - b, 5, 7, c)
      r(s * 11 - 1, -12 - b, 3, 5, a)
      r(s * 12, -14 - b, 2, 3, white)
    }
  }
  if (n === 3 || n === 5) {
    r(-10, -6, 6, 3, c)
    r(-12, -10 + b, 5, 6, c)
    r(-12, -11 + b, 4, 3, white)
  }
  for (const s of [-1, 1]) {
    const length = 3 + (id % 5)
    if (n !== 4 && (!boss || id !== 0)) {
      r(s * 4 - 2, -12 - length, 4, length + 1, ink)
      r(s * 4 - 1, -11 - length, 2, length, c)
    }
    r(s * 3 - 2, -3 + (s > 0 ? b : 0), 4, 3, ink)
  }
  r(-6, -12, 12, 10, ink)
  r(-7, -10, 14, 7, ink)
  r(-5, -13, 10, 2, ink)
  r(-5, -12, 10, 9, a)
  r(-6, -10, 12, 6, a)
  r(-4, -6, 8, 4, white)
  for (let j = 0; j < id % 4; j++) r(-4 + j * 3, -12, 2, 2, c)
  for (let i of [-4, 3]) {
    r(i, -9, 2, 3, ink)
    r(i, -9, 1, 1, white)
  }
  r(-1, -6, 2, 1, n === 4 ? '#ec8a29' : ink)
  if (stage >= 2) r(-5, -4, 10, 1, c)
  if (stage === 3 || boss) {
    r(-4, -15, 9, 3, '#ffb22e')
    for (let i = -4; i <= 4; i += 4) r(i, -17, 2, 3, '#ffe475')
    r(0, -14, 2, 2, '#e3475c')
  }
  if (rare) {
    r(8, -16 + b, 5, 1, white)
    r(10, -18 + b, 1, 5, white)
  }
  g.restore()
}
export function egg(g, x, y, type, t = 0) {
  const r = pen(g)
  g.save()
  g.translate(x, y)
  g.rotate(Math.sin(t * 2) * 0.08)
  for (let j = 0; j <= 16; j++) {
    const w = Math.round(Math.sqrt(64 - (j - 8) ** 2) * (j < 6 ? 0.79 : 0.95))
    r(-w - 1, j - 17, w * 2 + 2, 1, ink)
    if (j && j < 16) r(-w, j - 17, w * 2, 1, j < 13 ? white : '#ddb99d')
  }
  for (const [a, b] of [
    [-2, -14],
    [2, -10],
    [-5, -8],
    [0, -5],
  ])
    r(a, b, 3, 3, colors[type])
  g.restore()
}
export function furnitureArt(g, item, x, y) {
  const r = pen(g),
    n = Math.floor(item.id / 2),
    c = shades[item.color],
    d = item.id % 2 ? '#703f57' : '#553e50'
  g.save()
  g.translate(x, y)
  g.rotate((item.rot * Math.PI) / 2)
  r(-8, 5, 16, 3, '#47334655')
  if ([14, 24, 25, 26, 44].includes(n)) {
    r(-4, 1, 8, 6, '#be6c47')
    r(-1, -7, 2, 10, '#4e905b')
    r(-6, -5, 12, 5, '#4b985a')
    r(-4, -8, 8, 5, '#84cb65')
    r((n % 3) - 4, -6, 3, 3, c)
  } else if ([0, 1, 2, 39, 40, 46, 49].includes(n)) {
    r(-8, -6, 16, 13, d)
    r(-7, -6, 14, 10, c)
    r(-8, 0, 16, 2, white)
    r(-6, -5, 5, 3, white)
    r(1, -5, 5, 3, white)
    if (n !== 2) for (let dx of [-8, 6]) r(dx, -2, 3, 7, c)
  } else if ([9, 13, 21, 22, 32, 51].includes(n)) {
    r(-8, -7, 16, 13, ink)
    r(-7, -6, 14, 10, n === 13 ? '#4688be' : c)
    r(-4, 6, 8, 2, d)
    r(-5, -4, 6, 2, white)
    r(2, 0, 4, 2, '#ffd344')
  } else if ([7, 27, 42, 43].includes(n)) {
    r(-9, -7, 18, 14, d)
    r(-8, -6, 16, 12, c)
    r(-6, -4, 12, 8, white)
    r(-5, -3, 10, 6, c)
  } else if ([8, 11, 12, 33, 34, 36, 37, 38].includes(n)) {
    r(-5, 5, 10, 2, d)
    r(-1, -6, 2, 12, ink)
    r(-5, -6, 10, 6, c)
    r(-3, -8, 6, 10, c)
    r(-2, -6, 3, 2, white)
  } else {
    r(-7, -7, 14, 13, d)
    r(-6, -6, 12, 10, c)
    for (let i = 0; i < 1 + (n % 3); i++) {
      r(-5, -4 + i * 3, 10, 2, d)
      r(-3 + (n % 5), -4 + i * 3, 3, 1, white)
    }
    r(-6, 5, 2, 3, ink)
    r(4, 5, 2, 3, ink)
  }
  if (item.id % 2) r(-7, -7, 14, 1, '#ffe099')
  g.restore()
}
export function roomArt(g, c, i, selected = -1, person = null, t = 0) {
  const r = pen(g)
  r(0, 0, 200, 140, '#221935')
  for (let j = 0; j < 7; j++)
    for (let k = 0; k < 10; k++) {
      const key = j * 10 + k
      r(
        k * 20,
        j * 20,
        20,
        20,
        i === 6 ? ['#498c64', '#53986a'][(j + k) % 2] : ['#aa6959', '#b87863'][(j + k) % 2],
      )
      r(k * 20 + 2, j * 20 + 3, 8, 1, '#ffdcab35')
      if (key === selected) {
        g.strokeStyle = white
        g.lineWidth = 2
        g.strokeRect(k * 20 + 1, j * 20 + 1, 18, 18)
      }
      if (c.interiors.rooms[i][key]) furnitureArt(g, c.interiors.rooms[i][key], 10 + k * 20, 10 + j * 20)
    }
  if (person) sprite(g, 35, person[0] * 20 + 10, person[1] * 20 + 15, t)
}
export function mapDraw(g, c, t, scale, mid, selected = -1, grid = false) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g),
    tracks = c.transport.tracks
  const dx = Math.round(w / 2 - (mid[0] + 0.5) * scale),
    dy = Math.round(h / 2 - (mid[1] + 0.5) * scale)
  r(0, 0, w, h, '#14283e')
  const edge = 32 - size(c) / 2
  for (let y = Math.max(edge, Math.floor(-dy / scale)); y < Math.min(64 - edge, (h - dy) / scale); y++)
    for (let x = Math.max(edge, Math.floor(-dx / scale)); x < Math.min(64 - edge, (w - dx) / scale); x++) {
      const id = y * 64 + x,
        px = dx + x * scale,
        py = dy + y * scale
      r(
        px,
        py,
        scale - Number(grid),
        scale - Number(grid),
        ['#558d65', '#578f66', '#528765', '#5b976b'][(x * 7 + y * 13 + x * y) % 4],
      )
      r(px + scale * 0.23, py + scale * 0.31, 2, 1, '#91ba68')
      r(px + scale * 0.58, py + scale * 0.72, 1, 2, '#3b7758')
      if (id in tracks) {
        const kind = tracks[id],
          center = scale / 2
        g.save()
        g.translate(px + center, py + center)
        g.scale(scale / 24, scale / 24)
        if (kind === 7 || kind === 8) {
          r(-12, -12, 24, 24, '#2777aa')
          for (let k = 0; k < 4; k++) r(-11 + ((k * 7 + Math.floor(t * 3)) % 17), k * 6 - 10, 5, 1, '#73cee0')
          if (kind === 8) {
            r(-12, -12, 9, 24, '#985a42')
            for (let j = -11; j < 12; j += 5) r(-12, j, 12, 3, '#ebaa65')
            r(1, -10, 2, 15, white)
            r(3, -10, 7, 5, '#f97454')
          }
        } else if (kind === 9) {
          r(-9, 6, 18, 4, ink)
          r(-3, -8, 6, 14, '#f4cb92')
          r(-5, -10, 10, 5, '#ee7454')
          r(-2, -12, 4, 3, '#fff5b1')
        } else {
          if (kind === 4) {
            r(-12, -12, 24, 24, '#5097b7')
            r(-12, -6, 24, 12, '#b77754')
          }
          for (const a of adjacent(id).filter((v) => tracks[v] <= 6)) {
            g.save()
            g.rotate(({ 1: 0, '-1': 2, 64: 1, '-64': 3 }[a - id] * Math.PI) / 2)
            r(-2, -4, 15, 8, '#674445')
            for (let j = 0; j <= 10; j += 5) r(j, -5, 2, 10, '#af7551')
            r(-2, -3, 15, 1, '#d7c6a8')
            r(-2, 2, 15, 1, '#d7c6a8')
            g.restore()
          }
          r(-3, -3, 6, 6, kind === 3 ? ink : '#aba9ad')
          if (kind === 3) {
            r(-8, -7, 16, 10, ink)
            r(-6, -9, 12, 2, '#81849e')
          }
          if (kind >= 5) {
            r(-9, -11, 18, 8, '#fae3af')
            r(-10, -11, 20, 3, kind === 6 ? '#ad543e' : '#3366a3')
            for (let j = -7; j < 8; j += 4) r(j, -7, 2, 3, ink)
          }
          if (kind === 1 || kind === 2) r(-1, -2, 3, 3, '#ffca4b')
        }
        g.restore()
      }
      if (c.plots[id]) {
        g.save()
        g.translate(px, py)
        g.scale(scale / 24, scale / 24)
        paintTile(g, c.plots[id], 12, 23, t, c.design)
        g.restore()
      }
      if (id === selected) {
        g.strokeStyle = '#ffdc59'
        g.lineWidth = 3
        g.strokeRect(px + 1, py + 1, scale - 2, scale - 2)
      }
    }
  const cols = ['#30273c', '#e96049', '#53e9df', '#ffd555', '#faf1cb', '#ec84b9']
  for (const [i, l] of c.transport.lines.entries()) {
    if (l.type === 5) {
      g.save()
      g.strokeStyle = '#ffebb3aa'
      g.setLineDash([3, 5])
      g.beginPath()
      for (const k of [l.from, l.to])
        g.lineTo(dx + ((k % 64) + 0.5) * scale, dy + (Math.floor(k / 64) + 0.5) * scale)
      g.stroke()
      g.restore()
    }
    for (let j = l.type >= 4 ? 0 : 2; j >= 0; j--) {
      const [x, y, stop] = trainAt(l, t + i * 5, -j * 0.76)
      const cx = dx + (x + 0.5) * scale,
        cy = dy + (y + 0.5) * scale
      if (l.type < 4 && tracks[Math.round(y) * 64 + Math.round(x)] === 3) continue
      g.save()
      g.translate(cx, cy)
      g.scale(scale / 24, scale / 24)
      const col = cols[l.type]
      if (l.type === 5) {
        r(-10, -12, 20, 9, col)
        r(-7, -15, 14, 14, col)
        r(-3, 1, 6, 3, ink)
        r(-6, -12, 12, 2, white)
      } else if (l.type === 4) {
        r(-11, 3, 22, 3, '#b3fbff')
        r(-9, 0, 18, 4, ink)
        r(-7, 4, 14, 2, '#ac6549')
        r(-5, -6, 10, 6, white)
        r(-6, -8, 12, 2, '#f6754e')
        r(-3, -4, 6, 2, '#256ba2')
      } else {
        r(-9, -6, 18, 11, ink)
        r(-8, -5, 16, 8, j ? '#b96245' : col)
        r(-6, -4, 5, 3, white)
        r(1, -4, 5, 3, white)
        if (l.type === 0 && !j) {
          r(-7, -9, 3, 5, ink)
          r(-8, -11 - ((t * 4) % 6), 5, 3, '#ffffffaa')
        }

        if (stop)
          for (let n = 0; n < 3; n++) {
            r(n * 4 - 5, 6 + Math.sin(t * 5 + n), 3, 4, cols[n + 1])
            r(n * 4 - 5, 4 + Math.sin(t * 5 + n), 3, 2, white)
          }
      }
      g.restore()
    }
  }
  // Keep the legend below the HUD and clear of the centre of the map.
  if (!grid && w >= 420 && c.design && c.townLabel && !c.founding?.active)
    signboard(g, c.design, c.townLabel, c.people, 63, h / 2 + 10)
  return (x, y) => Math.floor((x - dx) / scale) + Math.floor((y - dy) / scale) * 64
}
export function bossArt(g, x, y, i, t, phase, variant) {
  g.save()
  g.translate(x, y)
  g.scale(2.2 + phase * 0.14, 2.2 + phase * 0.14)
  sprite(g, [0, 13, 22, 9, 28, 30, 17, 35][i], 0, -2 + Math.sin(t * 3) * 2, t, 1, variant, true)
  const r = pen(g)
  for (let j = 0; j <= i; j++) r(10 * Math.cos(t + j * 4), -10 + 10 * Math.sin(t + j * 4), 1, 1, white)
  g.restore()
}
// Hang the lights behind the village so they cannot cover the lettering.
export function festiveLights(g, w, ground) {
  const f = festival()
  if (!f) return
  const r = pen(g)
  for (let j = 0; j < w; j += 10)
    r(
      j,
      ground - 88 + Math.sin(j * 0.06) * 4,
      3,
      4,
      f === 'Halloween' ? '#ff8b38' : j % 3 ? '#ffc650' : '#80fff0',
    )
}
export function extras(g, w, ground, t, s) {
  const c = s.city
  if (!c.pets) return
  const x = expedition(c),
    buddy = c.pets.list[c.pets.buddy]
  if (buddy) sprite(g, buddy.id, w * 0.5 - 40, ground + 19, t, xp(buddy), buddy.rare)
  if (x?.stage === 2)
    bossArt(g, w * 0.79, ground + 9, x.i, t, Math.floor((1 - x.left / (x.max / 3)) * 3), x.p.clears % 2)
  if (c.museum.marathon) {
    g.save()
    g.translate(w * 0.12, ground)
    g.filter = 'grayscale(1)'
    sprite(g, 35, 0, 0, t, 3)
    g.restore()
  }
  const f = festival()
  if (f) {
    const r = pen(g)
    const k = w * 0.89
    if (f === 'Weihnachtsmarkt' && c.region < 3) {
      r(k - 14, ground - 19, 28, 18, '#613440')
      r(k - 11, ground - 16, 22, 10, '#ffc071')
      for (let n = 0; n < 8; n++) r(k - 16 + n * 4, ground - 22, 4, 6, n % 2 ? '#c23649' : white)
      for (let n = 0; n < 5; n++) r(k - 16 + n, ground - 23 - n, 32 - 2 * n, 1, n === 4 ? white : '#9c3942')
      for (let n = 0; n < 4; n++) {
        r(k - 10 + n * 6, ground - 10, 4, 4, shades[n])
        r(k - 9 + n * 6, ground - 11, 1, 6, white)
      }
      r(k - 14, ground - 6, 28, 2, '#ac6544')
    } else if (f === 'Halloween')
      for (let n = 0; n < 3; n++) {
        r(k + n * 11, ground - 8, 10, 7, '#fc8c24')
        r(k + n * 11 + 3, ground - 10, 3, 2, '#519352')
        r(k + n * 11 + 2, ground - 6, 6, 2, ink)
      }
    else if (f === 'Frühlingsfest')
      for (let n = 0; n < 28; n++) r((n * 31 + t * 5) % w, (t * 8 + n * 16) % ground, 2, 2, '#ffb3cf')
    else if (f === 'Silvester')
      for (let n = 0; n < 20; n++) {
        const a = n * 0.314,
          d = (t % 3) * 15
        r(k * 0.75 + Math.cos(a) * d, ground - 110 + Math.sin(a) * d, 2, 2, shades[n % 6])
      }
  }
  if (c.pulse && s.bpm) {
    const z = 4 + Math.sin((t * s.bpm * Math.PI) / 30)
    g.save()
    g.translate(w * 0.61 + 23, ground - 24)
    g.rotate(0.785)
    g.fillStyle = '#87fff9'
    g.fillRect(-z / 2, -z / 2, z, z)
    g.restore()
  }
}
export function workshop(g, s, t) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g),
    c = s.city
  g.save()
  g.translate(w / 2, h * 0.64)
  const u = Math.min(w / 200, h / 112)
  g.scale(u, u)
  r(-200, -160, 400, 250, '#181836')
  for (let j = -150; j <= 150; j += 29) {
    r(j, -85, 27, 88, '#303258')
    r(j + 3, -41, 21, 29, '#142746')
    for (let k = 0; k < 5; k++) r(j + 6 + k * 3, -38, 2, 22, '#446088')
  }
  r(-200, 1, 400, 60, '#6c4141')
  for (let j = 0; j < 7; j++) r(-200, j * 10 + 2, 400, 2, '#b87555')
  for (let j = 0; j < 8; j++)
    furnitureArt(
      g,
      { id: [4, 18, 20, 24, 10, 16, 0, 28][j], color: j % 6, rot: 0 },
      j < 4 ? -83 + j * 18 : 34 + (j - 4) * 18,
      j % 2 ? 19 : -1,
    )
  const prior = ctx
  use(g)
  hamster(0, 6, t, { ...s, stridePhase: s.speed ? t * s.speed * 1.7 : 0 })
  use(prior)
  c.hamsters.team.forEach((v, i) => {
    sprite(g, v.job, 18 * i - 65, 34, t)
    r(18 * i - 70, 19, 10, 2, shades[v.coat])
  })
  g.fillStyle = white
  g.textAlign = 'center'
  g.font = '8px Jersey'
  g.fillText(speech(c, Math.floor(t / 7), mood(s)), 0, -43)
  if (mood(s) === 'away') {
    r(-8, -7, 17, 8, white)
    for (let j = 0; j < 3; j++) r(-6, -5 + j * 2, 12, 1, ink)
  }
  g.restore()
}
