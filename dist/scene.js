import { signboard, flag } from './heraldry.js'
import { swatches } from './looks.js'
import {
  ctx,
  use,
  box,
  oval,
  glow,
  random,
  sky,
  cloud,
  mountains,
  lake,
  hillside,
  pine,
  meadow,
  flowers,
} from './scenery.js'
import { extras, festiveLights } from './atlas.js'
import { cottage, lamp, fence, bench, landmark } from './village.js'
import { activity, companion, hamster, localSky, paintTile, regionArt, weather } from './art.js'
import { items, styles } from './city.js'

// Each layer uses the same pixel grid. The face starts at row 5 and the feet end at row 24.
const headwear = [
  ['.....xxxxxx', '....xrrraarx', '...xraaarrrrx', '...xrrrrrrrrxxx', '...xdrrddddrrrxx'],
  ['.....xxxxxx', '....xnnnnnnx', '...xnnnnnnnnx', '...xnnnnnnhnnx', '...xnnnnhhnnhx'],
  [
    '.......xx',
    '...xx..xfx..xx',
    '...xgxxgggxxgx',
    '...xgggggggggx',
    '...xgfggagggfx',
    '...xgggggggggx',
    '...xggggggggxx',
  ],
  [
    '....xxxxxxxxx',
    '....xzzzzzzzx',
    '....xzzzzzzzx',
    '....xzzzzzzzx',
    '....xzzzzzzzx',
    '....xrrrrrrrx',
    '..xxxxxxxxxxxxx',
    '..xzzzzzzzzzzzx',
  ],
  [
    '.......xxx',
    '......xWWWx',
    '.......xxx',
    '.....xxrrrxx',
    '....xraarrrrx',
    '...xrarrrrrrrx',
    '..xxxxxxxxxxxxx',
    '..xWWWWWWWWWWWx',
  ],
  [
    '....xxxxxxxxx',
    '....xfggggggx',
    '....xfggggggx',
    '....xrrrrrrrx',
    '.xxxxxxxxxxxxxxx',
    '.xfggggggggggggx',
  ],
]
const hair = [
  [],
  ['..xxx', '.xnnnx', '.xoyox', 'xnnnx', 'xnnnx', 'xnhx', '.xx'],
  ['...xxx', '..xnnnx', '.xnnnnnx', '.xnhnnx', '..xnnnnx', '...xxx'],
  ['....xx', '...xnnx', '...xnnx', '..xnnnx', '...xnhx'],
  ['..xxx', '.xnnnx', 'xnnnnnx', 'xnhhnnx', '.xnnnx', '..xxx'],
  ['...xnn', '..xnnn', '..xnnn', '..xnnn', '..xnnh', '.xnnnnx', '.xnhnnx', '.xnhnhx', '..xnhx', '...xx'],
]
const hairStart = [0, 5, 4, 4, 1, 4]
const face = ['...xnnnhsppppx', '...xnnnppppxpx', '...xnnpfsppxpx', '....xhhspppppx', '.....xdsssssx']
const jacket = [
  '.....xxxxxxx',
  '.....xoyyyox',
  '.....xxyyfyox',
  '.....xyyoyyyx',
  '.....xyooyyyx',
  '.....xssxyyox',
  '.....xxxoooxx',
  '.....xxxxxxx',
]
const bag = ['...xxx', '..xbbx', '.xbttx', '.xbttx', '.xbbbx', '.xbttx', '..xxxx']
const dragon = ['.xxxx', 'uxkkkx', '.xkxkx', 'uxkkkx', '.xkkbx', 'uxkbbx', '.xxxx']
const glasses = [
  [],
  ['......xxxxxxx', '.........xzzx'],
  ['......xxxxiixx', '.........xiWix', '..........xxx'],
  ['......xxrrrrrx', '..........xaxx'],
]
const legs = [
  [
    '....xvvvllx.....',
    '....xvvxxllx....',
    '...xvvx..xllx...',
    '..xqqx...xqqqx..',
    '..xwwx...xwwwx..',
    '...xx.....xxx...',
  ],
  [
    '.....xvvllx.....',
    '.....xvvllx.....',
    '.....xvxllx.....',
    '.....xqxllx.....',
    '.....xwxqqqx....',
    '.......xwwwx....',
  ],
  [
    '....xllvvvx.....',
    '...xllxxvvx.....',
    '..xllx..xvvx....',
    '.xqqx....xqqqx..',
    '.xwwx....xwwwx..',
    '..xx......xxx...',
  ],
  [
    '....xllxvvx.....',
    '....xllxvvx.....',
    '....xllxvvx.....',
    '....xqqxvvx.....',
    '....xwwxqqqx....',
    '.......xwwwx....',
  ],
]
const colors = {
  W: '#fff2cf',
  i: '#aaddff',
  g: '#ffcb48',
  z: '#34274e',
  k: '#72ba64',
  u: '#ffa936',
  x: '#140e2b',
  r: '#ed3e43',
  a: '#ff8461',
  d: '#8e293e',
  n: '#492336',
  p: '#ffcc8a',
  f: '#fff096',
  y: '#ffcd39',
  b: '#23416a',
  t: '#37788a',
  l: '#425c8e',
  w: '#fff4d5',
}
const shades = new Map()
function shade(color) {
  if (!shades.has(color)) {
    const channels = [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.68))
    shades.set(color, 'rgb(' + channels.join(',') + ')')
  }
  return shades.get(color)
}
export function walker(
  x,
  y,
  step,
  scale,
  ghost = false,
  villager = false,
  style,
  { asleep = false, jump = 0 } = {},
) {
  const running = step >= 0
  const glide = running && style?.Laufstil === 2
  const phase = !running || glide ? 3 : Math.floor(step) % 4
  const lift = glide ? 2 : running && phase % 2 === 0 ? (style?.Laufstil === 1 ? 2 : 0.5) : 0
  const base = Math.round(y - jump - (24 + lift) * scale)
  const cap = headwear[style?.Hut ?? 0]
  const cut = style?.Frisur ?? 0
  const mohawk = cut === 3 && style.Hut === 1
  const palette = style
    ? {
        ...colors,
        y: styles[style.Jacke],
        n: swatches.Haar[style.Haar],
        p: swatches.Haut[style.Haut],
        l: swatches.Hose[style.Hose],
        w: swatches.Schuhe[style.Schuhe],
        b: ['#23416a', '#2e7056', '#7543a6', '', '#34704c'][style.Rucksack],
        t: ['#37788a', '#55b77d', '#a079d6', '', '#75bd69'][style.Rucksack],
      }
    : { ...colors }
  palette.s = shade(palette.p)
  palette.h = shade(palette.n)
  palette.o = shade(palette.y)
  palette.v = shade(palette.l)
  palette.q = shade(palette.w)
  if (villager) {
    palette.r = '#64c9b2'
    palette.y = '#bc91fc'
  }
  if (ghost) {
    const tone = style?.Geist ?? 0
    for (const code of Object.keys(palette))
      palette[code] =
        code === 'x'
          ? swatches.Geist[tone]
          : 'pwyf'.includes(code)
            ? '#f0ffff'
            : ['#38a6bf', '#9264c4', '#d18c31'][tone]
  }
  ctx.save()
  ctx.globalAlpha = ghost ? 0.77 : 1
  oval(x, y, Math.round(8 * scale), 2, ghost ? '#75faff70' : '#29193787')
  // Adjacent cells share their rounded edge, even at fractional scales.
  function layer(rows, start) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]
      const top = base + Math.round((start + j) * scale)
      const bottom = base + Math.round((start + j + 1) * scale)
      for (let i = 0; i < row.length; ) {
        const code = row[i]
        let end = i + 1
        while (row[end] === code) end++
        if (code !== '.') {
          const left = Math.round(x + (i - 8) * scale)
          const right = Math.round(x + (end - 8) * scale)
          box(left, top, right - left, bottom - top, palette[code])
        }
        i = end
      }
    }
  }
  layer(legs[phase], 18)
  if (style?.Rucksack !== 3) layer(style?.Rucksack === 4 ? dragon : bag, 10)
  layer(jacket, 10)
  if (style?.Jacke === 11) layer(['.......fffff'], 13)
  layer(face, 5)
  if (asleep) layer(['...........p', '..........xx'], 6)
  layer(cap, 5 - cap.length)
  if (mohawk) {
    layer(
      ['......xx.xx', '.....xnnxnnx', '....xnnnnnnnx', '....xnnnnnnnx', '....xnnnnnnnx', '....xhhhnnhhx'],
      -2,
    )
  } else {
    layer(hair[cut], hairStart[cut])
  }
  layer(glasses[style?.Brille ?? 0], 6)
  ctx.restore()
  return base + Math.round((mohawk ? -2 : 5 - cap.length) * scale)
}
function cat(x, y, t) {
  box(x - 6, y - 5, 10, 5, '#301e39')
  box(x, y - 9, 6, 7, '#301e39')
  box(x, y - 10, 1, 3, '#301e39')
  box(x + 5, y - 10, 1, 3, '#301e39')
  if (t % 4 > 0.15) for (const dx of [1, 4]) box(x + dx, y - 7, 1, 1, '#ffd86a')
  box(x - 7, y - 6, 2, 4, '#301e39')
  box(x - 9, y - 7 + Math.sin(t * 3), 3, 2, '#301e39')
  box(x - 5, y - 5, 4, 1, '#945262')
}
function layer(w, h, draw) {
  const cache = document.createElement('canvas')
  cache.width = w
  cache.height = h
  use(cache.getContext('2d'))
  draw()
  return cache
}
const wrap = (v, length) => ((v % length) + length) % length
export function createScene(canvas, marker) {
  const screen = canvas.getContext('2d', { alpha: false })
  let w, h, ground, horizon, background, peaks, water, trees, grass, front
  let scale = 1,
    light = 0.85,
    distance = 0,
    lastTime = 0
  let villageOffset = 0,
    displayLevel = 0,
    lastDemo = false
  let confetti = [],
    nextBurst = 0
  let lastRegion = -1
  let skyKey = '',
    stridePhase = 0
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    scale = Math.max(1, Math.min(canvas.clientWidth / 410, canvas.clientHeight / 223))
    scale = Math.max(scale, canvas.clientHeight / 330)
    w = canvas.width = Math.round(canvas.clientWidth / scale)
    h = canvas.height = Math.round(canvas.clientHeight / scale)
    ground = h - 43
    horizon = ground - 52
    background = layer(w, h, () => sky(w, h, horizon))
    skyKey = ''
    peaks = layer(w, h, () => mountains(w, horizon))
    water = layer(w, h, () => lake(w, horizon, ground))
    trees = layer(w, h, () => hillside(w, ground, 9))
    grass = layer(w, h, () => meadow(w, ground))
    front = layer(w, h, () => {
      const rand = random(992)
      for (let i = 0; i < w / 3; i++) {
        const x = rand() * w,
          y = ground + 40 + rand() * 7
        oval(x, y, 2 + (i % 8), 2 + (i % 5), i % 2 ? '#0c1932' : '#10203a')
        if (i % 8 === 0) flowers(x, y - 3, 4, i)
      }
    })
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  function scroll(layer, offset) {
    const x = -Math.floor(wrap(offset, w))
    ctx.drawImage(layer, x, 0)
    if (x !== 0) ctx.drawImage(layer, x + w, 0)
  }
  function burst(x, y) {
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4,
        v = 15 + Math.random() * 40
      confetti.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 25,
        life: 1.55,
        color: ['#ffda53', '#fc718f', '#77ffe2', '#fff6c1'][i % 4],
      })
    }
  }
  function draw(t, state) {
    const dt = Math.min(0.1, t - lastTime)
    lastTime = t
    const { speed, level, delta, ghostSpeed, paused } = state
    const { city, climate } = state
    const { phase, season } = climate
    const region = city.region
    if (skyKey !== phase + '-' + region) {
      skyKey = phase + '-' + region
      background = layer(w, h, () =>
        phase >= 5 && region < 6 ? sky(w, h, horizon) : localSky(w, horizon, phase, region),
      )
    }
    light += ((paused ? state.power : speed ? Math.min(1, 0.74 + speed * 0.08) : 0.88) - light) * dt * 1.1
    const streetLight =
      state.bpm && city.pulse ? light * (0.86 + 0.14 * Math.sin((t * state.bpm * Math.PI) / 30)) : light
    distance += speed * dt * 6
    if (speed) stridePhase += dt * (state.cadence ? state.cadence / 30 : speed * 1.92)
    state.stridePhase = stridePhase
    use(screen)
    ctx.drawImage(background, 0, 0)
    if (region < 8)
      for (let i = 0; i < 9; i++) {
        const x = wrap(i * w * 0.283 + t * ((i % 3) + 0.45), w + 130) - 65
        cloud(x, horizon * (0.28 + ((i * 37) % 57) / 100), 24 + i * 4, i + 94, true)
      }
    if (region < 8)
      for (let i = 0; i < 6; i++)
        cloud(wrap(i * w * 0.29 + t * 1.3, w + 105) - 53, horizon - 22 - (i % 3) * 9, 45, i + 22, false)
    scroll(peaks, distance * 0.032)
    if (level >= 10 && !region) {
      const rand = random(230)
      for (let i = 0; i < w / 10; i++) {
        const x = wrap(i * 11 - distance * 0.055, w),
          height = 10 + rand() * 27
        box(x, horizon - height, 10, height, '#29275a')
        for (let j = 0; j < height - 5; j += 4) box(x + 2, horizon - height + 3 + j, 5, 1, '#ed997a')
      }
    }
    ctx.drawImage(water, 0, 0)
    for (let i = 0; i < 24; i++)
      box(
        w * 0.666 + Math.sin(i * 9 + t * 0.48) * 19,
        horizon + 2 + ((i * 29) % 27),
        2 + Math.sin(t + i),
        1,
        '#ffecb299',
      )
    if (region < 8) scroll(trees, distance * 0.17)
    else {
      box(0, horizon, w, ground - horizon, '#362e66aa')
      for (let i = 0; i < 42; i++) {
        const x = wrap(i * 73 - distance * 0.17, w)
        const y = horizon + 5 + ((i * 19) % 32)
        oval(x, y, 3 + (i % 6), 1 + (i % 2), '#241f4b')
        box(x - 3, y + 1, 6, 1, '#b3a5de')
      }
    }
    if (phase <= 3 && region < 6) box(0, horizon - 6, w, ground - horizon + 6, '#73d3ed2e')
    if (region) regionArt(w, ground, horizon, t, distance, region)
    const forestWidth = Math.max(w, 390)
    for (const [location, size] of [
      [0, 96],
      [0.08, 69],
      [0.14, 84],
      [0.28, 56],
      [0.32, 68],
      [0.37, 42],
      [0.79, 48],
      [0.84, 75],
      [0.89, 90],
      [0.97, 73],
      [1.04, 114],
    ]) {
      const x = wrap(location * forestWidth - distance * 0.34 + 35, forestWidth + 70) - 35
      if (region < 3) pine(x, ground - 11, size, Math.round(location * 871), true)
    }
    scroll(grass, distance)
    if (region >= 8) {
      box(0, ground - 14, w, 60, '#4d4384a8')
      for (const dy of [7, 28]) {
        box(0, ground + dy, w, 1, '#91e3e7')
        for (let i = 0; i < w + 50; i += 48)
          box(wrap(i - distance, 48 * Math.ceil((w + 50) / 48)), ground + dy - 1, 6, 2, '#f5fff7')
      }
    }
    if ((season === 4 && region <= 2) || climate.weather === 4 || region === 2) {
      box(0, ground + 3, w, 3, '#cedaec')
      for (let i = 0; i < w; i += 5) box(i, ground + 4 + Math.sin(i) * 2, 4, 2, '#edf6ff')
    }
    const mainStreet = Math.max(w, 390)
    const townLevel = region ? 0 : Math.min(level, 9)
    const built = region
      ? []
      : Object.values(city.plots).filter(
          (p) => items[p.name] && !['Hamsterrad', 'Laterne'].includes(p.name) && !p.original,
        )
    const length = mainStreet + townLevel * 136 + 180 + built.length * 70
    // Frame the newly built landmark before scrolling it past the player.
    if (level !== displayLevel || state.demo !== lastDemo || lastRegion !== region) {
      if (state.demo !== lastDemo) confetti = []
      lastRegion = region
      const focus = region || level === 0 || level === 10 ? 0 : mainStreet + (level - 0.5) * 136 - w * 0.72
      villageOffset = focus - distance
      displayLevel = level
      lastDemo = state.demo
    }
    const pos = (x) => Math.round(wrap(x - distance - villageOffset + 90, length) - 90)
    const home = pos(w * 0.22)
    // Keep the text above the runner and wheel. In portrait mode it also clears the roof.
    const signOffset = Math.min(115, Math.floor(w * 0.78) - 56)
    const pole = pos(region ? w * 0.72 : Math.max(w * 0.72, w * 0.22 + signOffset + 65))
    const y = ground - 2
    if (region < 8)
      for (const [start, width] of [
        [0.025, 0.16],
        [0.27, 0.14],
        [0.59, 0.12],
        [0.87, 0.13],
      ]) {
        const x = pos(w * start)
        fence(x, y - 2, Math.floor(w * width))
      }
    const clearing = pos(length - 88)
    if (region < 3) {
      pine(clearing - 44, y - 4, 56, 77)
      pine(clearing + 31, y - 4, 71, 503)
      fence(clearing - 36, y - 2, 57)
      flowers(clearing - 7, y + 6, 10, 87)
    }
    if (region < 3)
      for (const [offset, height] of [
        [0.04, 104],
        [0.105, 72],
        [0.915, 84],
        [0.984, 116],
      ]) {
        const x = pos(w * offset)
        const wind = climate.weather === 6 ? Math.round(Math.sin(t * 2 + offset) * 2) : 0
        pine(x + wind, y, height, Math.floor(offset * 143))
        if (season === 4)
          for (let j = 0; j < 6; j++)
            box(x + wind - 2 - j, y - height + j * height * 0.13 + 5, j * 2 + 4, 2, '#adc7dc')
        if (season === 3 || season === 1)
          oval(x, y - height * 0.4, 13, 21, season === 3 ? '#ae472fbb' : '#e798b177')
        flowers(x - 7, y + 6, 10, 12)
      }
    festiveLights(ctx, w, ground)
    if (!region && home > -60 && home < w + 50) {
      for (let j = 0; j < 7; j++) {
        const age = (t * 0.24 + j / 7) % 1
        ctx.globalAlpha = 0.46 * (1 - age)
        oval(
          home - 24 + age * 15 + Math.sin(age * 10) * 3,
          y - 69 - age * 32,
          3 + Math.floor(age * 5),
          2 + Math.floor(age * 3),
          '#d0b1c9',
        )
      }
      ctx.globalAlpha = 1
      cottage(home, y, light, 0, city.design)
      if (city.design) flag(ctx, city.design, home + 34, y - 31, city.preferences.calm ? 0 : t)
      if (season === 4) box(home - 28, y - 65, 44, 3, '#e1e9fa')
      if (season === 2) box(home - 34, y - 5, 22, 1, '#ffee64')
    }
    if (region) {
      const outpost = pos(w * 0.24)
      ctx.save()
      ctx.translate(outpost, y)
      ctx.scale(2, 2)
      paintTile(
        ctx,
        {
          name: [
            '',
            'Hütte',
            'Bahnhof',
            'Café',
            'Hafen',
            'Fabrik',
            'Hochhaus',
            'Flughafen',
            'Mondbasis',
            'Labor',
            'Hamsterrad',
          ][region],
          level: city.missions[region] + 1,
        },
        0,
        0,
        t,
      )
      ctx.restore()
    }
    if (!region && city.design && city.townLabel && !city.founding?.active)
      signboard(
        ctx,
        city.design,
        city.townLabel,
        city.people,
        pos(w * 0.22 + signOffset),
        y,
        signOffset < 113 ? 70 : 31,
      )
    activity(w, ground, horizon, t, state, phase)
    lamp(pole, y + 2, streetLight)
    const seat = pos(w * 0.81)
    if (region < 8) bench(seat, y + 2)
    if (region < 8) cat(seat + 6, y - 5, t)
    for (let i = 1; i <= townLevel; i++) {
      const x = pos(mainStreet + (i - 0.5) * 136)
      if (x < -90 || x > w + 90) continue
      landmark(i, x, y, t * light, light)
      lamp(x - 53, y + 1, streetLight)
      const dancing = (i === 3 && light > 0.35) || state.celebrate
      if (phase < 6 || dancing)
        walker(x + 27, y + 4 + (dancing ? Math.sin(t * 9) * 3 : 0), speed ? t * 4 : -1, 0.75, false, true)
      flowers(x - 54, y + 6, 10, i)
    }
    if (region < 8)
      for (const offset of [0.08, 0.12, 0.26, 0.34, 0.61, 0.87, 0.94])
        flowers(pos(w * offset), y + 7, 11, Math.floor(offset * 107))
    built.forEach((plot, index) => {
      const x = pos(mainStreet + Math.min(level, 9) * 136 + index * 70 + 35)
      if (x < -35 || x > w + 35) return
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(2, 2)
      paintTile(ctx, plot, 0, 0, t)
      ctx.restore()
    })
    if (region < 8 && phase < 6 && !state.celebrate) {
      const friend = pos(0.32 * w + Math.sin(t * 0.6) * 11)
      walker(paused ? seat - 7 : friend, paused ? y - 2 : y + 5, paused ? -1 : t * 4, 0.75, false, true)
      if (phase < 5) companion(friend - 13, y + 4, 2, t * 6)
      if (t % 28 < 7) companion(pos(w * 0.16 + (t % 28) * 8), y + 3, 3, t * 10)
    }
    hamster(w * 0.61, y + 6, t, state)
    if (state.celebrate) {
      for (const dx of [-41, 42]) {
        walker(w / 2 + dx, y + 4 - Math.abs(Math.sin(t * 9)) * 5, t * 7, 0.86, false, true)
      }
    }
    for (let i = 0; i < 21; i++) {
      const x = wrap(i * 67 + Math.sin(t * 0.8 + i) * 6 - distance * 0.75, w)
      const fy = ground - 1 - ((i * 13) % 31) + Math.sin(t + i) * 4
      if (Math.sin(t * 1.7 + i * 2) > 0.12) {
        box(x, fy, 1, 1, '#fff37c')
        glow(x, fy, 4, '#ffda4666')
      }
    }
    extras(ctx, w, ground, t, state)
    const foot = ground + 19
    if (delta !== null) {
      const offset = delta * 3.1 + 23 * Math.tanh((delta - 0.25) * 5)
      const ghostX = w / 2 - Math.max(-w * 0.4, Math.min(w * 0.4, offset))
      walker(
        ghostX,
        foot - 8,
        ghostSpeed ? t * ghostSpeed * 1.9 : -1,
        1.35,
        !state.onlineStyle,
        false,
        state.onlineStyle || city.style,
      )
    }
    if (city.style.Begleiter) companion(w / 2 - 24, foot, city.style.Begleiter, speed ? stridePhase : 0)
    const top = walker(w / 2, foot, speed ? stridePhase : -1, 1.5, false, false, city.style)
    marker.style.bottom = ((h - top + 4) / h) * 100 + '%'
    if (region < 8) scroll(front, distance * 1.24)
    weather(w, h, ground, t, state)
    if (state.celebrate && t >= nextBurst) {
      burst(w / 2, ground - 46)
      if (level >= 8) burst(w * 0.3, horizon * 0.45)
      nextBurst = t + 0.65
    }
    for (const p of confetti) {
      p.x += dt * p.vx
      p.y += dt * p.vy
      p.vy += dt * 57
      p.life -= dt
      box(p.x, p.y, 2, 2, p.color)
    }
    confetti = confetti.filter((p) => p.life > 0)
  }
  return draw
}
