export const choices = {
  Symbol: [
    'Herz',
    'Blatt',
    'Berg',
    'Stern',
    'Sonne',
    'Mond',
    'Tanne',
    'Blitz',
    'Haus',
    'Krone',
    'Flügel',
    'Pfote',
  ],
  Form: ['Schild', 'Rund', 'Raute', 'Banner'],
  Stadtfarbe: ['Meer', 'Wald', 'Brombeere', 'Rubin', 'Nacht', 'Veilchen', 'Rost', 'Kobalt'],
  Dach: ['Ziegel', 'Schiefer', 'Moos', 'Pflaume', 'Kupfer', 'Nordsee'],
  Fassade: ['Aprikose', 'Vanille', 'Salbei', 'Rosa', 'Himmel', 'Flieder'],
  Tür: ['Holz', 'Kirsche', 'Blau', 'Tanne', 'Ocker', 'Violett'],
  Garten: ['Blumen', 'Lavendel', 'Sonnenblumen', 'Pilze'],
  Fahne: ['Stadtwappen', 'Freundschaft'],
}
export const paints = {
  Stadtfarbe: ['#247588', '#307550', '#922e68', '#ad3948', '#283358', '#63419c', '#a04d26', '#3655b6'],
  Dach: ['#bf4554', '#496392', '#417e5a', '#823e75', '#ce693e', '#277e8c'],
  Fassade: ['#e19a6f', '#fce0a7', '#a4cc97', '#f19eab', '#9dccdc', '#c7aadf'],
  Tür: ['#83464b', '#b2304d', '#346098', '#27604a', '#d99335', '#604b99'],
  Garten: ['#ff8492', '#b091ff', '#ffdb52', '#ff6246'],
}
export const baseDesign = () => Object.fromEntries(Object.keys(choices).map((k) => [k, 0]))
export function checkDesign(d) {
  if (
    !d ||
    Array.isArray(d) ||
    Object.keys(d).length !== Object.keys(choices).length ||
    Object.keys(choices).some((k) => !Number.isInteger(d[k]) || !choices[k][d[k]])
  )
    throw Error('Ungültige Stadtgestaltung.')
}
export function designLock(c, k, i) {
  if (k === 'Symbol' && i === 11 && c.meters < 500) return '500 m gehen'
  if (k === 'Fahne' && i === 1 && !c.awards.includes('Städtefreund') && !c.tradeRoute)
    return 'Eine Partnerstadt besuchen'
  return ''
}
// Seven-pixel motifs keep even the small station flags readable.
const motifs = [
  [54, 127, 127, 127, 62, 28, 8],
  [7, 31, 61, 59, 54, 24, 32],
  [8, 28, 42, 93, 119, 127, 127],
  [8, 8, 127, 62, 28, 54, 34],
  [73, 28, 62, 127, 62, 28, 73],
  [28, 50, 96, 96, 97, 51, 30],
  [8, 28, 62, 28, 62, 127, 8],
  [14, 28, 56, 62, 14, 28, 16],
  [8, 28, 62, 127, 54, 54, 54],
  [0, 73, 107, 127, 62, 0, 62],
  [0, 127, 63, 12, 30, 7, 0],
  [34, 34, 73, 8, 28, 62, 54],
]
export function crest(g, d, x, y, n = 1) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  // Snap small emblems to whole pixels, including the two friendship crests.
  const small = n < 1
  if (!small) g.scale(n, n)
  const radius = small ? 5 : 7
  for (let j = -radius; j <= radius; j++) {
    const h = [
      j <= 1 ? radius : radius - Math.ceil((j - 1) * 0.92),
      Math.round(Math.sqrt(radius * radius + 5 - j * j)),
      Math.min(radius + 1, radius + 1 - Math.abs(j) + (small ? 1 : 0)),
      j === radius ? radius - 3 : radius - 1,
    ][d.Form]
    g.fillStyle = '#ffdc87'
    g.fillRect(-h, j, h * 2 + 1, 1)
    if (Math.abs(j) < radius) {
      g.fillStyle = paints.Stadtfarbe[d.Stadtfarbe]
      g.fillRect(1 - h, j, 2 * h - 1, 1)
    }
  }
  g.fillStyle = '#fff7ca'
  motifs[d.Symbol].forEach((bits, j) => {
    for (let i = 0; i < 7; i++) if (bits & (64 >> i)) g.fillRect(i - 3, j - 3, 1, 1)
  })
  g.restore()
}

