// Local coordinates use the centre of one plot. All shop fronts face +Z.
const cream = '#fff0c8',
  ink = '#393047',
  wood = '#824636',
  slate = '#445677',
  gold = '#ffc452'
const sides = [-1, 1]

function shop(p, glass, name, level, detail) {
  const cafe = name === 'Café',
    bakery = name === 'Bäckerei'
  const color = cafe ? '#17877a' : bakery ? '#dd4941' : '#3272b1'
  const wall = cafe ? '#f5c990' : bakery ? '#ffc168' : '#a9dbca'
  const roof = 0.63 + (level - 1) * 0.22
  p(0, 0, 0, 0.98, 0.045, 0.98, '#bb8761')
  p(0, 0.04, -0.14, 0.86, roof - 0.04, 0.6, wall)
  p(0, 0.04, 0.16, 0.87, 0.105, 0.04, wood)
  p(0, 0.045, 0.18, 0.17, 0.4, 0.03, wood)
  glass(0, 0.19, 0.2, 0.11, 0.21, 0.018)
  for (const a of sides) {
    p(a * 0.25, 0.16, 0.17, 0.28, 0.26, 0.04, ink)
    glass(a * 0.25, 0.185, 0.193, 0.24, 0.21, 0.014)
    p(a * 0.25, 0.14, 0.21, 0.32, 0.045, 0.105, cream)
    p(a * 0.43, 0.21, -0.13, 0.025, 0.21, 0.32, color)
    glass(a * 0.446, 0.235, -0.13, 0.012, 0.16, 0.26)
    if (detail) p(a * 0.25, 0.18, 0.205, 0.024, 0.22, 0.02, wood)
  }
  for (let i = -4; i <= 4; i++) {
    const stripe = i % 2 ? cream : color
    p(i * 0.1, 0.46, 0.27, 0.1, 0.057, 0.27, stripe)
    p(i * 0.1, 0.407, 0.4, 0.1, 0.08, 0.04, stripe)
    if (i % 2 === 0) glass(i * 0.1, 0.384, 0.404, 0.048, 0.033, 0.044)
  }
  if (level > 1) for (const a of sides) glass(a * 0.23, 0.57, 0.166, 0.23, roof - 0.63, 0.018)
  p(0, roof, -0.13, 0.95, 0.065, 0.72, cream)
  for (let i = 0; i < 4; i++)
    p(0, roof + 0.06 + i * 0.066, -0.13, 0.94 - i * 0.055, 0.07, 0.69 - i * 0.15, color)
  const y = roof + 0.32
  if (cafe) {
    // Giant porcelain cup with a handle and dark coffee on the roof.
    p(0, y, -0.13, 0.36, 0.04, 0.28, cream)
    p(0, y + 0.04, -0.13, 0.22, 0.16, 0.21, cream)
    p(0, y + 0.2, -0.13, 0.175, 0.012, 0.17, '#663625')
    p(0.155, y + 0.08, -0.13, 0.095, 0.09, 0.055, cream)
    for (const a of sides) {
      p(a * 0.257, 0.04, 0.354, 0.034, 0.14, 0.034, ink)
      p(a * 0.257, 0.18, 0.354, 0.19, 0.036, 0.16, cream)
      p(a * 0.418, 0.04, 0.356, 0.08, 0.1, 0.095, color)
      p(a * 0.46, 0.1, 0.356, 0.023, 0.14, 0.11, color)
      if (detail) p(a * 0.246, 0.216, 0.35, 0.046, 0.048, 0.045, '#c34b3f')
    }
  } else if (bakery) {
    p(0, y, -0.13, 0.45, 0.11, 0.23, '#bc572a')
    p(0, y + 0.11, -0.13, 0.38, 0.07, 0.185, '#f28f31')
    for (let i = -1; i <= 1; i++) p(i * 0.115, y + 0.158, -0.13, 0.052, 0.04, 0.19, '#ffdc84')
    for (const a of sides) {
      p(a * 0.26, 0.045, 0.321, 0.25, 0.135, 0.14, wood)
      for (let i = -1; i <= 1; i++) p(a * 0.26 + i * 0.074, 0.18, 0.32, 0.064, 0.06, 0.12, gold)
    }
  } else {
    p(0, y, -0.13, 0.42, 0.18, 0.08, ink)
    p(0, y + 0.04, -0.084, 0.34, 0.1, 0.025, gold)
  }
}

