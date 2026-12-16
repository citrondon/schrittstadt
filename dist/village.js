import { paints } from './heraldry.js'
import { box, oval, line, glow, random, ctx } from './scenery.js'

const ink = '#160f2f',
  beam = '#562d42'
function windowPane(x, y, w, h, light) {
  box(x - 2, y - 2, w + 4, h + 4, beam)
  box(x - 1, y - 1, w + 2, h + 2, ink)
  box(x, y, w, h, '#393860')
  if (light > 0) {
    ctx.save()
    ctx.globalAlpha = light
    box(x, y, w, h, '#ff9941')
    box(x + 1, y + 1, w - 2, h - 1, '#ffcf55')
    box(x + 1, y + h - 4, w - 2, 4, '#fff2a1')
    glow(x + w / 2, y + h / 2, w * 1.6, '#ff852654')
    ctx.restore()
  }
  box(x + w / 2, y, 1, h, beam)
  box(x, y + h * 0.45, w, 1, beam)
  box(x - 2, y + h + 1, w + 4, 2, '#ac6152')
}
export function flowerBed(center, y, type) {
  const bloom = paints.Garten[type]
  oval(center, y + 2, 10, 2, '#4d633e')
  box(center - 8, y + 1, 17, 2, '#80523e')
  for (let j = -1; j <= 1; j++) {
    const px = center + j * 6
    const top = y - [6, 8, 11, 4][type] - (j === 0 ? 3 : 0)
    if (type === 3) {
      box(px - 1, top, 3, y + 2 - top, '#ffedba')
      box(px - 2, top - 1, 5, 3, bloom)
      box(px - 1, top - 2, 3, 1, bloom)
      box(px - 1, top - 1, 1, 1, '#fff5d5')
      box(px + 1, top, 1, 1, '#fff5d5')
      continue
    }
    box(px, top, 1, y + 2 - top, '#345d3f')
    box(px - 2, y - 2, 2, 2, '#69a341')
    box(px + 1, y - 4, 2, 2, '#95ce55')
    if (type === 1) {
      box(px, top - 3, 1, 7, '#7555ad')
      for (let k = 0; k < 3; k++) box(px - 1, top - 2 + k * 2, 3, 1, bloom)
    } else {
      const r = type === 2 ? 3 : 2
      oval(px, top, r, r, bloom)
      oval(px, top, 1, 1, type === 2 ? '#774036' : '#ffe993')
    }
  }
}

