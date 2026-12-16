import { swatches, backpacks, hamsterCostume, hamsterFur } from './looks.js'
import { paints } from './heraldry.js'

const ink = '#251936',
  cream = '#fff2ca',
  gold = '#ffcb48',
  red = '#e64051'
const sides = [-1, 1]

// Local units are hundredths of a tile. Y is the bottom of each box, +Z faces forward.
// Rotate centres and edges together, so accessories stay attached as the camera turns.
function model(emit, x, y, z, scale = 1, yaw = 0) {
  const size = scale / 100
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  return (u, b, v, w, h, d, color) =>
    emit(
      x + size * (u * cos + v * sin),
      y + size * b,
      z + size * (v * cos - u * sin),
      w * size,
      h * size,
      d * size,
      color,
      cos,
      sin,
    )
}

function hair(p, look) {
  const color = swatches.Haar[look.Haar]
  const bare = look.Hut === 1
  p(0, 56, 0, 24, 6, 23, color)
  p(0, 48, -9, 23, 10, 6, color)
  for (const side of sides) p(side * 10, 51, 2, 4, 6, 13, color)
  p(-5, 54, 10, 9, 4, 4, color)
  switch (look.Frisur) {
    case 1: // Ponytail
      p(0, 51, -14, 8, 7, 6, gold)
      p(0, 45, -19, 10, 13, 7, color)
      p(0, 39, -21, 8, 8, 6, color)
      break
    case 2:
      for (const side of sides) {
        p(12 * side, 49, 1, 6, 10, 12, color)
        p(10 * side, 46, -8, 7, 9, 10, color)
        p(8 * side, 53, 10, 7, 6, 6, color)
      }
      p(0, 55, 11, 8, 5, 5, color)
      break
    case 3: // With a hat only the back of the crest shows.
      p(0, 49, -13, 6, 11, 6, color)
      if (bare) {
        p(0, 61, 0, 7, 8, 23, color)
        p(0, 69, -1, 6, 4, 12, color)
      }
      break
    case 4:
      p(0, 53, -13, 10, 7, 7, gold)
      p(0, 51, -19, 14, 13, 11, color)
      p(0, 64, -19, 10, 3, 8, color)
      break
    case 5:
      p(0, 40, -11, 23, 15, 6, color)
      for (const side of sides) {
        p(side * 11, 39, -2, 4, 15, 14, color)
        p(side * 10, 36, 7, 4, 17, 7, color)
      }
      break
  }
}

function hat(p, type) {
  switch (type) {
    case 0:
      p(0, 59, 0, 26, 7, 25, red)
      p(0, 66, 0, 21, 2, 20, red)
      p(0, 58, 14, 25, 2, 10, '#b32942')
      p(0, 61, 12.6, 5, 4, 1, cream)
      break
    case 2:
      p(0, 60, 0, 25, 6, 24, gold)
      for (const x of [-10, 0, 10]) p(x, 66, 9, 5, x ? 5 : 8, 6, gold)
      for (const side of sides) p(side * 10, 66, -8, 5, 5, 6, gold)
      p(0, 61, 12.5, 4, 4, 2, red)
      break
    case 3:
      p(0, 60, 0, 30, 2, 29, ink)
      p(0, 62, 0, 21, 16, 20, '#392c53')
      p(0, 62, 0, 22, 4, 21, red)
      break
    case 4:
      p(0, 58, 0, 27, 5, 26, cream)
      p(0, 63, 0, 24, 5, 23, red)
      p(0, 68, 0, 16, 3, 16, red)
      p(0, 71, 0, 7, 6, 7, cream)
      break
    case 5:
      p(0, 60, 0, 35, 3, 34, '#ffdd88')
      p(0, 63, 0, 24, 8, 23, '#efb34d')
      p(0, 63, 0, 25, 3, 24, '#c75334')
      break
  }
}

function glasses(p, type) {
  if (!type) return
  const frame = type === 3 ? '#ff673a' : ink
  p(0, 50, 11, 6, 1.6, 2, frame)
  for (const side of sides) {
    const x = side * 5.7
    p(10.8 * side, 50, 6, 1.5, 2, 11, frame)
    if (type === 2) {
      p(x, 46, 11.5, 7, 8, 2, '#c4efff')
      p(x, 47, 11.5, 9, 6, 2, '#c4efff')
      p(x, 48, 12.5, 2, 4, 1, ink)
    } else {
      p(x, type === 1 ? 46 : 48, 11.5, 9, type === 1 ? 7 : 5, 2, frame)
      p(x, 48, 12.5, 7, 3, 1, type === 1 ? '#413764' : '#226692')
    }
    p(x - 2, 51, 12.7, 2, 1, 1, cream)
  }
}