function works(p, glass, name, level, detail) {
  const factory = ['Kraftwerk', 'Fabrik', 'Megafabrik', 'Schmelzwerk'].includes(name)
  const h = 0.55 + level * 0.155
  const brick =
    { Kraftwerk: '#7997a5', Schmelzwerk: '#864641', Frachtdepot: '#476b81', Sägewerk: '#cb8748' }[name] ??
    (factory ? '#b95741' : '#b37e5e')
  p(0, 0, 0, 0.94, h, 0.86, brick)
  p(0, 0, 0, 0.98, 0.1, 0.9, slate)
  p(0, 0.04, 0.44, 0.47, 0.4, 0.045, ink)
  for (let i = 0; i < 4; i++) p(0, 0.075 + i * 0.087, 0.47, 0.39, 0.075, 0.026, '#8798ab')
  for (const a of sides) {
    glass(a * 0.35, 0.27, 0.433, 0.12, 0.17, 0.026)
    glass(a * 0.474, 0.32, 0, 0.019, 0.19, 0.65)
    if (detail) for (let j = -1; j < 2; j++) p(a * 0.485, 0.32, j * 0.19, 0.016, 0.195, 0.026, slate)
  }
  p(0, h, 0, 0.99, 0.065, 0.94, ink)
  for (let i = -1; i <= 1; i++) {
    p(i * 0.302, h + 0.06, 0, 0.275, 0.08, 0.87, slate)
    p(i * 0.302 + 0.046, h + 0.14, 0, 0.18, 0.08, 0.87, '#7188a4')
    glass(i * 0.302 - 0.05, h + 0.14, 0, 0.018, 0.065, 0.76)
  }
  if (factory) {
    for (let j = 0; j < (name === 'Megafabrik' ? 3 : 2); j++) {
      const x = -0.327 + j * 0.29,
        base = h + 0.19
      for (let i = 0; i < 5; i++) p(x, base + i * 0.14, -0.27, 0.143, 0.14, 0.143, i % 2 ? cream : '#b43d35')
      p(x, base + 0.7, -0.27, 0.18, 0.055, 0.18, ink)
    }
  } else if (name === 'Sägewerk') {
    for (let i = -1; i <= 1; i++) p(i * 0.19, h + 0.215, 0, 0.16, 0.17, 0.73, wood)
    for (let i = -1; i <= 1; i++) p(i * 0.19, h + 0.235, 0.371, 0.12, 0.125, 0.02, '#ffc471')
  } else {
    p(0.245, h + 0.16, -0.18, 0.21, 0.25, 0.32, '#91a7b3')
    for (let i = -1; i <= 1; i++) p(0.245 + i * 0.055, h + 0.41, -0.18, 0.03, 0.015, 0.24, ink)
  }
}

function apartments(p, glass, name, level, detail) {
  const floors = level + (name === 'Hochhaus' ? 6 : name === 'Skyline' ? 7 : 2),
    h = 0.12 + floors * 0.35
  p(0, 0, 0, 0.8, h, 0.77, name === 'Hochhaus' ? '#5983a4' : '#dd9470')
  for (let i = 0; i < floors; i++) {
    const y = 0.18 + 0.35 * i
    for (const a of sides) {
      glass(a * 0.234, y, 0.39, 0.22, 0.17, 0.024)
      glass(a * 0.405, y, 0, 0.023, 0.17, 0.43)
      if (detail) p(a * 0.234, y - 0.048, 0.421, 0.265, 0.046, 0.1, cream)
    }
    p(0, y + 0.248, 0, 0.85, 0.028, 0.81, cream)
  }
  p(0, 0.005, 0.4, 0.18, 0.36, 0.036, ink)
  p(0, h, 0, 0.91, 0.08, 0.87, slate)
  p(-0.16, h + 0.08, -0.1, 0.37, 0.14, 0.35, '#9bafbf')
  p(0.22, h + 0.08, -0.21, 0.04, 0.31, 0.04, ink)
  glass(0.22, h + 0.39, -0.21, 0.07, 0.065, 0.07)
}

