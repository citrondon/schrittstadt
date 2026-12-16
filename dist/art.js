import { paints, crest } from './heraldry.js'
import { swatches } from './looks.js'
import { box, oval, line, ctx, glow, gradient, random, use, pine } from './scenery.js'
import { worlds, items, tier } from './city.js'
const ink = '#160f30',
  cream = '#fff2ca'
export function hamster(x, y, t, state) {
  const rank = state.city.previewTier ?? tier(state.city.meters)
  const { speed, celebrate, coffee, city } = state
  const look = city.style
  // Only the automatic costume inherits clothes from the current level.
  const costume = look.Kostüm || (rank === 7 ? 1 : rank === 9 ? 3 : 0)
  const hat = look.Mütze === 1 || look.Mütze === 2
  const rim = look.Laufrad ? swatches.Laufrad[look.Laufrad] : rank > 0 ? '#84c2de' : '#df8c4c'
  const spin = state.stridePhase
  oval(x, y + 1, 19, 3, '#15183488')
  box(x - 14, y - 4, 28, 5, ink)
  box(x - 12, y - 3, 24, 2, rim)
  const cy = y - 19
  oval(x, cy, 18, 18, ink)
  oval(x, cy, 16, 16, rim)
  oval(x, cy, 14, 14, '#483050')
  oval(x, cy, 13, 13, '#1c1c3e')
  for (let i = 0; i < 12; i++) {
    const a = spin * 0.28 + (Math.PI * i) / 6
    const px = x + Math.sin(a) * 15,
      py = cy + Math.cos(a) * 15
    line(x, cy, px, py, '#53405b')
    box(px - 1, py - 1, 2, 2, rank > 4 ? '#71fff7' : cream)
  }
  if (rank >= 3) {
    box(x + 15, y - 16, 13, 16, ink)
    box(x + 17, y - 14, 9, 12, '#58699a')
    for (let i = 0; i < 3; i++) box(x + 18, y - 5 - i * 3, 7, 2, speed ? '#71f591' : '#38457b')
    if (rank >= 5) {
      for (let j = 0; j < 4; j++)
        line(
          x + 21,
          y - 20,
          x + 21 + Math.cos(spin + j * 1.57) * 6,
          y - 20 + Math.sin(spin + j * 1.57) * 6,
          cream,
          2,
        )
    }
  }
  const jump = celebrate ? Math.abs(Math.sin(t * 8)) * 5 : speed ? Math.sin(spin * 2) * 1.5 : 0
  const sy = y - 13 - Math.round(jump)
  oval(x - 2, sy, 9, 6, ink)
  oval(
    x - 2,
    sy,
    8,
    5,
    look.Fell
      ? ['', '#373044', '#d4e5fc', '#884034', '#b99066', '#68768d', '#63322a', '#e98364'][look.Fell]
      : rank >= 8
        ? '#96bfea'
        : '#dc7a3d',
  )
  for (const dx of [-5, 4]) {
    const ear = sy - 8
    oval(x + dx, ear, 3, 3, ink)
    oval(x + dx, ear, 2, 2, '#ffb185')
    box(x + dx - 1, sy + 5 + (speed ? Math.sin(spin * 2 + dx) : 0), 4, 2, '#f8a27a')
  }
  oval(x + 1, sy - 3, 8, 6, ink)
  oval(x + 1, sy - 3, 7, 5, swatches.Fell[look.Fell])
  oval(x + 1, sy, 7, 3, cream)
  oval(x, sy + 2, 5, 3, rank >= 6 ? '#32324b' : cream)
  for (const dx of [-3, 5]) {
    if (look.Fell === 1) {
      oval(x + dx, sy - 3, 2, 2, '#44384c')
    }
    const awake = speed || coffee || celebrate
    box(x + dx, sy - 4, 2, awake ? 3 : 1, ink)
    if (awake) box(x + dx, sy - 4, 1, 1, cream)
    if (costume === 1 && dx === -3) {
      line(x - 6, sy - 6, x - 1, sy - 3, ink)
      box(x - 5, sy - 5, 5, 3, ink)
      box(x - 4, sy - 2, 3, 1, ink)
      box(x - 4, sy - 5, 2, 1, '#756881')
    }
  }
  box(x + 1, sy - 1, 2, 1, '#b34752')
  if (rank >= 6) box(x, sy + 2, 2, 3, '#ff485a')
  if (costume === 2) {
    // A selected hat takes the place of the pointed hat. Keep the magic cape visible.
    box(x - 10, sy, 3, 5, '#8556cf')
    box(x - 11, sy + 3, 3, 2, '#c091ff')
    if (!hat) {
      for (let i = 0; i < 7; i++) box(x - i, sy - 14 + i, i * 2 + 1, 1, '#ac78ed')
      box(x - 7, sy - 8, 15, 2, '#7346ac')
      box(x - 1, sy - 11, 2, 2, '#ffe260')
    }
    box(x - 11, sy - 4, 3, 1, '#ffe260')
    box(x - 10, sy - 5, 1, 3, '#ffe260')
  } else if (costume === 3) {
    const top = sy - (look.Mütze === 2 ? 16 : 12)
    box(x - 8, top, 17, 1, '#a2edfc')
    for (const dx of [-9, 9]) {
      box(x + dx, top + 1, 1, sy - top, '#b7edff')
      box(x + dx - 1, sy - 4, 3, 4, '#69bddf')
    }
    box(x + 6, top + 2, 2, 1, cream)
  } else if (!hat && (costume === 1 || rank === 2)) {
    box(x - 5, sy - 7, 13, 2, '#ff4549')
    if (costume === 1) box(x - 7, sy - 8, 3, 2, '#ff4549')
  } else if (!hat && !costume && (rank === 4 || celebrate)) {
    box(x - 6, sy - 10, 13, 4, '#ffbb34')
    box(x - 8, sy - 7, 17, 2, '#ffe260')
  }
  if (look.Halstuch) {
    const color = swatches.Halstuch[look.Halstuch]
    box(x - 6, sy + 1, 13, 2, color)
    box(x - 7, sy + 2, 3, 4, color)
    if (look.Halstuch === 4) box(x + 1, sy + 1, 2, 2, '#fd6454')
  }
  if (look.Mütze === 1) {
    oval(x - 1, sy - 9, 6, 2, '#d33a59')
    box(x - 2, sy - 12, 2, 2, cream)
  }
  if (look.Mütze === 2) {
    box(x - 5, sy - 9, 12, 2, ink)
    box(x - 3, sy - 14, 8, 6, ink)
    box(x - 3, sy - 11, 8, 1, '#fdb44b')
  }
  if (look.Mütze === 3) {
    for (let j = 0; j < 4; j++)
      oval(x - 5 + 2 * Math.cos(j * 1.57), sy - 8 + 2 * Math.sin(j * 1.57), 1, 1, '#ff81b7')
    box(x - 6, sy - 9, 2, 2, '#ffda4e')
  }
  if (coffee && !speed) {
    box(x + 5, sy + 1, 6, 5, cream)
    box(x + 10, sy + 2, 2, 2, cream)
    box(x + 6, sy, 4, 1, '#a34525')
    box(x + 7 + Math.sin(t * 3), sy - 3, 1, 2, cream)
  }
  if (city.bonus.includes('Futternapf')) {
    box(x - 20, y - 3, 7, 4, '#de5162')
    box(x - 19, y - 4, 5, 2, '#ffc460')
  }
  if ((!speed && t % 11 < 3) || celebrate) {
    ctx.font = '9px Jersey'
    ctx.textAlign = 'center'
    const caption = celebrate ? 'Juhu!' : coffee ? 'Kaffee!' : 'Zzz'
    if (state.captionBackground) {
      const half = Math.ceil(ctx.measureText(caption).width / 2) + 2
      box(x - half, y - 46, half * 2, 9, state.captionBackground)
    }
    ctx.fillStyle = cream
    ctx.fillText(caption, x, y - 39)
  }
}