function pack(p, type) {
  const colors = backpacks[type]
  if (!colors) return
  const [base, trim] = colors
  for (const side of sides) p(side * 7, 28, 0, 3, 14, 18, base)
  p(0, 21, -12, 22, 18, 10, base)
  if (type === 1) {
    for (const side of sides) p(side * 5, 23, -18, 8, 9, 4, trim)
  } else if (type === 2) {
    p(0, 23, -18, 14, 8, 4, trim)
    p(0, 31, -18, 10, 2, 4, trim)
  } else p(0, 23, -18, 18, 9, 4, trim)
  p(0, 33, -17, 21, 5, 3, trim)
  if (type === 4) {
    for (const side of sides) {
      p(side * 13, 27, -13, 5, 10, 3, trim)
      p(side * 16, 32, -13, 4, 8, 3, base)
      p(side * 7, 38, -15, 3, 5, 4, gold)
      p(side * 5, 33, -19, 3, 3, 2, ink)
    }
    p(0, 26, -21, 11, 5, 4, '#a7dc67')
  } else p(0, 31, -19, 4, 4, 2, gold)
}

export function hostModel(emit, x, y, z, look, t) {
  person(emit, x, y, z, look, 0, 0, t)
}

export function playerModel(emit, x, y, z, look, yaw, stride) {
  person(emit, x, y, z, look, yaw, stride)
}

function person(emit, x, y, z, look, yaw, stride, waveTime) {
  const p = model(emit, x, y, z, 1, yaw)
  const skin = swatches.Haut[look.Haut],
    jacket = swatches.Jacke[look.Jacke]
  for (const side of sides) {
    const step = stride * side
    const lift = Math.max(0, step) * 2
    p(side * 6, lift, 1 + step * 5, 9, 5, 13, swatches.Schuhe[look.Schuhe])
    p(side * 6, 5 + lift, step * 4, 8, 14, 10, swatches.Hose[look.Hose])
    if (waveTime === undefined || side < 0) {
      p(side * 13, 26, -step * 3, 6, 13, 10, jacket)
      p(side * 13, 20, -step * 6, 6, 7, 8, skin)
    }
    p(side * 5.3, 48, 10, 2.6, 4, 1.5, ink)
  }
  p(0, 18, 0, 22, 22, 16, jacket)
  p(0, 19, 8, 1.5, 20, 1, cream)
  if (look.Jacke === 11) p(0, 29, 8.5, 22, 4, 1, cream)
  if (waveTime !== undefined) {
    // Wave from a fixed elbow. Both ends of the sleeve stay on the shoulder.
    const wave = Math.sin(waveTime * 4) * 2.5
    p(15, 32, 0, 10, 7, 9, jacket)
    p(20, 33, 0, 7, 8, 8, jacket)
    p(21 + wave / 2, 40, 0, 6, 7, 7, skin)
    p(21 + wave, 46, 0, 7, 6, 8, skin)
  }
  p(0, 40, 0, 21, 19, 20, skin)
  p(0, 44, 10, 4, 1, 1, '#a24d50')
  pack(p, look.Rucksack)
  hair(p, look)
  hat(p, look.Hut)
  glasses(p, look.Brille)
}

function petHat(p, type, top) {
  if (type === 1) {
    p(-1, top, 0, 19, 3, 17, '#d33a59')
    p(-2, top + 3, 0, 13, 2, 13, '#ea5363')
    p(-2, top + 5, 0, 3, 2, 3, cream)
  } else if (type === 2) {
    p(0, top, 0, 18, 2, 18, ink)
    p(0, top + 2, 0, 12, 9, 12, '#392c53')
    p(0, top + 2, 0, 13, 3, 13, gold)
  } else if (type === 3) {
    p(-8, top - 1, 8, 8, 3, 3, '#fc79b4')
    p(-8, top - 3.5, 8, 3, 8, 3, '#fc79b4')
    p(-8, top - 1, 10, 3, 3, 2, gold)
  }
}