export function streetBuilding(box, lit, x, z, plot, evening, detail) {
  const p = (u, y, v, w, h, d, c) => box(x + u, y, z + v, w, h, d, c)
  const glass = (u, y, v, w, h, d) =>
    (evening ? lit : box)(x + u, y, z + v, w, h, d, evening ? '#ffcd72' : '#87c4d2')
  const { name, level } = plot
  switch (name) {
    case 'Bäckerei':
    case 'Café':
    case 'Kiosk':
      shop(p, glass, name, level, detail)
      break
    case 'Fabrik':
    case 'Megafabrik':
    case 'Schmelzwerk':
    case 'Kraftwerk':
    case 'Werkstatt':
    case 'Sägewerk':
    case 'Frachtdepot':
      works(p, glass, name, level, detail)
      break
    case 'Wohnblock':
    case 'Hochhaus':
    case 'Skyline':
      apartments(p, glass, name, level, detail)
      break
    case 'Gewächshaus': {
      const h = 0.42 + 0.11 * level
      p(0, 0, 0, 0.97, 0.13, 0.86, wood)
      for (let i = 0; i < 4; i++)
        p(0, 0.13 + (i * h) / 4, 0, 0.91 - i * 0.145, h / 4, 0.8, i % 2 ? '#80c9b9' : '#a0e3ce')
      for (let i = -1; i <= 1; i++) p(0, 0.08, i * 0.38, 0.95, 0.05, 0.06, cream)
      for (let i = -2; i <= 2; i++)
        p(i * 0.187, 0.13, 0.404, 0.027, h * (1.02 - Math.abs(i) * 0.27), 0.03, cream)
      p(0, h + 0.13, 0, 0.48, 0.05, 0.86, cream)
      p(0, 0.06, 0.428, 0.21, 0.38, 0.04, '#386e64')
      glass(0, 0.18, 0.454, 0.14, 0.19, 0.017)
      break
    }
    case 'Windrad':
    case 'Mühle':
    case 'Windmühle': {
      const wind = name === 'Windrad',
        h = 0.93 + level * 0.16
      const w = wind ? 0.14 : 0.57
      p(0, 0, 0, w, h, w, cream)
      p(0, h, 0, w + 0.12, 0.14, w + 0.1, '#c44544')
      if (!wind) {
        p(0, 0, 0.29, 0.2, 0.39, 0.033, wood)
        glass(0, 0.52, 0.292, 0.14, 0.15, 0.025)
      }
      const z = w / 2 + 0.065
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.61
        for (let l = 1; l <= 5; l++)
          p(
            Math.cos(a) * l * 0.094,
            h + Math.sin(a) * l * 0.094,
            z,
            0.115,
            0.115,
            0.055,
            l === 5 ? '#e35239' : wind ? cream : '#b67a41',
          )
      }
      p(0, h, z, 0.19, 0.16, 0.15, slate)
      break
    }
    case 'Solaranlage':
    case 'Batterie': {
      if (name === 'Batterie') {
        p(0, 0, 0, 0.71, 0.9, 0.57, ink)
        for (const a of sides) p(a * 0.18, 0.9, 0, 0.13, 0.12, 0.19, a > 0 ? '#cf403f' : slate)
        for (let i = 0; i < 4; i++)
          p(0, 0.105 + i * 0.18, 0.29, 0.5, 0.13, 0.033, i < level ? '#71df8a' : slate)
      } else {
        for (let row = 0; row < 4; row++) {
          const h = 0.19 + 0.08 * (3 - row)
          p(0, 0, row * 0.23 - 0.34, 0.17, h, 0.11, slate)
          p(0, h, row * 0.23 - 0.34, 0.96, 0.04, 0.235, cream)
          for (let j = -1; j <= 1; j++)
            p(
              j * 0.31,
              h + 0.04,
              row * 0.23 - 0.34,
              0.29,
              0.016,
              0.205,
              (j + row) % 2 ? '#314380' : '#3e63aa',
            )
        }
      }
      break
    }
    case 'Dorfplatz':
    case 'Monument':
    case 'Marathon-Denkmal':
    case 'Steinbruch': {
      const stone = name === 'Steinbruch'
      for (let i = 0; i < 3; i++)
        p(0, i * 0.085, 0, 0.96 - i * 0.14, 0.085, 0.96 - i * 0.14, i === 1 ? slate : '#c6b8a5')
      if (stone) {
        for (let i = -1; i < 2; i++)
          p(i * 0.19, 0.25, i * 0.13, 0.24, 0.14 + (i + 1) * 0.12, 0.28, i ? '#785554' : '#a88370')
      } else if (name === 'Dorfplatz') {
        p(0, 0.25, 0, 0.61, 0.03, 0.61, '#5ac5e6')
        p(0, 0.27, 0, 0.1, 0.38, 0.1, '#9cebff')
        p(0, 0.54, 0, 0.28, 0.05, 0.28, '#78d2ee')
      } else {
        p(0, 0.25, 0, 0.28, 0.63, 0.28, slate)
        p(0, 0.88, 0, 0.4, 0.09, 0.4, cream)
        p(0, 0.97, 0, 0.22, 0.28, 0.23, gold)
        if (name === 'Marathon-Denkmal') for (const a of sides) p(a * 0.16, 1.1, 0, 0.12, 0.11, 0.08, gold)
      }
      break
    }
    case 'Schloss': {
      const h = 0.65 + level * 0.14
      p(0, 0, 0, 0.86, h, 0.74, '#cea789')
      p(0, 0, 0.38, 0.23, 0.45, 0.04, wood)
      for (const a of sides)
        for (const b of sides) {
          p(a * 0.33, 0, b * 0.33, 0.26, h + 0.25, 0.26, cream)
          glass(a * 0.33, 0.48, b * 0.33 + 0.134, 0.083, 0.176, 0.02)
          for (let i = 0; i < 3; i++)
            p(a * 0.33, h + 0.25 + i * 0.12, b * 0.33, 0.33 - i * 0.105, 0.12, 0.33 - i * 0.105, '#6843a0')
        }
      p(0, h, 0, 0.04, 0.82, 0.04, wood)
      p(0.13, h + 0.66, 0, 0.25, 0.16, 0.044, '#ed4b56')
      break
    }
    case 'Stadion': {
      p(0, 0, 0, 0.96, 0.15, 0.96, slate)
      p(0, 0.15, 0, 0.71, 0.035, 0.87, '#56b867')
      p(0, 0.185, 0, 0.7, 0.01, 0.025, cream)
      for (const a of sides) {
        p(0.4 * a, 0.15, 0, 0.16, 0.26, 0.92, '#c9404b')
        p(0.41 * a, 0.41, 0, 0.165, 0.04, 0.93, cream)
        p(0, 0.185, 0.39 * a, 0.29, 0.1, 0.049, cream)
      }
      break
    }
    case 'Bahnhof':
    case 'Kino':
    case 'Disco':
    case 'Dorfdisco':
    case 'Bibliothek':
    case 'Universität':
    case 'Bauernhof': {
      const station = name === 'Bahnhof',
        barn = name === 'Bauernhof',
        cinema = name === 'Kino',
        disco = name.endsWith('isco')
      const h = 0.55 + level * 0.14,
        wall = barn ? '#b84338' : station ? '#df9f62' : disco ? '#58427e' : cinema ? '#cc3e55' : '#cfb596'
      p(0, 0, -0.071, 0.9, h, 0.72, wall)
      p(0, 0, 0.3, 0.28, 0.41, 0.035, wood)
      for (const a of sides) {
        glass(a * 0.298, 0.175, 0.298, 0.15, 0.27, 0.024)
        glass(a * 0.454, 0.18, -0.07, 0.024, 0.24, 0.36)
        p(a * 0.408, 0, 0.413, 0.067, h, 0.073, cream)
      }
      p(0, h, 0, 0.99, 0.065, 0.98, cream)
      if (cinema || disco) {
        p(0, h + 0.062, 0, 0.94, 0.13, 0.93, ink)
        p(0, 0.39, 0.397, 0.88, 0.25, 0.16, cinema ? '#ffcd68' : ink)
        for (let i = -3; i <= 3; i++)
          lit(
            x + i * 0.116,
            0.45,
            z + 0.484,
            0.072,
            0.088,
            0.024,
            cinema ? '#fff5b4' : i % 2 ? '#fa6aaa' : '#59e8ef',
          )
        p(0, h + 0.19, 0, 0.32, 0.18, 0.28, cinema ? '#e74f44' : '#7bbde5')
      } else {
        for (let i = 0; i < 4; i++)
          p(0, h + 0.065 + i * 0.067, 0, 0.96 - i * 0.22, 0.068, 0.95, station ? '#366271' : slate)
        if (station) {
          p(0, h + 0.06, 0.395, 0.378, 0.33, 0.16, wood)
          p(0, h + 0.096, 0.475, 0.28, 0.26, 0.034, cream)
          p(0, h + 0.214, 0.495, 0.026, 0.115, 0.02, ink)
          p(0.053, h + 0.214, 0.495, 0.124, 0.026, 0.02, ink)
        } else if (barn) {
          for (let i = -2; i <= 2; i++)
            for (const a of sides) p(i * 0.045, 0.19 + a * i * 0.061, 0.328, 0.048, 0.075, 0.028, cream)
          p(0.3, h + 0.08, -0.28, 0.21, 0.45, 0.23, '#a5bac4')
        } else {
          for (const a of sides) p(a * 0.184, 0, 0.414, 0.075, h, 0.079, cream)
          p(0, 0.02, 0.4, 0.77, 0.06, 0.18, slate)
          p(0, 0.08, 0.381, 0.72, 0.05, 0.14, cream)
          if (name === 'Universität') p(0, h + 0.33, 0, 0.25, 0.21, 0.25, gold)
        }
      }
      break
    }
    case 'Observatorium':
    case 'Mondbasis':
    case 'Labor':
    case 'Hamster-Hauptquartier': {
      const h = 0.43 + 0.11 * level
      p(0, 0, 0, 0.84, h, 0.84, name === 'Labor' ? '#86acb7' : slate)
      p(0, h - 0.19, 0, 0.87, 0.09, 0.87, '#67d6e0')
      p(0, 0, 0.43, 0.22, 0.35, 0.035, ink)
      for (let i = 0; i < 4; i++) p(0, h + i * 0.114, 0, 0.89 - i * 0.13, 0.115, 0.89 - i * 0.13, cream)
      if (name === 'Observatorium') {
        for (let i = 0; i < 4; i++) p(0.1 * i, h + 0.35 + i * 0.089, 0.015, 0.15, 0.15, 0.16, slate)
        p(0.4, h + 0.69, 0.015, 0.15, 0.2, 0.21, ink)
      } else if (name === 'Hamster-Hauptquartier') {
        for (const a of sides) {
          p(a * 0.28, h + 0.32, 0, 0.18, 0.23, 0.16, '#e89555')
          p(a * 0.166, h + 0.12, 0.39, 0.07, 0.092, 0.03, ink)
        }
        p(0, h + 0.045, 0.445, 0.11, 0.063, 0.041, '#ea828a')
      } else if (name === 'Labor')
        for (const a of sides) p(a * 0.25, h + 0.11, -0.23, 0.085, 0.53, 0.085, '#49bcb7')
      break
    }
    case 'Hafen':
    case 'Flughafen':
    case 'Raumhafen': {
      const port = name === 'Hafen',
        space = name === 'Raumhafen'
      p(0, 0, 0, 0.99, 0.11, 0.99, port ? '#439dc9' : slate)
      p(-0.27, 0.1, -0.28, 0.18, 0.93, 0.18, cream)
      p(-0.27, 1, -0.28, 0.4, 0.13, 0.37, ink)
      glass(-0.27, 1.13, -0.28, 0.353, 0.145, 0.32)
      p(-0.27, 1.275, -0.28, 0.39, 0.06, 0.36, '#dd5043')
      if (space) {
        p(0.17, 0.11, 0.13, 0.225, 0.84, 0.225, cream)
        p(0.17, 0.95, 0.13, 0.16, 0.17, 0.16, '#ef4e31')
        p(0.17, 1.12, 0.13, 0.078, 0.11, 0.083, gold)
        for (const a of sides) p(0.17 + a * 0.14, 0.12, 0.13, 0.09, 0.26, 0.18, '#cf3936')
      } else if (port) {
        p(0, 0.12, 0.21, 0.87, 0.06, 0.33, wood)
        for (const a of sides) p(a * 0.38, 0, 0.3, 0.09, 0.35, 0.09, wood)
      } else for (let i = -2; i <= 2; i++) p(0.2, 0.11, i * 0.2, 0.04, 0.015, 0.12, cream)
      break
    }
    case 'Bank':
      for (const a of sides) p(a * 0.27, 0, 0, 0.08, 0.19, 0.28, ink)
      p(0, 0.18, 0, 0.8, 0.065, 0.32, wood)
      for (const y of [0.24, 0.337]) p(0, y, -0.14, 0.8, 0.098, 0.06, '#bf7848')
      break
    default:
      return false
  }
  return true
}