export function paintTile(context, plot, x, y, t = 0, design) {
  const prior = ctx
  use(context)
  ctx.save()
  ctx.translate(x, y)
  const name = plot.name
  const item = items[name]
  const category = item?.category ?? 5
  const roof = [
    '#559357',
    '#d55e4d',
    '#ebae36',
    '#7aa43b',
    '#7383ad',
    '#ca5384',
    '#389db3',
    '#8b70ce',
    '#d59239',
  ][category]
  if (name === 'Zuhause' && design) {
    box(-10, -13, 20, 13, ink)
    box(-9, -12, 18, 11, paints.Fassade[design.Fassade])
    for (let j = 0; j < 7; j++) box(-12 + j, -13 - j, 24 - j * 2, 1, paints.Dach[design.Dach])
    box(2, -8, 5, 8, paints.Tür[design.Tür])
    box(-8, -8, 6, 5, '#ffdb71')
    for (let x = -10; x < 0; x += 3) box(x, -2, 2, 2, paints.Garten[design.Garten])
    crest(ctx, design, 5, -17, 0.64)
  } else if (name === 'Baum' || name === 'Park') pine(0, 0, 20, 7)
  else if (name === 'See' || name === 'Brücke') {
    oval(0, -6, 11, 6, '#4084ae')
    box(-6, -8, 8, 1, '#8bdaf3')
    if (name === 'Brücke') box(-11, -6, 22, 4, '#cf8b5a')
  } else if (name === 'Straße' || name === 'Weg') {
    box(-12, -10, 24, 8, name === 'Weg' ? '#d2966d' : '#4e586e')
    if (name === 'Straße') for (let j = -10; j < 12; j += 7) box(j, -7, 4, 1, cream)
  } else if (name === 'Laterne') {
    box(-1, -16, 2, 16, ink)
    box(-3, -19, 6, 7, ink)
    box(-2, -18, 4, 5, '#ffdf79')
    glow(0, -15, 9, '#feaf6255')
  } else if (name === 'Bank' || name === 'Garten') {
    box(-8, -9, 16, 7, '#88524c')
    box(-8, -6, 16, 2, '#ffcd79')
    if (name === 'Garten') for (let i = -6; i < 8; i += 4) oval(i, -10, 2, 2, '#f37591')
  } else if (name === 'Hamsterrad' || name === 'Freizeitpark' || name === 'Jahrmarkt') {
    oval(0, -10, 10, 10, ink)
    oval(0, -10, 9, 9, '#fdac59')
    oval(0, -10, 7, 7, '#433053')
    for (let j = 0; j < 6; j++)
      line(0, -10, Math.cos(j * 1.047 + t) * 8, -10 + Math.sin(j * 1.047 + t) * 8, cream)
    oval(1, -6, 4, 3, '#ffa354')
    box(2, -7, 1, 1, ink)
  } else {
    const levels = plot.level + (name === 'Hochhaus' ? 2 : name === 'Wohnblock' ? 1 : 0)
    const h = 7 + levels * 3
    box(-10, -h, 20, h, ink)
    box(-9, -h + 1, 18, h - 2, '#f6b777')
    box(4, -h + 1, 5, h - 2, '#bc7466')
    for (let k = 0; k < levels; k++) for (let j = -7; j < 8; j += 6) box(j, -h + 2 + 3 * k, 3, 2, '#38445e')
    box(-2, -5, 4, 5, ink)
    for (let j = 0; j < 6; j++) box(-11 + j, -h - j, 22 - j * 2, 1, roof)
    box(-6, -h - 6, 12, 1, cream)
    if (category === 4 || name === 'Kraftwerk') box(5, -h - 9, 3, 8, ink)
    if (category === 7 || name === 'Mondbasis') oval(0, -h - 4, 6, 4, '#8de1e0')
    if (name === 'Windrad' || name === 'Mühle' || name === 'Windmühle')
      for (let i = 0; i < 4; i++)
        line(0, -14, Math.cos(t + i * 1.57) * 9, -14 + Math.sin(t + i * 1.57) * 9, cream, 2)
    if (name === 'Solaranlage') box(-8, -h - 4, 16, 4, '#4478ac')
    if (name === 'Batterie') box(-6, -h + 1, 12, 4, '#67ea8b')
  }
  ctx.restore()
  use(prior)
}