// Each number describes one row of the painted letters on the town sign.
// Ordinary antialiased text at this size becomes blurry when the scene is magnified.
const letters = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [7, 8, 8, 8, 8, 8, 7],
  D: [14, 9, 9, 9, 9, 9, 14],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [9, 9, 9, 15, 9, 9, 9],
  I: [7, 2, 2, 2, 2, 2, 7],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [7, 8, 8, 6, 1, 1, 14],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  Ö: [10, 0, 14, 17, 17, 17, 14],
  Ü: [10, 0, 17, 17, 17, 17, 14],
  ' ': [0, 0, 0],
  '-': [0, 0, 0, 7],
  '.': [0, 0, 0, 0, 0, 3, 3],
  "'": [1, 1],
  0: [6, 9, 9, 9, 9, 9, 6],
  1: [2, 6, 2, 2, 2, 2, 7],
  2: [14, 1, 1, 6, 8, 8, 15],
  3: [14, 1, 1, 6, 1, 1, 14],
  4: [2, 6, 10, 10, 15, 2, 2],
  5: [15, 8, 8, 14, 1, 1, 14],
  6: [6, 8, 8, 14, 9, 9, 6],
  7: [15, 1, 1, 2, 4, 4, 4],
  8: [6, 9, 9, 6, 9, 9, 6],
  9: [6, 9, 9, 7, 1, 1, 6],
  i: [1, 0, 1, 1, 1, 1, 1],
  n: [0, 0, 14, 9, 9, 9, 9],
  w: [0, 0, 17, 17, 21, 21, 10],
  o: [0, 0, 6, 9, 9, 9, 6],
  h: [8, 8, 14, 9, 9, 9, 9],
  e: [0, 0, 6, 9, 15, 8, 7],
  r: [0, 0, 11, 12, 8, 8, 8],
}
function lettering(g, text, cx, top, maxWidth) {
  const glyphs = Array.from(text, (ch) => letters[ch])
  const width = (glyph) => (glyph === letters[' '] ? 3 : 32 - Math.clz32(Math.max(...glyph)))
  const length = glyphs.every(Boolean) ? glyphs.reduce((n, glyph) => n + width(glyph) + 1, -1) : Infinity
  if (length > maxWidth) {
    // Preserve long town names and characters outside the pixel alphabet.
    g.font = '14px Jersey, sans-serif'
    g.textAlign = 'center'
    g.fillText(text, cx, top + 7, maxWidth)
    return
  }
  let x = Math.round(cx - length / 2)
  for (const glyph of glyphs) {
    const w = width(glyph)
    glyph.forEach((bits, row) => {
      for (let i = 0; i < w; i++) if (bits & (1 << i)) g.fillRect(x + w - 1 - i, top + row, 1, 1)
    })
    x += w + 1
  }
}
export function signboard(g, d, name, people, x, y, lift = 0) {
  g.save()
  g.translate(Math.round(x), Math.round(y) - lift)
  const rect = (a, b, w, h, col) => {
    g.fillStyle = col
    g.fillRect(a, b, w, h)
  }
  const ink = '#251a37',
    color = paints.Stadtfarbe[d.Stadtfarbe]
  for (const dx of [-35, 31]) {
    rect(dx, -15, 5, 16 + lift, ink)
    rect(dx + 1, -14, 3, 14 + lift, '#9a5245')
    rect(dx + 1, -12, 1, 12 + lift, '#e1935b')
    rect(dx - 1, lift - 3, 7, 4, ink)
    rect(dx, lift - 2, 5, 2, '#825450')
  }
  rect(-52, -38, 104, 28, ink)
  rect(-50, -40, 100, 32, ink)
  rect(-50, -37, 100, 26, '#e0a45f')
  rect(-49, -38, 98, 27, '#ffe19a')
  rect(-49, -36, 98, 24, color)
  rect(-48, -35, 96, 22, '#0e173457')
  rect(-27, -34, 1, 20, '#ffffff3d')
  crest(g, d, -38, -24)
  g.fillStyle = '#fffbde'
  lettering(g, name.toUpperCase(), 11, -33, 71)
  g.fillStyle = '#baf5ec'
  lettering(g, people + ' Einwohner', 11, -22, 71)
  g.restore()
}
export function flag(g, d, x, y, t) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  const ink = '#281a39'
  g.fillStyle = ink
  g.fillRect(-1, -36, 3, 37)
  g.fillRect(-2, -39, 5, 5)
  g.fillStyle = '#ffda78'
  g.fillRect(-1, -38, 3, 3)
  g.fillStyle = '#dc9257'
  g.fillRect(0, -34, 1, 34)
  // Only the loose end ripples. The two gold hems always enclose the emblem.
  for (let i = 0; i < 24; i++) {
    const offset = Math.round((Math.sin(i * 0.27 + t * 2.7) * Math.max(0, i - 16)) / 4)
    g.fillStyle = ink
    g.fillRect(2 + i, -34 + offset, 1, 21)
    if (i === 23) continue
    g.fillStyle = '#ffdc87'
    g.fillRect(2 + i, -33 + offset, 1, 19)
    g.fillStyle = paints.Stadtfarbe[d.Stadtfarbe]
    g.fillRect(2 + i, -32 + offset, 1, 17)
    g.fillStyle = '#1316334d'
    g.fillRect(2 + i, -32 + offset, 1, 17)
    if (i > 17) {
      g.fillStyle = '#14153135'
      g.fillRect(2 + i, -32 + offset, 1, 17)
    }
  }
  if (!d.Fahne) crest(g, d, 13, -24)
  else for (const i of [7, 18]) crest(g, { ...d, Symbol: 0 }, i, -24, 0.64)
  g.restore()
}