export function hamsterModel(emit, x, y, z, look, rank, stride, yaw = 0, scale = 1) {
  const p = model(emit, x, y, z, scale, yaw)
  const fur = swatches.Fell[look.Fell],
    panda = look.Fell === 1
  const costume = hamsterCostume(look, rank)
  const hat = look.Mütze === 1 || look.Mütze === 2
  const bob = Math.abs(stride)
  const top = 26 + bob
  p(0, 3 + bob, -1, 20, 12, 21, hamsterFur(look, rank))
  p(0, 4 + bob, 9.5, 12, 7, 2, cream)
  p(0, 13 + bob, 0, 23, 13, 20, fur)
  p(0, 14 + bob, 10, 18, 5, 4, cream)
  p(0, 17 + bob, 12, 3, 2, 2, '#98394b')
  for (const side of sides) {
    p(side * 5, bob + stride * side, 4, 6, 5, 10, '#f19976')
    p(side * 9, top - 2, 0, 5, 6, 6, panda ? ink : fur)
    p(side * 9, top, 3, 3, 3, 1, '#f49489')
    if (panda) p(side * 6, top - 7, 10, 6, 5.5, 1.5, '#48394e')
    if (costume === 1 && side === -1) {
      p(-6, top - 7, 11, 7, 6, 2, ink)
      p(-10, top - 4, 10, 4, 2, 2, ink)
      p(-2, top - 2, 10, 4, 2, 2, ink)
    } else {
      p(side * 6, top - 6, 10.9, 2.6, 4, 2, ink)
      p(side * 6, top - 3.5, 12, 1.5, 1.5, 1, cream)
    }
  }
  if (look.Halstuch) {
    const color = swatches.Halstuch[look.Halstuch]
    p(0, 10 + bob, 0, 23, 3.5, 24, color)
    p(-8, 5 + bob, 12, 4, 7, 3, color)
    if (look.Halstuch === 4) p(0, 10 + bob, 12, 3, 3, 2, red)
  }
  if (costume === 2) {
    p(0, 4 + bob, -12, 24, 13, 4, '#8345bb')
    for (const side of sides) p(side * 11, 5 + bob, 0, 3, 8, 20, '#a776e1')
    p(8, 9 + bob, 11, 3, 4, 4, gold)
    if (!hat) {
      p(0, top, 0, 22, 2, 19, '#7543a6')
      for (let i = 0; i < 4; i++) p(i, top + 2 + i * 3, 0, 14 - 3 * i, 3, 14 - 3 * i, '#ac78ed')
      p(0, top + 3, 7, 3, 3, 2, gold)
    }
  } else if (costume === 3) {
    // An open visor keeps the face and the selected hat visible from the front.
    const height = look.Mütze === 2 ? 13 : look.Mütze === 1 ? 9 : 6
    p(0, top + height, 0, 30, 2, 27, '#b7edff')
    for (const side of sides) {
      p(14 * side, top - 11, 0, 2, 11 + height, 27, '#a2edfc')
      p(15 * side, top - 7, 0, 4, 7, 11, '#559ad4')
    }
    p(0, top - 12, -12, 28, 12 + height, 3, '#598db1')
    p(0, top - 13, 0, 30, 2, 28, '#d9f9ff')
  } else if (!hat && (costume === 1 || rank === 2)) {
    p(0, top - 2, 0, 24, 2, 21, red)
  } else if (!hat && rank === 4) {
    p(0, top, 0, 24, 2, 23, gold)
    p(0, top + 2, 0, 17, 4, 16, '#ffb234')
  }
  petHat(p, look.Mütze, top)
}

export function gardenModel(emit, x, z, type) {
  const p = model(emit, x, 0.01, z)
  const bloom = paints.Garten[type]
  for (const side of sides) {
    p(side * 29, 0, 48, 25, 3, 10, '#80523e')
    for (let i = -1; i <= 1; i++) {
      const u = side * 29 + i * 8
      const top = [10, 13, 17, 7][type] + (i ? 0 : 3)
      if (type === 3) {
        p(u, 3, 48, 3, top - 3, 4, cream)
        p(u, top, 48, 7, 3, 7, bloom)
        p(u, top + 3, 48, 4, 1.5, 4, bloom)
        p(u - 1, top + 1, 51.5, 1.6, 1.5, 1, cream)
      } else {
        p(u, 3, 48, 1.5, top - 3, 1.5, '#447539')
        p(u + 1.5, 5, 48, 4, 2.5, 3, '#86bc4d')
        if (type === 1) {
          for (let j = 0; j < 3; j++) p(u + (j % 2 ? -0.5 : 0.5), top - 3 + j * 2, 48, 3, 2, 3, bloom)
        } else {
          const width = type === 2 ? 7 : 5
          p(u, top - 1.5, 48, width, 3, 3, bloom)
          p(u, top - width / 2, 48, 3, width, 3.5, bloom)
          p(u, top - 1.5, 50, 3, 3, 1.5, type === 2 ? '#763b28' : gold)
        }
      }
    }
  }
}

export function residentModel(emit, pose, ground, shirt, accent, t) {
  const { id, x, z, yaw, stride, wave } = pose
  const p = model(emit, x, ground, z, 1, yaw)
  const skin = swatches.Haut[id % swatches.Haut.length]
  for (const side of sides) {
    const step = stride * side
    p(side * 6, Math.max(0, step * 2), step * 5, 8, 5.5, 12, '#462f4a')
    p(side * 6, 4, step * 4, 7.5, 16, 9, '#443065')
    p(side * 4.4, 46, 9.8, 2.2, 3, 1.5, ink)
    if (wave && side === 1) {
      p(14, 32, 0, 9, 6, 9, shirt)
      p(18 + Math.sin(t * 7) * 1.5, 36, 0, 6, 12, 8, skin)
    } else p(side * 13, 21, -step * 4, 6, 15, 9.5, skin)
  }
  p(0, 17, 0, 21, 23, 16, shirt)
  p(0, 40, 0, 19, 18, 19, skin)
  p(0, 55, 0, 22, 9, 21, swatches.Haar[id % 5])
  p(0, 57, 9, 21, 3, 13, accent)
}