export function companion(x, y, kind, t) {
  const color = ['', '#514764', '#d18949', '#ed7238'][kind]
  const dy = Math.sin(t) * 1.4
  oval(x, y - 4 + dy, 6, 3, color)
  oval(x + 4, y - 8 + dy, 4, 3, color)
  box(x + 1, y - 12 + dy, 2, 3, color)
  box(x + 6, y - 12 + dy, 2, 3, color)
  box(x + 6, y - 8 + dy, 1, 1, ink)
  box(x + 7, y - 7 + dy, 2, 2, cream)
  line(x - 4, y - 5 + dy, x - 9, y - 9 + dy, color, kind === 3 ? 4 : 2)
  if (kind === 3) box(x - 9, y - 10 + dy, 3, 2, cream)
  for (const dx of [-4, 3]) box(x + dx + Math.sin(t + dx * 2) * 1.5, y - 3, 2, 3, ink)
}
export function localSky(w, horizon, phase, region) {
  const day = phase === 2 || phase === 3
  const colors =
    region >= 8
      ? ['#090b27', '#482269', '#8972cc']
      : region === 6
        ? ['#13113a', '#542781', '#ff64b7']
        : day
          ? ['#256abb', '#5aaee1', '#ffdfa0']
          : phase === 1
            ? ['#483c94', '#ef839b', '#ffd691']
            : ['#302565', '#b45899', '#ffa36c']
  box(0, 0, w, horizon + 6, gradient(0, horizon + 6, colors))
  const rand = random(991)
  if (!day || region >= 6)
    for (let i = 0; i < w * 0.53; i++) box(rand() * w, rand() * horizon * 0.7, 1, 1, '#ffeacfaa')
  const x = w * 0.667,
    y = horizon * (day ? 0.32 : 0.48)
  glow(x, y, 48, '#ffc66666')
  oval(x, y, 16, 16, region >= 8 ? worlds[region][5] : '#fff1af')
  if (region >= 8) for (let i = 0; i < 3; i++) line(x - 26, y + 6 + i, x + 26, y - 7 + i, '#d7adff')
}

