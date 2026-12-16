const cream = '#ffe5af',
  red = '#da535f',
  wood = '#895557',
  gold = '#ffd25d',
  navy = '#333d65',
  mint = '#55be99'
const colors = [red, mint, gold, '#a97be8', '#58a4de', '#ff9860']
export function buildDistrict(c, place, guest, box, lit, blocked) {
  const lot = c.frontier.home,
    open = place === 0 || place === 3
  const stop = (x, z) => blocked.add(z * 64 + x)
  const tree = (x, z) => {
    box(x, 0, z, 0.21, 1.15, 0.21, wood)
    box(x, 0.88, z, 1.03, 0.82, 1.02, '#348256')
    box(x, 1.6, z, 0.74, 0.5, 0.75, '#80be56')
    stop(x, z)
  }
  if (open) {
    box(4.5, -0.15, 3, 80, 0.15, 80, '#8cbc61')
    for (let j = 0; j < 20; j++) {
      box(j - 4, 0.04, -1.7, 0.65, 1.7 + ((j * 7) % 5) * 0.24, 0.84, '#599253')
      if (j % 3 === 0) tree(j - 4, -3)
    }
    for (const z of [-0.42, 6.42]) {
      for (let j = 0; j < 10; j++) box(j, 0, z, 0.12, 0.62, 0.12, cream)
      for (const y of [0.15, 0.45]) box(4.5, y, z, 10, 0.09, 0.08, cream)
    }
    for (const x of [-0.42, 9.42]) for (const y of [0.15, 0.45]) box(x, y, 3, 0.08, 0.08, 7, cream)
    for (let j = 0; j < 9; j++) box(3.9, 0.005, j - 0.45, 1.12, 0.018, 0.88, '#dfba80')
    for (let j = 0; j < 14; j++) box(((j * 7) % 27) - 9, 6 + (j % 4), -6 - (j % 3), 4, 0.34, 1.8, '#fffae7')
    for (const x of [0, 9]) for (const z of [1, 5]) tree(x, z)
  } else {
    box(4.5, -0.13, 3, 10, 0.13, 7, '#ad7050')
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 10; i++) if ((i + j) % 2 === 0) box(i, 0.002, j, 0.99, 0.005, 0.99, '#ca926a')
    for (const k of [-0.51, 9.51]) box(k, 0, 3, 0.1, 3, 7, colors[place])
    for (const k of [-0.51, 6.51]) box(4.5, 0, k, 10, 3, 0.1, colors[place])
    box(4.5, 3, 3, 10, 0.05, 7, cream)
    for (const x of [1, 4, 7]) {
      box(x, 0.73, -0.42, 1.98, 1.49, 0.08, cream)
      lit(x, 0.81, -0.37, 1.8, 1.32, 0.06, '#91d5f1')
      box(x, 0.8, -0.33, 0.06, 1.35, 0.04, cream)
      box(x, 1.43, -0.33, 1.85, 0.06, 0.04, cream)
      box(x, 2.4, 2, 0.05, 0.6, 0.05, navy)
      lit(x, 2.26, 2, 0.55, 0.22, 0.55, gold)
    }
  }
  if (place === 0) {
    for (let j = 0; j < 3; j++) {
      const x = 1.8,
        z = j + 1
      box(x, 0, z, 2.5, 0.14, 0.77, wood)
      if (j < lot.garden)
        for (let k = 0; k < 7; k++) {
          const u = x - 0.9 + k * 0.3
          box(u, 0.14, z, 0.18, 0.28, 0.18, '#348256')
          box(u, 0.4, z, 0.2, 0.17, 0.2, colors[(k + j) % 6])
        }
      for (let i = 1; i <= 3; i++) stop(i, z)
    }
    if (lot.pool) {
      box(6.39, 0.01, 2.52, 3.8, 0.26, 3.86, cream)
      lit(6.39, 0.275, 2.52, 3.48, 0.02, 3.55, '#30bfd7')
      for (let i = 0; i < 12; i++)
        lit(5.1 + ((i * 7) % 6) * 0.46, 0.298, 1.1 + ((i * 11) % 13) * 0.23, 0.4, 0.01, 0.04, '#88f2ec')
      for (const x of [5.4, 5.8]) box(x, 0.26, 4.27, 0.05, 0.42, 0.05, navy)
      for (let x = 5; x <= 8; x++) for (let z = 1; z <= 4; z++) stop(x, z)
    } else {
      for (let i = 0; i < 8; i++)
        box(6.5 + 0.32 * Math.sin(i), 0, 2.5 + 0.32 * Math.cos(i), 0.25, 0.25, 0.25, '#f3d9b8')
      tree(7, 2)
    }
    box(2.4, 0, 4, 0.07, 1.6, 0.07, wood)
    for (let i = 0; i < 5; i++)
      box(2.4, 1.5 + i * 0.08, 4, 1.7 - i * 0.3, 0.1, 1.7 - i * 0.3, i % 2 ? cream : red)
    stop(2, 4)
  } else if (place === 3) {
    box(4.5, 0, 1, 0.21, 2.35, 0.3, navy)
    for (let i = 0; i < 12; i++)
      for (const a of [-1, 1]) box(4.5 + a * (1 - i / 12), i * 0.19, 1, 0.17, 0.21, 0.18, navy)
    for (let x = 2; x <= 7; x++) stop(x, 1)
    for (const x of [1, 8]) {
      box(x, 0, 3, 1.45, 0.85, 1.05, red)
      box(x, 0.85, 3, 1.6, 0.12, 1.2, cream)
      for (const d of [-0.58, 0.58]) box(x + d, 0.91, 3, 0.06, 0.92, 0.07, wood)
      for (let j = -3; j <= 3; j++) box(x + j * 0.24, 1.73, 3, 0.24, 0.25, 1.4, j % 2 ? red : cream)
      for (let j = -2; j <= 2; j++) box(x + j * 0.24, 0.98, 3, 0.14, 0.21, 0.15, colors[j + 2])
      stop(x, 3)
    }
  } else if (place === 1) {
    for (const x of [1, 4, 7]) {
      box(x, 0, 1, 2.54, 0.9, 0.95, wood)
      box(x, 0.9, 1, 2.61, 0.12, 1.05, cream)
      for (let j = -4; j <= 4; j++) box(x + j * 0.3, 1.98, 1, 0.3, 0.22, 1.45, j % 2 ? colors[x % 6] : cream)
      for (let j = -1; j < 2; j++) {
        stop(x + j, 1)
        box(x + j, 1, 1, 0.07, 1, 0.08, wood)
      }
      for (let j = 0; j < 15; j++)
        box(
          x - 1 + (j % 5) * 0.47,
          1.04,
          1.32 - Math.floor(j / 5) * 0.32,
          0.35,
          0.17 + (j % 3) * 0.08,
          0.26,
          colors[(j + x) % 6],
        )
    }
  } else if (place === 2) {
    for (const x of [1, 3, 6, 8])
      for (const z of [2, 4]) {
        stop(x, z)
        box(x, 0, z, 0.2, 0.75, 0.2, wood)
        box(x, 0.74, z, 1.15, 0.09, 0.85, cream)
        box(x, 0.84, z, 0.48, 0.05, 0.43, '#fffafa')
        box(x, 0.9, z, 0.29, 0.12, 0.28, '#ed9153')
        box(x + 0.38, 0.84, z, 0.08, 0.38, 0.08, mint)
        box(x + 0.38, 1.19, z, 0.15, 0.13, 0.16, red)
        box(x, 0, z - 0.5, 0.54, 0.42, 0.43, red)
        box(x, 0.41, z - 0.7, 0.54, 0.58, 0.09, red)
      }
  } else {
    box(4, 0.01, 3, 4.8, 0.025, 3.25, '#77539e')
    box(4, 0.038, 3, 4.38, 0.014, 2.9, '#b389b1')
    for (let i = 1; i < 4; i++) {
      stop(i, 1)
      box(i, 0, 1, 0.99, 0.49, 0.95, mint)
      box(i, 0.45, 0.6, 0.99, 0.6, 0.18, mint)
    }
    for (let i = 0; i < 4; i++) {
      box(7, 0.5 * i, 1, 2, 0.1, 0.7, wood)
      for (let j = 0; j < 7; j++) box(6.24 + 0.24 * j, 0.5 * i + 0.1, 1, 0.19, 0.32, 0.5, colors[(i + j) % 6])
    }
    stop(7, 1)
    stop(6, 1)
    stop(4, 2)
    box(4, 0, 2, 0.46, 0.88, 0.36, colors[guest % 6])
    box(4, 0.85, 2, 0.44, 0.47, 0.42, '#ffbc88')
    box(4, 1.22, 2, 0.52, 0.2, 0.5, wood)
    for (const d of [-1, 1]) {
      box(4 + d * 0.1, 1.08, 2.22, 0.04, 0.06, 0.02, navy)
      box(4 + d * 0.29, 0.44, 2, 0.14, 0.36, 0.15, '#ffbc88')
    }
    box(4, 0.93, 2.22, 0.12, 0.03, 0.02, red)
  }
}
export function ferris(move, t) {
  for (let i = 0; i < 12; i++) {
    const a = t * 0.35 + (Math.PI * i) / 6
    for (let j = 0; j < 15; j++)
      move(4.5 + Math.cos(a) * j * 0.12, 2.22 + Math.sin(a) * j * 0.12, 1, 0.077, 0.08, 0.08, cream)
    for (let j = 0; j < 9; j++) {
      const b = a + (j * Math.PI) / 54
      move(4.5 + Math.cos(b) * 1.76, 2.22 + Math.sin(b) * 1.76, 1, 0.12, 0.12, 0.12, gold)
    }
    const x = 4.5 + Math.cos(a) * 1.76,
      y = 2.22 + Math.sin(a) * 1.76
    move(x, y - 0.31, 1.2, 0.46, 0.3, 0.42, colors[i % 6])
    move(x, y - 0.09, 1.2, 0.48, 0.07, 0.45, cream)
  }
}
