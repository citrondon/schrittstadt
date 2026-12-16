import { pen } from './atlas.js'
import { citizen } from './livingArt.js'
import { phase, laneColors } from './universe.js'
const tau = Math.PI * 2
const ink = '#181631',
  cream = '#fff0c7',
  gold = '#ffd65c'
function text(g, x, y, line, size, color = cream, align = 'left') {
  g.font = size + 'px Jersey,monospace'
  g.fillStyle = color
  g.textAlign = align
  g.fillText(line, x, y)
}
function stars(g, w, h, t) {
  const r = pen(g)
  const sky = g.createLinearGradient(0, 0, w, h)
  sky.addColorStop(0, '#141637')
  sky.addColorStop(0.55, '#31255c')
  sky.addColorStop(1, '#111a35')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 180; i++) {
    const x = (i * 521 + 31) % w,
      y = (i * 137 + i * i * 7) % h
    r(x, y, 1, 1, ['#6163aa', '#928dd5', '#e8dff8'][i % 3])
    if (i % 13 === 0 && Math.sin(i + t) > 0) {
      r(x - 1, y, 3, 1, cream)
      r(x, y - 1, 1, 3, cream)
    }
  }
}
function noise(x, y, z, seed) {
  const hash = (n) => {
    let h = Math.imul(n ^ seed, 0x45d9f3b)
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const i = Math.floor(x) + Math.floor(y) * 71 + Math.floor(z) * 3137
  const smooth = (v) => {
    v -= Math.floor(v)
    return v * v * (3 - 2 * v)
  }
  const u = smooth(x),
    v = smooth(y),
    w = smooth(z)
  const row = (n) => hash(n) * (1 - u) + hash(n + 1) * u
  const plane = (n) => row(n) * (1 - v) + row(n + 71) * v
  return plane(i) * (1 - w) + plane(i + 3137) * w
}
// A seamless height field sampled on the unit sphere. The same seed keeps coastlines
// recognisable across stages. The screen projection is cached until tilt or zoom changes.
const width = 512,
  height = 256
function terrain(seed) {
  const terrain = new Float32Array(width * height)
  for (let j = 0; j < height; j++) {
    const lat = (j / height - 0.5) * Math.PI
    for (let i = 0; i < width; i++) {
      const lon = (i / width) * tau
      const x = Math.sin(lon) * Math.cos(lat),
        y = Math.sin(lat),
        z = Math.cos(lon) * Math.cos(lat)
      const octave = (f) => noise(x * f, y * f, z * f, seed)
      terrain[j * width + i] = octave(2.7) * 0.55 + octave(5.4) * 0.25 + octave(12) * 0.12 + octave(29) * 0.08
    }
  }
  return terrain
}
function paintMap(field, stage, seed, towns) {
  const map = new Uint32Array(field.length)
  const sea = [0, 0.67, 0.57, 0.55, 0.51, 0.51, 0.51, 0.51][stage]
  const lights = []
  for (let i = 0; i < map.length; i++) {
    const n = field[i],
      lat = Math.abs(Math.floor(i / width) - height / 2) / 128
    const a = n - sea
    let color =
      n < 0.42 ? 0x685271 : n < 0.49 ? 0x866681 : n < 0.56 ? 0xb98285 : n < 0.63 ? 0xe69d82 : 0xffcb91
    if (stage) {
      color =
        a < -0.14
          ? 0x233885
          : a < -0.07
            ? 0x2357ab
            : a < -0.026
              ? 0x2479c3
              : a < 0
                ? 0x45c9d4
                : a < 0.017
                  ? 0xffdb8a
                  : stage < 3
                    ? 0xb47c6d
                    : a < 0.06
                      ? 0x8fce64
                      : a < 0.12
                        ? 0x42ae71
                        : a < 0.17
                          ? 0x238267
                          : a < 0.2
                            ? 0x98829a
                            : 0xe9ebde
      if (lat > 0.83 + 0.12 * Math.sin(n * 15)) color = 0xc4eafd
      if (
        stage >= 5 &&
        a > 0.03 &&
        a < 0.14 &&
        lat < 0.7 &&
        (Math.imul(i ^ seed, 2654435761) >>> 0) % 167 === 0
      )
        lights.push(i)
    }
    map[i] = color
  }
  for (const i of lights.slice(0, Math.min(lights.length, towns * 3 + 12))) {
    for (const delta of stage >= 6 ? [0, 1, -1, width, -width, width + 1] : [0, 1]) map[i + delta] = 0xffed91
  }
  return map
}
export function planetRenderer(g, c, view) {
  const w = g.canvas.width,
    h = g.canvas.height,
    field = terrain(c.hamsters.seed)
  let map,
    key,
    prev,
    points = [],
    last = -1
  const image = g.createImageData(w, h)
  const pixels = image.data
  function project(radius) {
    points = []
    const s = Math.sin(view.tilt),
      co = Math.cos(view.tilt)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = (x - w / 2) / radius,
          b = (y - h / 2) / radius,
          len = a * a + b * b
        if (len > 1) continue
        const z = Math.sqrt(1 - len),
          lat = b * co - z * s,
          lon = Math.atan2(a, z * co + b * s)
        const v = Math.max(0, Math.min(height - 1, Math.floor((Math.asin(lat) / Math.PI + 0.5) * height)))
        const light = Math.max(0, -a * 0.52 - b * 0.43 + z * 0.65)
        points.push([
          4 * (y * w + x),
          v * width,
          Math.floor((lon * width) / tau),
          0.34 + (0.76 * Math.round(light * 8)) / 8,
          z < 0.22 ? 60 : 0,
        ])
      }
  }
  return (t) => {
    if (t - last < 0.048 && !view.drag) return
    if (view.spin && !view.drag && last >= 0) view.yaw += Math.min(0.1, t - last) * 0.17
    last = t
    const stage = phase(c),
      towns = (stage === 5 ? 4 : 20) + c.life.outposts.length + c.people
    if (key !== stage + '/' + towns) {
      key = stage + '/' + towns
      map = paintMap(field, stage, c.hamsters.seed, towns)
    }
    const radius = 96 * view.zoom
    if (prev !== radius + '/' + view.tilt) {
      prev = radius + '/' + view.tilt
      project(radius)
    }
    stars(g, w, h, t)
    const r = pen(g)
    const aura = g.createRadialGradient(w / 2, h / 2, radius * 0.92, w / 2, h / 2, radius * 1.22)
    aura.addColorStop(0, stage ? '#5cddffb0' : '#ff967ba0')
    aura.addColorStop(1, '#5e72eb00')
    g.fillStyle = aura
    g.fillRect(0, 0, w, h)
    const offset = Math.floor((view.yaw / tau) * width)
    for (const [p, row, u, shade, rim] of points) {
      const col = map[row + ((u + offset) & 511)]
      const brightness = col === 0xffed91 ? 1 : shade
      pixels[p] = (col >> 16) * brightness + rim * 0.45
      pixels[p + 1] = ((col >> 8) & 255) * brightness + rim
      pixels[p + 2] = (col & 255) * brightness + rim + 15 * (1 - brightness)
      pixels[p + 3] = 255
    }
    // Draw the transparent sphere over the static stars without erasing the sky.
    if (!view.layer) view.layer = document.createElement('canvas')
    const layer = view.layer
    if (layer.width !== w || layer.height !== h) {
      layer.width = w
      layer.height = h
    }
    layer.getContext('2d').putImageData(image, 0, 0)
    g.drawImage(layer, 0, 0)
    const a = t * 0.22
    const x = w / 2 + Math.cos(a) * radius * 1.52,
      y = h / 2 + Math.sin(a) * radius * 0.48
    if (Math.sin(a) > 0 || Math.hypot(x - w / 2, y - h / 2) > radius) {
      if (stage === 7) {
        r(x - 13, y - 3, 26, 6, '#557bd7')
        r(x - 4, y - 5, 8, 10, cream)
        r(x, y - 10, 1, 6, gold)
      } else {
        r(x - 7, y - 10, 14, 20, '#a193b4')
        r(x - 10, y - 7, 20, 14, '#a193b4')
        r(x - 8, y - 7, 13, 12, '#e1cfcc')
        r(x - 5, y - 9, 9, 16, '#e1cfcc')
        r(x - 4, y - 4, 4, 4, '#bcabbf')
      }
    }
    text(g, 12, 20, 'ORBIT  /  0' + (stage + 1), 15, '#a7f4e3')
    text(g, w - 12, h - 11, (Math.floor(c.meters) / 1000).toLocaleString('de-DE') + ' km', 16, cream, 'right')
  }
}
const fur = ['#f29a4a', '#a46c58', '#ffdf99', '#e87554', '#b6bdd5', '#605799', '#67efcf']
export function pet(g, p, x, y, t, scale = 1) {
  const r = pen(g),
    f = fur[p.coat],
    blink = t % 4.5 > 4.32
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(scale, scale)
  r(-11, -1, 22, 2, '#14163288')
  if (p.breed === 1) {
    const y = -9 + Math.round(Math.sin(t * 5) * 2)
    r(9, y, 8, 2, f)
    r(15, y - 4, 2, 9, gold)
    r(12, y - 1, 8, 3, gold)
    r(15, y, 2, 1, cream)
  }
  if (p.breed === 2)
    for (const d of [-1, 1]) {
      r(d * 6 - 2, -27, 5, 9, f)
      r(d * 6, -26, 2, 6, '#ef93a9')
    }
  if (p.breed === 3) {
    r(-6, -23, 12, 4, gold)
    for (const d of [-5, 0, 5]) r(d - 1, -26, 2, 6, gold)
  }
  for (const d of [-1, 1]) r(d * 5 - 3, -3, 6, 3, '#ffb19a')
  g.translate(0, Math.round(Math.sin(t * 3) * 0.65))
  for (const d of [-1, 1]) {
    r(d * 7 - 4, -23, 8, 8, ink)
    r(d * 7 - 3, -22, 6, 6, f)
    r(d * 7 - 2, -21, 4, 4, '#fb958e')
  }
  for (const [l, y, h] of [
    [7, -20, 18],
    [10, -17, 13],
    [12, -13, 7],
  ])
    r(-l, y, l * 2, h, ink)
  for (const [l, y, h] of [
    [6, -19, 16],
    [9, -16, 11],
    [11, -12, 5],
  ])
    r(-l, y, l * 2, h, f)
  r(-8, -10, 16, 5, cream)
  r(-6, -8, 12, 5, cream)
  r(-2, -18, 4, 6, cream)
  for (const d of [-1, 1]) {
    r(d * 5 - 1, -13, 3, blink ? 1 : 4, ink)
    if (!blink) r(d * 5, -13, 1, 1, '#fff')
    r(d * 8 - 2, -9, 4, 2, '#f28f86')
    r(d * 4 - 2, -6, 4, 3, '#ffb398')
    if (p.rare) {
      const a = Math.round(Math.sin(t * 4 + d) * 2)
      r(14 * d, -18 + a, 1, 5, gold)
      r(14 * d - 2, -16 + a, 5, 1, gold)
    }
  }
  r(-1, -10, 3, 2, '#703849')
  r(0, -8, 1, 1, ink)
  g.restore()
}
function runner(g, x, y, t, speed, color, scale) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(scale, scale)
  const r = pen(g),
    s = speed ? Math.sin(t * speed * 2.7) : 0
  r(-9, 0, 19, 1, '#12162c99')
  for (const d of [-1, 1]) {
    const f = Math.round(d * 4 * s)
    r(f - 2, -6, 4, 5, ink)
    r(f - 2, -2, 6, 2, color)
  }
  g.translate(0, Math.round(-Math.abs(s) * 1.5))
  r(-4, -13, 9, 8, ink)
  r(-3, -12, 7, 6, color)
  r(-6, -19, 11, 7, ink)
  r(-3, -18, 9, 5, '#ffc091')
  r(-6, -21, 10, 4, color)
  r(-5, -18, 13, 2, color)
  r(3, -16, 1, 2, ink)
  r(-6 + 4 * s, -10, 5, 2, '#ffd3a3')
  r(-7, -12, 3, 6, '#543966')
  g.restore()
}
export function raceTrack(g, s, t, compact = false) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g)
  const top = compact ? 5 : h * (w < 440 ? 0.35 : 0.31),
    base = compact ? h - 6 : h * (w < 440 ? 0.79 : 0.85)
  const height = (base - top) / 6,
    size = Math.min(height * 0.77, w * 0.042, 18)
  stars(g, w, h, t)
  for (let i = 0; i < 42; i++) {
    const x = (i * w) / 40,
      high = 6 + ((i * 37) % 31)
    r(x, top - high, w / 40 - 1, high, '#414471')
    for (let j = 1; j < high / 4; j++) r(x + 1, top - j * 4, 2, 1, j % 3 === 0 ? gold : '#9191bf')
  }
  const center = w * 0.54
  const rows = [
    { name: 'Du', color: laneColors[5], gap: 0, pace: 1, speed: s.speed, meters: s.meters },
    ...s.lanes,
  ]
  for (const [i, v] of rows.entries()) {
    const y = top + height * i
    r(0, y, w, height - 1, i === 0 ? '#523d57' : i % 2 ? '#20294e' : '#262e57')
    for (let j = 0; j < w / 28; j++)
      r((j * 28 - ((s.meters * 3) % 28) + w) % w, y + height - 2, 12, 1, '#6f719e')
    r(0, y, 4, height - 1, v.color)
    r(center, y, 1, height - 1, '#ffffff3d')
    const x = center - Math.tanh(v.gap / 15) * w * 0.16
    if (v.pace) runner(g, x, y + height * 0.92, t, v.done ? 0 : v.speed, v.color, Math.min(1.6, height / 25))
    text(g, 10, y + height * 0.66, v.name, size, v.color)
    const gap =
      Math.abs(v.gap) < 0.05
        ? '±0 m'
        : (v.gap > 0 ? '+' : '−') + Math.abs(v.gap).toFixed(1).replace('.', ',') + ' m'
    text(
      g,
      w - 9,
      y + height * 0.66,
      i === 0 ? Math.floor(s.meters) + ' m' : !v.pace ? 'fehlt' : (v.done ? '✓ ' : '') + gap,
      size * 0.94,
      v.pace ? cream : '#aaaac6',
      'right',
    )
  }
}
export function studio(g, c, k, guest, t, weather, s) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g),
    color = ['#77f1de', '#ffa080', '#78c7ff', '#fcd758', '#f599c8'][k]
  stars(g, w, h, t)
  for (let i = 0; i < 24; i++) {
    const y = 50 + ((i * 31) % 53)
    r(i * 18, y, 17, h - y, '#494372')
    for (let j = 0; j < 9; j++)
      for (let a = 0; a < 3; a++)
        if ((j + i + a) % 3) r(i * 18 + 2 + a * 5, y + 5 + j * 7, 3, 3, (j + a) % 2 ? '#9186dc' : '#f0bc88')
  }
  r(0, 128, w, 65, '#151931')
  r(0, 128, w, 3, color)
  r(28, 38, 172, 78, ink)
  r(31, 41, 166, 72, '#393963')
  if (k === 2) {
    r(31, 41, 166, 72, weather === 1 ? '#648feb' : '#6366a0')
    r(79, 57, 30, 30, gold)
    r(75, 61, 38, 22, gold)
    if (weather !== 1) {
      const x = 86 + Math.sin(t) * 8
      r(x, 61, 63, 18, cream)
      r(x + 10, 52, 30, 12, cream)
      if ([2, 3, 4].includes(weather))
        for (let i = 0; i < 11; i++)
          r(x + i * 5, 81 + ((i * 7 + t * 23) % 23), 2, 4, weather === 4 ? 'white' : '#8de6ed')
    }
  } else if (k === 3) {
    for (let i = 0; i < 3; i++) runner(g, 63 + 47 * i, 100, t, s.speed || 0, laneColors[i], 2)
  } else if (k === 1) {
    g.save()
    g.translate(111, 107)
    g.scale(2.6, 2.6)
    citizen(g, guest, 0, 0, t)
    g.restore()
  } else if (k === 4) pet(g, c.universe.family[c.universe.helper], 112, 103, t, 2.2)
  else {
    text(g, 114, 82, 'STADT', 39, cream, 'center')
    text(g, 114, 102, 'NACHRICHTEN', 19, color, 'center')
  }
  pet(g, c.universe.family[0], 299, 135, t, 4)
  r(197, 119, 198, 31, ink)
  r(202, 123, 188, 23, '#65568d')
  r(204, 123, 184, 3, color)
  r(255, 111, 46, 16, '#dabb9c')
  r(255, 111, 46, 12, cream)
  r(329, 102, 3, 17, ink)
  r(325, 99, 10, 7, '#a7b3cd')
  r(12, 10, 53, 18, '#d84064')
  text(g, 39, 24, '● LIVE', 15, 'white', 'center')
  text(g, w - 14, 24, 'SCHRITTSTADT  TV', 20, cream, 'right')
  r(0, h - 30, w, 30, '#171a38')
  r(0, h - 30, 7, 30, color)
  text(
    g,
    17,
    h - 9,
    ['Stadtnachrichten', 'Auf dem Sofa', 'Wetter vor Ort', 'Sportstudio', 'Werbepause'][k],
    22,
    color,
  )
  text(g, w - 14, h - 9, '0' + (k + 1) + ' / 05', 17, cream, 'right')
}