export function regionArt(w, ground, horizon, t, distance, region) {
  const color = worlds[region][5]
  const rand = random(371)
  const h = ground - 12
  const span = (Math.ceil(w / 100) + 1) * 104
  const position = (v) => ((((v - distance * 0.26) % span) + span) % span) - 50
  for (let i = 0; i < Math.ceil(w / 100) + 1; i++) {
    const x = position(i * 104)
    ctx.save()
    if (region !== 2 && region !== 6) {
      const size = [0.71, 1, 0.54, 0.83][i % 4]
      ctx.translate(x, h)
      ctx.scale(size, size)
      ctx.translate(-x, -h)
    }
    switch (region) {
      case 1:
        pine(x, h, 75 + rand() * 53, i + 3)
        for (let n = 0; n < 6; n++) box(x - 12 + rand() * 26, h - 35 + rand() * 31, 2, 2, '#b4ff9b')
        break
      case 2:
        box(x, h - 68, 3, 68, '#45476d')
        line(x, h - 65, x + 104, h - 65, '#536582')
        box(x + ((t * 6) % 104), h - 63, 12, 9, '#e35248')
        box(x + ((t * 6) % 104) + 1, h - 62, 10, 4, '#beeeff')
        break
      case 3:
        for (let j = 0; j < 49; j++) {
          box(x - j, h - 48 + j, 2 * j + 1, 1, '#b66a52')
          box(x - j, h - 48 + j, j + 1, 1, '#efb967')
        }
        box(x - 4, h - 11, 8, 11, ink)
        break
      case 4:
        line(x, h, x + 7, h - 51, '#693946', 4)
        for (let j = 0; j < 7; j++)
          line(x + 8, h - 50, x + 8 + Math.cos(j) * 20, h - 50 + Math.sin(j) * 10, '#318570', 5)
        oval(x + 10, h - 46, 3, 3, '#a05a43')
        break
      case 5:
        for (let j = 0; j < 57; j++) box(x - 8 - j * 0.8, h - 56 + j, 17 + j * 1.6, 1, '#502f53')
        line(x, h - 56, x - 18, h - 18, '#ff8b38', 3)
        glow(x, h - 55, 26, '#ff471f88')
        for (let j = 0; j < 6; j++) box(x + rand() * 12, h - 56 - ((t * 8 + j * 4) % 30), 2, 2, '#ff9b39')
        break
      case 6:
        for (let j = 0; j < 5; j++) {
          const height = 25 + Math.floor(rand() * 54)
          box(x + j * 20, h - height, 19, height, '#24244f')
          for (let k = 3; k < height; k += 5)
            box(x + j * 20 + 2, h - height + k, 15, 2, j % 2 ? '#5ad6da' : color)
        }
        break
      case 7:
        oval(x, h - 45 + Math.sin(t) * 4, 32, 8, '#eeceff')
        oval(x + 11, h - 52 + Math.sin(t) * 4, 16, 10, '#ffe5f3')
        line(x, h - 65, x, h - 83, ink)
        box(x, h - 83, 15, 8, '#f58077')
        break
      case 8:
        oval(x, h - 9, 26, 21, '#92b9e2')
        box(x - 27, h - 7, 54, 10, '#535580')
        box(x - 17, h - 17, 34, 6, '#324767')
        box(x - 4, h - 10, 8, 11, ink)
        break
      case 9:
        box(x - 4, h - 44, 9, 44, '#beadf1')
        oval(x, h - 44, 24, 13, '#984da9')
        for (let j = 0; j < 8; j++) oval(x - 15 + rand() * 30, h - 49 + rand() * 9, 2, 2, color)
        break
      case 10:
        if (i % 2 === 0) {
          const cy = h - 70 + Math.sin(t + i) * 6
          glow(x, cy, 34, '#b2f3ff66')
          oval(x, cy, 10, 10, '#4ba5d6')
          oval(x + 2, cy - 2, 8, 7, '#90e5ff')
          for (let j = 0; j < 3; j++) line(x - 17, cy + 5 + j, x + 17, cy - 6 + j, cream)
          break
        }
        oval(x, h - 45, 26, 26, '#ce85ad')
        oval(x, h - 45, 23, 23, '#44254d')
        for (let j = 0; j < 8; j++)
          line(x, h - 45, x + Math.cos(t + j * 0.785) * 24, h - 45 + Math.sin(t + j * 0.785) * 24, color, 2)
        oval(x, h - 45, 6, 6, '#ffb566')
        oval(x, h - 45, 4, 4, cream)
        for (let j = 0; j < 8; j++) {
          const a = t + j * 0.785
          oval(x + Math.cos(a) * 25, h - 45 + Math.sin(a) * 25, 3, 3, ink)
          oval(x + Math.cos(a) * 25, h - 45 + Math.sin(a) * 25, 2, 2, j % 2 ? '#89fff2' : cream)
        }
        line(x, h - 45, x - 13, h, ink, 3)
        line(x, h - 45, x + 13, h, ink, 3)
        break
    }
    ctx.restore()
  }
}