export function treeModel(box, x, z, s, green, kind, season, detail) {
  const part = (u, y, v, w, h, d, c) => box(x + u * s, y * s, z + v * s, w * s, h * s, d * s, c)
  const winter = season === 4,
    autumn = season === 3
  const leaves = autumn ? ['#d97827', '#cc5027', '#eea12d'][kind] : winter ? '#54878a' : green
  const top = winter ? '#f0fcff' : autumn ? '#ffbf3e' : ['#72b94f', '#9aca50', '#58ab6c'][kind]
  part(0, 0, 0, 0.155, 0.75, 0.155, kind === 1 ? '#eeddb2' : '#754535')
  if (kind === 0) {
    for (let i = 0; i < 3; i++) {
      const width = 0.96 - i * 0.254
      part(0, 0.35 + i * 0.32, 0, width, 0.355, width, leaves)
      if (winter || (detail && i === 2)) part(0, 0.68 + i * 0.32, 0, width + 0.018, 0.061, width + 0.018, top)
    }
  } else if (kind === 1) {
    part(0, 0.38, 0, 0.5, 0.89, 0.53, leaves)
    part(0, 1.26, 0, 0.34, 0.23, 0.36, top)
    if (detail) part(-0.23, 0.69, 0.08, 0.19, 0.41, 0.42, top)
  } else {
    part(0, 0.45, 0, 0.85, 0.58, 0.76, leaves)
    part(-0.05, 1, 0, 0.62, 0.22, 0.59, top)
    if (detail) {
      part(0.26, 0.64, 0.26, 0.43, 0.33, 0.41, leaves)
      part(0.26, 0.96, 0.26, 0.39, 0.07, 0.39, top)
      if (season === 1) for (const a of sides) part(a * 0.21, 0.78, 0.39, 0.102, 0.1, 0.11, '#ffb4ba')
    }
  }
}

export function verge(box, x, z, kind, detail) {
  if (kind === 0) {
    box(x, 0.004, z, 0.38, 0.17, 0.27, '#376f47')
    box(x - 0.04, 0.17, z, 0.23, 0.085, 0.23, '#75ae48')
    if (detail) box(x + 0.16, 0.012, z + 0.075, 0.16, 0.13, 0.18, '#8dc654')
  } else {
    for (let i = 0; i < (detail ? 3 : 1); i++) {
      const u = x + [0, -0.106, 0.108][i],
        v = z + [0, 0.068, 0.036][i],
        y = [0.135, 0.083, 0.103][i]
      box(u, 0, v, 0.025, y, 0.025, '#467741')
      box(u, y, v, 0.082, 0.062, 0.078, [cream, '#ff7084', '#ffcb37', '#ac89e4'][(kind + i) % 4])
    }
  }
}

export function fence(box, x, z) {
  for (let i = -2; i <= 2; i++) box(x + i * 0.165, 0, z, 0.082, 0.21, 0.048, cream)
  box(x, 0.073, z, 0.8, 0.061, 0.05, '#dfa86b')
}