export function cottage(x, y, light, variant = 0, design) {
  const rand = random(9873)
  const wall = variant ? '#bd7763' : paints.Fassade[design?.Fassade ?? 0]
  const roof = variant ? '#45699e' : paints.Dach[design?.Dach ?? 0]
  box(x - 39, y - 34, 78, 35, ink)
  box(x - 37, y - 34, 69, 32, '#99515a')
  box(x - 35, y - 30, 65, 26, '#b7675d')
  box(x - 29, y - 64, 10, 24, ink)
  box(x - 27, y - 62, 6, 20, '#a95655')
  box(x - 31, y - 66, 14, 5, ink)
  box(x - 30, y - 65, 12, 2, '#c6795b')
  for (let i = 0; i < 27; i++) {
    const start = x - 28 - Math.floor(i * 0.68)
    box(start, y - 63 + i, 53, 1, ink)
    if (i > 1) box(start + 2, y - 63 + i, 49, 1, roof)
    if (i === 2 || i % 5 === 0) box(start + 2, y - 63 + i, 49, 1, variant ? '#6584ae' : '#ffffff35')
    if (i % 5 === 4) box(start + 2, y - 63 + i, 49, 1, variant ? '#314371' : '#26003255')
    for (let j = 1; j < 6; j++) {
      box(
        start + (Math.floor(i / 5) % 2) * 4 + j * 8 - 2,
        y - 63 + i,
        1,
        1,
        variant ? '#35416c' : '#21092a55',
      )
    }
  }
  box(x - 46, y - 36, 71, 5, ink)
  box(x - 44, y - 35, 65, 1, '#ee795d')
  box(x - 37, y - 31, 4, 29, beam)
  box(x - 15, y - 31, 4, 29, beam)
  for (let i = 0; i < 23; i++) {
    box(x - 35 + rand() * 19, y - 27 + rand() * 22, 3, 1, '#a15453')
  }
  windowPane(x - 30, y - 24, 11, 13, light)
  box(x - 39, y - 5, 78, 6, ink)
  box(x - 37, y - 4, 73, 3, '#54405c')
  box(x - 8, y - 35, 47, 34, ink)
  box(x - 6, y - 35, 43, 30, wall)
  for (let i = 0; i <= 29; i++) {
    const half = Math.floor(i * 0.86)
    box(x + 15 - half, y - 62 + i, half * 2 + 1, 1, wall)
    box(x + 12 - half, y - 64 + i, 6, 6, ink)
    box(x + 13 + half, y - 64 + i, 6, 6, ink)
    box(x + 12 - half, y - 63 + i, 4, 3, roof)
    box(x + 15 + half, y - 63 + i, 4, 3, roof)
    box(x + 12 - half, y - 63 + i, 2, 2, variant ? '#88acd4' : '#ffffff52')
    box(x + 17 + half, y - 63 + i, 2, 2, variant ? '#7993c9' : '#ffffff30')
  }
  box(x - 6, y - 34, 3, 30, beam)
  box(x + 34, y - 34, 3, 30, beam)
  box(x - 5, y - 32, 40, 3, beam)
  box(x + 14, y - 55, 3, 23, beam)
  for (let i = 0; i < 4; i++) box(x - 3, y - 28 + i * 6, 37, 1, '#71394745')
  windowPane(x + 10, y - 48, 11, 11, light * 0.95)
  windowPane(x, y - 23, 9, 11, light)
  box(x + 14, y - 26, 15, 24, beam)
  box(x + 16, y - 24, 11, 22, '#251935')
  box(x + 17, y - 23, 9, 21, paints.Tür[design?.Tür ?? 0])
  box(x + 18, y - 22, 7, 9, light > 0.45 ? '#ffbf57' : '#363763')
  box(x + 21, y - 22, 1, 9, beam)
  box(x + 25, y - 11, 1, 2, '#ffe898')
  box(x + 12, y - 2, 20, 2, '#ae7167')
  box(x + 10, y, 24, 2, '#68425a')
  box(x + 11, y, 22, 1, '#d78969')
  for (let i = 0; i < 7; i++) box(x - 35 + i * 6, y - 4, 1, 3, ink)
  for (const start of [-32, -2]) {
    box(x + start, y - 9, 15, 4, beam)
    box(x + start, y - 10, 15, 2, '#49704a')
    for (let j = 0; j < 5; j++)
      box(x + start + rand() * 14, y - 10 - rand() * 3, 2, 2, ['#ff8176', '#ffce63', '#9ccd66'][j % 3])
  }
  // Both beds sit in front of the foundation, clear of the doorway.
  if (design) {
    flowerBed(x - 39, y, design.Garten)
    flowerBed(x + 39, y, design.Garten)
  }
}
export function lamp(x, y, light) {
  box(x - 4, y - 3, 9, 4, ink)
  box(x - 2, y - 9, 5, 8, ink)
  box(x - 1, y - 38, 3, 31, ink)
  box(x, y - 36, 1, 33, '#774758')
  box(x - 3, y - 36, 7, 2, ink)
  box(x - 5, y - 48, 11, 12, ink)
  box(x - 7, y - 50, 15, 3, ink)
  box(x - 4, y - 52, 9, 2, ink)
  box(x - 2, y - 54, 5, 2, ink)
  box(x, y - 56, 1, 3, ink)
  box(x - 3, y - 46, 7, 8, '#57516b')
  ctx.save()
  ctx.globalAlpha = light
  box(x - 3, y - 46, 7, 8, '#ffb747')
  box(x - 2, y - 46, 5, 7, '#fff7aa')
  glow(x, y - 42, 12, '#ff9b35ae')
  glow(x, y - 42, 33, '#ff852249')
  oval(x, y + 5, 23, 4, '#ffb5422a')
  ctx.restore()
}
export function fence(x, y, width) {
  for (const h of [5, 11]) {
    box(x, y - h, width, 4, '#291e3c')
    box(x, y - h, width, 1, '#b77360')
    box(x, y - h + 1, width, 1, '#784858')
  }
  for (let j = 0; j <= width; j += 19) {
    box(x + j - 2, y - 14, 5, 16, '#30213c')
    box(x + j - 2, y - 14, 4, 12, '#744154')
    box(x + j - 2, y - 14, 1, 12, '#ab635a')
    box(x + j - 2, y - 15, 5, 2, '#da8567')
  }
}
export function bench(x, y) {
  for (const dx of [-13, 12]) box(x + dx, y - 14, 3, 14, ink)
  for (const h of [7, 11, 15]) {
    box(x - 17, y - h, 35, 4, ink)
    box(x - 16, y - h, 33, 2, '#95535a')
    box(x - 16, y - h, 33, 1, '#d48b68')
  }
}
export function garland(x, y, w, t, light) {
  for (const dx of [0, w]) box(x + dx, y - 42, 2, 42, ink)
  for (let i = 0; i < w; i++) {
    const drop = Math.round(9 * Math.sin((i * Math.PI) / w))
    box(x + i, y - 41 + drop, 1, 1, ink)
    if (i % 7 === 4) {
      const color = ['#f86698', '#ffc559', '#63e9d9', '#aa89ff'][i % 4]
      box(x + i, y - 40 + drop, 1, 2, ink)
      if (light > 0.25) {
        box(x + i - 1, y - 39 + drop, 3, 3, color)
        if (Math.sin(t * 3 + i) > 0) glow(x + i, y - 38 + drop, 6, color + '77')
      }
    }
  }
}
function sign(x, y, title) {
  ctx.font = '12px Jersey'
  ctx.textAlign = 'center'
  const width = Math.ceil(ctx.measureText(title).width) + 8
  box(x - width / 2, y - 11, width, 14, ink)
  box(x - width / 2 + 1, y - 10, width - 2, 12, '#783a51')
  ctx.fillStyle = '#ffe88a'
  ctx.fillText(title, x, y)
}
function kiosk(x, y, light) {
  box(x - 23, y - 35, 46, 36, ink)
  box(x - 21, y - 32, 42, 30, '#a34750')
  windowPane(x - 17, y - 27, 34, 16, light)
  for (let i = 0; i < 7; i++) {
    box(x - 22 + 6 * i, y - 10, 5, 8, '#db6857')
    box(x - 17 + i * 5, y - 15, 3, 5, ['#69c894', '#de6b46', '#714974'][i % 3])
  }
  box(x - 24, y - 12, 48, 3, '#ffb768')
  for (let i = 0; i < 9; i++) {
    box(x - 27 + 6 * i, y - 39, 6, 9, i % 2 ? '#f05555' : '#ffdfab')
    box(x - 27 + 6 * i, y - 30, 6, 3, i % 2 ? '#ad3548' : '#cca891')
  }
  sign(x, y - 40, 'KIOSK')
}
export function landmark(level, x, y, t, light) {
  switch (level) {
    case 1:
      kiosk(x, y, light)
      break
    case 2:
      garland(x - 38, y, 76, t, light)
      bench(x, y)
      break
    case 3:
      box(x - 31, y - 42, 62, 43, ink)
      box(x - 28, y - 38, 56, 35, '#513080')
      sign(x, y - 43, 'DISCO')
      for (let i = 0; i < 8; i++) {
        const color = ['#ea6ade', '#65ebe1', '#ffd658', '#9770f4'][(i + Math.floor(t * 3)) % 4]
        box(x - 26 + i * 7, y - 31, 4, 26, light > 0.4 ? color : ink)
        if (light > 0.4) glow(x - 24 + i * 7, y - 21, 12, color + '66')
      }
      break
    case 4:
      cottage(x, y, light, 1)
      sign(x - 20, y - 29, 'Bäckerei')
      break
    case 5:
      for (let i = 0; i < 60; i++) box(x - 9 - i / 8, y - 60 + i, 18 + i / 4, 1, '#dc9f7b')
      windowPane(x - 4, y - 25, 8, 13, light)
      for (let i = 0; i < 4; i++) {
        const a = t * 0.65 + (i * Math.PI) / 2
        line(x, y - 54, x + Math.cos(a) * 32, y - 54 + Math.sin(a) * 32, beam, 3)
        line(
          x + Math.cos(a) * 12,
          y - 54 + Math.sin(a) * 12,
          x + Math.cos(a) * 30,
          y - 54 + Math.sin(a) * 30,
          '#ffd3a0',
          5,
        )
      }
      break
    case 6: {
      box(x - 60, y - 2, 120, 2, ink)
      box(x - 30, y - 38, 60, 4, beam)
      for (const dx of [-26, 23]) box(x + dx, y - 34, 3, 32, beam)
      sign(x, y - 39, 'Bahnhof')
      const train = x + Math.round((t * 22) % 240) - 150
      for (let i = 0; i < 3; i++) {
        const left = train + i * 26
        box(left, y - 19, 25, 14, '#923052')
        windowPane(left + 3, y - 17, 18, 6, light)
        for (const offset of [4, 20]) oval(left + offset, y - 4, 3, 3, ink)
      }
      break
    }
    case 7:
      line(x - 16, y, x, y - 37, beam, 3)
      line(x + 16, y, x, y - 37, beam, 3)
      for (let i = 0; i < 10; i++) {
        const a = t * 0.35 + (i * Math.PI) / 5
        const dx = x + 30 * Math.cos(a),
          dy = y - 37 + 30 * Math.sin(a)
        line(x, y - 37, dx, dy, '#d88489')
        line(dx, dy, x + 30 * Math.cos(a + Math.PI / 5), y - 37 + 30 * Math.sin(a + Math.PI / 5), '#ffd577')
        box(dx - 4, dy, 9, 7, i % 2 ? '#8f58bd' : '#f57467')
        box(dx - 3, dy + 1, 7, 3, light > 0.3 ? '#ffe481' : ink)
      }
      break
    case 8:
      box(x - 17, y - 6, 34, 6, '#887697')
      box(x - 10, y - 35, 20, 29, '#c79982')
      oval(x, y - 42, 10, 10, '#eeac55')
      oval(x, y - 42, 7, 7, '#ffe995')
      sign(x, y - 16, '42,195')
      break
    case 9:
      box(x - 33, y - 39, 66, 39, '#94769b')
      for (const dx of [-28, 0, 28]) {
        const top = y - (dx === 0 ? 71 : 51)
        box(x + dx - 10, top, 20, y - top, '#bb93a4')
        for (let i = 0; i < 19; i++) box(x + dx - i * 0.7, top - 18 + i, 1 + i * 1.4, 1, '#713c70')
        windowPane(x + dx - 3, top + 7, 6, 10, light)
      }
      break
  }
}