export function activity(w, ground, horizon, t, state, phase) {
  const { city, event } = state
  const day = phase < 5 && city.region < 8
  const x = ((t * 8) % (w + 66)) - 30
  if (day || event === 9)
    for (let j = 0; j < (event === 9 ? 8 : 3); j++) {
      const dx = x - j * 10,
        y = event === 9 ? ground + 14 : horizon + 5 + Math.sin(t + j)
      oval(dx, y, 4, 2, '#ffd952')
      oval(dx + 3, y - 3, 2, 2, '#ffe676')
      box(dx + 5, y - 3, 2, 1, '#ef8732')
    }
  if (day && t % 55 < 13) {
    const dx = ((t % 55) * (w + 80)) / 13 - 40
    box(dx, ground - 14, 22, 11, '#aa4b52')
    box(dx + 16, ground - 10, 13, 7, '#f79d42')
    box(dx + 20, ground - 12, 6, 5, '#a2def3')
    for (const n of [4, 23]) oval(dx + n, ground - 3, 3, 3, ink)
  }
  if (day && t % 40 > 24) {
    const dx = w + 20 - (((t % 40) - 24) * (w + 50)) / 16
    for (const offset of [-6, 6]) {
      oval(dx + offset, ground, 4, 4, ink)
      oval(dx + offset, ground, 3, 3, '#548782')
      line(dx + offset, ground, dx, ground - 6, '#ffa257')
    }
    box(dx - 3, ground - 12, 5, 7, '#8b64dd')
    oval(dx - 2, ground - 14, 3, 3, '#ffce98')
  }
  if (t % 90 < 28 && day) {
    const bx = ((t % 90) * (w + 30)) / 28 - 15
    oval(bx, horizon * 0.52, 9, 11, '#bd4a61')
    oval(bx, horizon * 0.52, 4, 11, '#ffbe61')
    box(bx - 3, horizon * 0.52 + 12, 6, 4, '#6d4151')
  }
  if (city.region < 8 && t % 110 < 8) {
    const px = ((t % 110) * w) / 8,
      py = horizon * 0.24
    box(px, py, 14, 2, cream)
    line(px + 5, py - 3, px + 9, py + 4, cream, 2)
  }
  if (event === null) return
  const ex = w * 0.58 + Math.sin(t) * 14,
    ey = horizon * 0.65 + Math.cos(t * 2) * 3
  switch (event) {
    case 0:
      oval(ex, ey - 4, 7, 6, '#95ffe3')
      oval(ex, ey, 18, 4, '#8ca3de')
      glow(ex, ey + 8, 15, '#58edb268')
      break
    case 1:
      box(ex - 10, ground - 17, 20, 16, '#985d4b')
      for (let i = 0; i < 6; i++) box(ex - 12 + 4 * i, ground - 19, 4, 5, i % 2 ? cream : '#d33f5f')
      break
    case 2:
      oval(ex, horizon + 9, 21, 5, ink)
      box(ex, horizon - 16, 2, 25, ink)
      box(ex + 2, horizon - 15, 12, 14, cream)
      break
    case 3:
      companion(ex, ground + 2, 3, t * 5)
      box(ex - 5, ground - 6, 10, 5, cream)
      break
    case 4:
      line(ex, ey, ex + 32, ey - 15, cream)
      glow(ex, ey, 12, '#fbe184')
      break
    case 5:
      for (let i = 0; i < 20; i++)
        box((i * w) / 20, ground - 65 + 5 * Math.sin(i), 3, 3, i % 2 ? '#ff8dd7' : '#ffc065')
      break
    case 6:
      oval(ex, ground - 16, 14, 14, '#e98e36')
      oval(ex, ground - 16, 12, 12, '#ffeb86')
      for (let j = 0; j < 5; j++)
        oval(ex + Math.cos(j * 1.26) * 7, ground - 16 + Math.sin(j * 1.26) * 7, 2, 2, '#c0443f')
      break
    case 7:
      oval(ex, ground, 22, 25, '#635482')
      oval(ex, ground, 15, 20, ink)
      break
    case 8:
      box(ex, ground - 20, 14, 18, '#8184a3')
      box(ex + 2, ground - 18, 10, 6, '#78efca')
      break
  }
}

