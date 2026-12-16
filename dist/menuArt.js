import { pen, sprite } from './atlas.js'
import { use, ctx } from './scenery.js'
import { walker } from './scene.js'
import { hamster, paintTile } from './art.js'
import { dragon } from './frontierArt.js'

// Small panoramas use the same sprites and outfit as the playable street.
const skies = [
  ['#2272b5', '#70d4ec', '#ffd48b'],
  ['#5963ba', '#fb9397', '#ffdb82'],
  ['#397f9a', '#5acaac', '#ffe1a0'],
  ['#623797', '#d172a6', '#ffc87b'],
  ['#191945', '#473593', '#a35fbb'],
  ['#3c4189', '#bd6589', '#ffa758'],
  ['#834065', '#ed854c', '#ffda7c'],
  ['#21335d', '#416994', '#68c5c6'],
]
export function panorama(canvas, i, city) {
  const g = canvas.getContext('2d'),
    r = pen(g),
    ink = '#181635',
    cream = '#fff2c2',
    gold = '#ffcd4c',
    mint = '#69ecce'
  const grad = g.createLinearGradient(0, 0, 0, 52)
  skies[i].forEach((s, j) => grad.addColorStop(j / 2, s))
  r(0, 0, 128, 56, grad)
  function circle(x, y, n, color) {
    for (let k = -n; k <= n; k++) {
      const a = Math.round(Math.sqrt(n * n - k * k))
      r(x - a, y + k, a * 2 + 1, 1, color)
    }
  }
  function sparkle(x, y, c) {
    r(x - 2, y, 5, 1, c)
    r(x, y - 2, 1, 5, c)
  }
  if (i === 4 || i === 6 || i === 7) {
    for (let j = 0; j < 68; j++) r((j * 79) % 128, (j * j * 17 + j * 4) % 54, 1, 1, '#ffffffaa')
    for (const [x, y] of [
      [15, 19],
      [91, 10],
      [110, 37],
      [36, 42],
      [30, 7],
    ])
      sparkle(x, y, cream)
  } else {
    circle(i % 2 ? 28 : 99, 17, 9, cream)
    for (let j = 0; j < 5; j++) {
      let x = ((j * 37 + i * 23) % 144) - 12,
        y = 7 + j * 4
      r(x, y, 21, 2, '#fff6df77')
      r(x + 6, y - 2, 9, 2, '#fff6df77')
    }
  }
  if (i !== 4) {
    for (let x = 0; x < 128; x++) {
      const h = Math.round(24 + Math.sin(x * 0.117 + i) * 6 + Math.cos(x * 0.34) * 2)
      r(x, h, 1, 56 - h, '#3b356857')
      const hill = Math.round(32 + Math.cos(x * 0.08 + i * 2) * 4)
      r(x, hill, 1, 56 - h, '#28285699')
    }
    for (const x of [3, 11, 18, 35, 88, 102, 111, 125]) {
      const y = 25 + ((x * 19 + i) % 12)
      for (let n = 0; n < 6; n++) r(x - n, y + 2 * n, n * 2 + 1, 3, '#212346')
      r(x - 1, y + 12, 3, 7, ink)
    }
    r(0, 43, 128, 13, ink)
    r(0, 43, 128, 2, cream)
    r(0, 45, 128, 2, '#ad6266')
  }
  const old = ctx
  use(g)
  try {
    switch (i) {
      case 0:
        r(0, 43, 128, 13, '#c45b57')
        for (const y of [44, 51]) r(0, y, 128, 1, cream)
        for (let x = 5; x < 128; x += 22) r(x, 48, 9, 1, '#ffd9a3')
        r(85, 10, 2, 36, ink)
        for (let a = 0; a < 5; a++)
          for (let b = 0; b < 3; b++) r(87 + a * 4, 11 + b * 4, 4, 4, (a + b) % 2 ? ink : cream)
        walker(54, 48, 1, 1.8, false, false, city.style)
        break
      case 1:
        for (const [x, name] of [
          [22, 'Hütte'],
          [100, 'Kiosk'],
          [60, 'Zuhause'],
        ]) {
          g.save()
          g.translate(x, 44)
          g.scale(x === 60 ? 2 : 1.35, x === 60 ? 2 : 1.35)
          paintTile(g, { name, level: 1 }, 0, 0, 1, city.design)
          g.restore()
        }
        break
      case 2:
        hamster(67, 46, 0.2, { city, stridePhase: 1, speed: 2 })
        sprite(g, 0, 31, 45, 1)
        sprite(g, 1, 100, 45, 0.4)
        break
      case 3:
        dragon(g, 65, 34, 0.02, 4, 0, 0.84, true)
        break
      case 4:
        circle(65, 27, 21, ink)
        circle(65, 27, 19, '#3771b7')
        circle(62, 24, 16, '#49b6cf')
        for (const [x, y, w] of [
          [51, 15, 12],
          [49, 19, 17],
          [61, 22, 9],
          [69, 32, 12],
          [67, 36, 10],
          [55, 28, 5],
        ])
          r(x, y, w, 4, mint)
        for (let x = -35; x <= 35; x++) {
          const a = 1 - (x * x) / 1225,
            y = 27 - x * 0.28
          r(x + 65, y + 7 * a, 1, 3, gold)
          r(x + 65, y + 7 * a, 1, 1, cream)
          if (Math.abs(x) > 19) r(x + 65, y - 7 * a, 1, 2, gold)
        }
        circle(105, 13, 5, '#ff9870')
        circle(103, 12, 3, gold)
        break
      case 5:
        for (let j = 0; j < 3; j++) {
          const x = 83 - 32 * j
          r(x - 2, 25, 32, 17, ink)
          r(x, 27, 28, 12, j ? '#36979b' : '#e04e52')
          r(x - 3, 24, 33, 2, ink)
          for (let k = 0; k < 3; k++) r(x + 2 + k * 9, 28, 6, 6, cream)
          for (const k of [4, 23]) {
            circle(x + k, 41, 4, ink)
            circle(x + k, 41, 2, '#aa8d8f')
          }
        }
        r(101, 17, 6, 10, ink)
        r(99, 16, 10, 4, ink)
        r(109, 35, 4, 3, gold)
        for (let n = 0; n < 5; n++) circle(104 - 6 * n, 12 - n * 2, 2 + n * 0.55, '#fff2dcac')
        break
      case 6:
        for (const x of [44, 84]) {
          circle(x, 20, 9, ink)
          circle(x, 20, 7, gold)
          circle(x, 20, 4, '#a24e56')
        }
        r(60, 28, 9, 12, ink)
        r(62, 29, 5, 11, gold)
        r(50, 38, 29, 7, ink)
        r(53, 39, 23, 3, gold)
        for (let k = 0; k < 22; k++) {
          const w = 16 - Math.floor((k / 22) ** 3 * 12)
          r(64 - w, 10 + k, w * 2 + 1, 1, ink)
          r(66 - w, 10 + k, w * 2 - 3, 1, k > 16 ? '#eb9132' : gold)
          r(69 - w, 10 + k, 3, 1, cream)
        }
        r(45, 7, 39, 6, ink)
        r(47, 8, 35, 3, cream)
        sparkle(65, 21, '#fff')
        sparkle(86, 7, cream)
        break
      case 7:
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          r(60 + 17 * Math.cos(a), 23 + 17 * Math.sin(a), 9, 9, ink)
          r(61 + 17 * Math.cos(a), 24 + 17 * Math.sin(a), 7, 7, '#c2d5ee')
        }
        for (const [radius, color] of [
          [17, ink],
          [15, '#a2bfdf'],
          [12, '#e3efff'],
          [9, '#6675a7'],
          [7, ink],
          [4, mint],
        ])
          circle(64, 27, radius, color)
        break
    }
  } finally {
    use(old)
  }
}
