// All coordinates are native pixels. The browser scales the finished frame once.
export let ctx
export const use = (context) => {
  ctx = context
}
export function random(seed) {
  let state = seed | 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) | 0
    return (state >>> 0) / 4294967296
  }
}
export function box(x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h))
}
export function oval(x, y, rx, ry, color) {
  for (let i = -ry; i <= ry; i++) {
    const radius = Math.round(rx * Math.sqrt(1 - (i * i) / (ry * ry)))
    box(x - radius, y + i, 2 * radius + 1, 1, color)
  }
}
export function line(x1, y1, x2, y2, color, width = 1) {
  const count = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))))
  for (let i = 0; i <= count; i++)
    box(x1 + ((x2 - x1) * i) / count, y1 + ((y2 - y1) * i) / count, width, width, color)
}
export function glow(x, y, r, color) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, r)
  fill.addColorStop(0, color)
  fill.addColorStop(1, 'transparent')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  box(x - r, y - r, 2 * r, 2 * r, fill)
  ctx.restore()
}
export function gradient(y, bottom, colors) {
  const g = ctx.createLinearGradient(0, y, 0, bottom)
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
  return g
}
export function sky(w, h, horizon) {
  const rand = random(651)
  box(
    0,
    0,
    w,
    h,
    gradient(0, horizon + 4, ['#101338', '#1d2051', '#343178', '#5950a1', '#a367b0', '#f092a0', '#ffbe95']),
  )
  for (let i = 0; i < (w * h) / 220; i++) {
    const x = rand() * w,
      y = rand() * horizon * 0.82
    const hue = ['#aca5ed', '#7776bd', '#f2d5ee', '#a899dc'][i % 4]
    box(x, y, 1, 1, hue)
    if (i % 18 === 0) {
      box(x - 1, y, 3, 1, '#c7b9f1')
      box(x, y - 1, 1, 3, '#c7b9f1')
      box(x, y, 1, 1, '#fffada')
      glow(x, y, 5, '#61509966')
    }
  }
  const mx = Math.floor(w * 0.666),
    my = Math.round(horizon * 0.355),
    r = 15
  glow(mx, my, 62, '#ffb56642')
  glow(mx, my, 30, '#ffd77c66')
  oval(mx, my, r + 2, r + 2, '#ffdfa722')
  oval(mx, my, r, r, '#ffd994')
  oval(mx - 1, my - 1, r - 1, r - 1, '#fff3bf')
  for (let i = 0; i < 15; i++) {
    const x = rand() * 23 - 11,
      y = rand() * 22 - 11
    if (Math.hypot(x, y) < 12) oval(mx + x, my + y, 1 + (i % 3), 1, '#ffe8a5')
  }
}
export function cloud(x, y, size, seed, high) {
  const rand = random(seed)
  const c = high ? ['#6c60af55', '#8c76c55e', '#ad83ce5e'] : ['#b778b9', '#d987b1', '#f5a2ad']
  const height = Math.ceil(size * 0.16)
  for (let i = 0; i < 11; i++) {
    const dx = Math.round((rand() - 0.5) * size)
    const dy = (1 - Math.abs(dx) / size) * rand() * height
    const radius = Math.round(size * (0.06 + rand() * 0.16))
    box(x + dx - radius, y - dy, radius * 2, Math.ceil(dy) + 1, c[0])
    box(x + dx - radius * 0.6, y - dy - 2, radius * 1.2, 3, c[0])
  }
  for (let i = 0; i < 8; i++)
    box(x - size * 0.65 + rand() * size, y + rand() * 5 - 1, rand() * size * 0.6, 1 + rand(), c[1 + (i % 2)])
}
function ridge(w, base, points, seed, colors) {
  const rand = random(seed)
  const heights = []
  function fractal(x0, y0, x1, y1) {
    if (x1 - x0 < 2) {
      heights[x0] = Math.round(y0)
      return
    }
    const mid = Math.floor((x0 + x1) / 2)
    const y = (y0 + y1) / 2 + (rand() - 0.5) * Math.pow(x1 - x0, 0.78) * 0.55
    fractal(x0, y0, mid, y)
    fractal(mid, y, x1, y1)
  }
  for (let i = 1; i < points.length; i++) {
    const [a, ah] = points[i - 1],
      [b, bh] = points[i]
    fractal(Math.round(a * w), base - ah, Math.round(b * w), base - bh)
  }
  for (let x = 0; x < w; x++) {
    const y = heights[x]
    const slope = heights[Math.min(x + 5, w - 1)] - heights[Math.max(0, x - 5)]
    box(x, y, 1, base - y + 1, colors[0])
    const exposed = slope > 1
    const depth = Math.floor((base - y) * (0.24 + 0.54 * rand()))
    if (exposed) line(x, y, x - depth * 0.61, y + depth, colors[1])
    if (base - y > 43) {
      const snow = (base - y - 42) * (0.3 + rand() * 0.34)
      line(x, y, x - snow * 0.7, y + snow, exposed ? colors[3] : colors[2])
      if (rand() < 0.25) box(x, y + snow + 3, 1, 2, colors[2])
    }
  }
}
export function mountains(w, horizon) {
  const rand = random(51)
  ridge(
    w,
    horizon,
    [
      [0, 31],
      [0.1, 47],
      [0.16, 32],
      [0.27, 60],
      [0.37, 30],
      [0.46, 55],
      [0.55, 26],
      [0.59, 39],
      [0.67, 22],
      [0.8, 66],
      [0.92, 36],
      [1, 31],
    ],
    63,
    ['#7360a6', '#9a6caf', '#a47bb8', '#e7a1be'],
  )
  ridge(
    w,
    horizon + 3,
    [
      [0, 16],
      [0.09, 45],
      [0.22, 17],
      [0.31, 32],
      [0.39, 17],
      [0.5, 35],
      [0.62, 6],
      [0.76, 31],
      [0.83, 24],
      [0.92, 47],
      [1, 16],
    ],
    14,
    ['#494586', '#5f5093', '#7961a3', '#a578b6'],
  )
  for (let x = 0; x < w; x++) {
    const hill = Math.floor(
      12 + 7 * Math.cos((x * 6 * Math.PI) / w) + 4 * Math.cos((x * 13 * Math.PI) / w) + rand() * 3,
    )
    box(x, horizon - hill, 1, hill + 3, '#353974')
    if (rand() < 0.35) {
      const height = Math.ceil(rand() * 6)
      box(x, horizon - hill - height, 1, height + 1, '#353974')
    }
  }
  for (let i = 0; i < w / 3; i++) {
    const x = rand() * w,
      y = horizon - rand() * 6 - 2
    const h = 2 + Math.floor(rand() * 5)
    box(x, y - h, 5, h + 2, '#34316a')
    box(x + 1, y - h - 1, 3, 1, '#422f68')
    box(x + 2, y - h - 2, 1, 1, '#422f68')
    if (rand() > 0.16) box(x + 1, y - h + 1, 1, 1, '#ffb368')
    if (rand() > 0.4) box(x + 3, y - h + 1, 1, 1, '#ffde98')
  }
}
export function lake(w, horizon, ground) {
  box(
    0,
    horizon,
    w,
    ground - horizon,
    gradient(horizon, ground, ['#ad79b3', '#695ca9', '#334489', '#1f3468']),
  )
  const rand = random(711)
  for (let i = 0; i < w * 1.8; i++) {
    const x = rand() * w,
      y = rand() * (ground - horizon)
    box(x, horizon + y, 1 + rand() * 9, 1, rand() < 0.52 ? '#ffbfba44' : '#292e7077')
    if (i % 7 === 0)
      box(w * 0.666 + (rand() - 0.5) * (14 + y * 1.1), horizon + y, rand() * 7 + 1, 1, '#ffd6929e')
  }
}
export function pine(x, y, h, seed, far = false) {
  const rand = random(seed)
  const colors = far
    ? ['#202953', '#243665', '#304379', '#3f5084']
    : ['#0b142d', '#112445', '#163555', '#20506a']
  const scale = h / 70
  box(x - scale, y - h * 0.85, 2 * scale, h * 0.85, colors[0])
  for (let j = 0; j < 7; j++) {
    const start = y - h + j * h * 0.102
    const span = h * (0.12 + j * 0.026)
    const width = h * (0.042 + j * 0.028)
    for (let i = 0; i < span; i++) {
      const radius = width * (0.12 + 0.88 * Math.pow(i / span, 1.3))
      const left = Math.round(radius * (0.8 + rand() * 0.4))
      const right = Math.round(radius * (0.75 + rand() * 0.45))
      box(x - left, start + i, left + right + 1, 1, colors[0])
      box(x - left + 1, start + i, left * 0.85, 1, colors[1])
      if (i < span * 0.72) box(x - left, start + i, Math.max(1, left * 0.5), 1, colors[2])
      if (i % 3 === 0) box(x - left - 1, start + i, Math.ceil(left * 0.4) + 1, 1, colors[3])
      if (i > span * 0.75 && i % 2 === 0) box(x + right - 2, start + i, 3, 1, colors[1])
    }
  }
}
export function hillside(w, ground, seed) {
  const rand = random(seed)
  for (let x = 0; x < w; x++) {
    const hill = 13 + Math.cos((x * 4 * Math.PI) / w) * 5 + 3 * Math.sin((x * 9 * Math.PI) / w)
    box(x, ground - hill, 1, hill + 4, '#1d3159')
    if (rand() < 0.32) pine(x, ground - hill + 4, 6 + Math.round(rand() * 18), seed + x, true)
  }
}
export function meadow(w, ground) {
  const rand = random(91)
  const road = ground + 6
  box(0, ground - 14, w, 26, gradient(ground - 14, road, ['#214259', '#226060', '#338070', '#27575a']))
  box(0, road, w, 27, gradient(road, road + 24, ['#b67770', '#d99a7c', '#bc7e73', '#815368']))
  box(0, road, w, 2, '#694456')
  box(0, road + 2, w, 1, '#e1a47f')
  for (let i = 0; i < w * 1.6; i++) {
    const x = rand() * w,
      y = rand() * 21 + 3
    box(x, road + y, rand() * 6 + 0.5, 1, ['#ae7167', '#e8ac82', '#f3bd8b', '#975f62'][i % 4])
    box(x, ground - rand() * 18 + 4, rand() * 5 + 1, 1, ['#2d6d66', '#143d50', '#58a372', '#418668'][i % 4])
  }
  for (let x = 0; x < w; x++) {
    const y = road + 22 + Math.round(rand() * 3 + 1.6 * Math.sin(x * 0.13))
    box(x, y, 1, 32, '#10273e')
    box(x, y, 1, 2, '#2f6d63')
    if (rand() < 0.3) box(x, y - 2, 1, 3, '#499267')
    if (rand() < 0.16) box(x, road - 2, 1, 3, '#69a671')
    if (rand() < 0.45) box(x, road + 25 + rand() * 10, 2, 3, '#1a4c50')
  }
}
export function flowers(x, y, count, seed) {
  const rand = random(seed)
  for (let i = 0; i < count; i++) {
    const dx = x + rand() * 26,
      dy = y - rand() * 4
    const h = 2 + rand() * 4
    line(dx, dy, dx - 1, dy - h, '#5da46b')
    box(dx, dy - 2, 2, 1, '#347361')
    if (i % 2 === 0) box(dx - 1, dy - h, 2, 2, ['#ffcd58', '#ff829b', '#c398ff'][i % 3])
  }
}