export function weather(w, h, ground, t, state) {
  const { weather, season } = state.climate
  if (state.city.region >= 8 && !state.city.weather) return
  if (weather === 5) for (let j = 0; j < 7; j++) box(0, ground - 110 + j * 16, w, 22, '#d4cfff35')
  if (weather === 7) {
    const bands = ['#fa887999', '#ffdb7599', '#86edb899', '#7db3fa99', '#9e83ee99']
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 230; j++) {
        const a = j / 78
        box(w * 0.42 + Math.cos(a) * (85 + i * 2), ground - 50 - Math.sin(a) * (67 + i * 2), 2, 2, bands[i])
      }
  }
  if (weather === 3 && t % 13 < 0.12) box(0, 0, w, h, '#d8dcff42')
  if (weather === 2 || weather === 3) {
    for (let i = 0; i < 10; i++) oval((i * 79) % w, ground + 10 + (i % 6) * 3, 5, 1, '#8aaace77')
    for (let i = 0; i < w * 0.31; i++) {
      const y = (i * 67 + t * 127) % h,
        x = (i * 31 + w - y * 0.24) % w
      line(x, y, x - 1, y + 4, '#cedbf282')
    }
  } else if (weather === 4 || weather === 6 || season === 1 || season === 3) {
    const flakes = weather === 4
    for (let i = 0; i < (flakes ? w * 0.22 : 26); i++) {
      const x = (i * 31 + t * (weather === 6 ? 46 : 4) + Math.sin(i + t) * 7) % w
      box(
        x,
        (i * 67 + t * (12 + (i % 11))) % h,
        flakes ? 1 : 2,
        1,
        flakes ? '#f6f5ff' : season === 3 ? '#e98d38' : season === 1 ? '#ffc9df' : '#8cb56f',
      )
    }
  }
}
