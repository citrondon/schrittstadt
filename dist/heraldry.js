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
  g.scale(n, n)
  for (let j = -7; j <= 7; j++) {
    const h = [
      j <= 1 ? 7 : 7 - Math.ceil((j - 1) * 0.92),
      Math.round(Math.sqrt(54 - j * j)),
      8 - Math.abs(j),
      j === 7 ? 4 : 6,
    ][d.Form]
    g.fillStyle = '#ffdc87'
    g.fillRect(-h, j, h * 2 + 1, 1)
    if (Math.abs(j) < 7) {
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
export function signboard(g, d, name, people, x, y) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  const rect = (a, b, w, h, col) => {
    g.fillStyle = col
    g.fillRect(a, b, w, h)
  }
  const ink = '#281a32',
    color = paints.Stadtfarbe[d.Stadtfarbe]
  for (const dx of [-35, 31]) {
    rect(dx, -15, 5, 16, ink)
    rect(dx + 1, -14, 2, 14, '#b4664d')
  }
  rect(-52, -39, 104, 30, ink)
  rect(-50, -37, 100, 26, '#ffdb85')
  rect(-49, -35, 98, 23, color)
  rect(-48, -34, 96, 1, '#ffffff45')
  crest(g, d, -37, -24)
  g.textAlign = 'center'
  g.fillStyle = '#fff6d8'
  g.font = '13px Jersey'
  g.fillText(name, 10, -23, 72)
  g.font = '9px Jersey'
  g.fillText(people + ' Einwohner', 10, -15, 70)
  g.restore()
}
export function flag(g, d, x, y, t) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.fillStyle = '#432646'
  g.fillRect(-1, -35, 3, 36)
  g.fillStyle = '#ffda78'
  g.fillRect(-1, -37, 3, 3)
  for (let i = 0; i < 22; i++) {
    const offset = Math.round((Math.sin(i * 0.22 + t * 3) * i) / 14)
    g.fillStyle = paints.Stadtfarbe[d.Stadtfarbe]
    g.fillRect(i + 1, -33 + offset, 1, 17)
    g.fillStyle = '#ffdf86'
    g.fillRect(i + 1, -17 + offset, 1, 1)
  }
  if (!d.Fahne) crest(g, d, 11, -25)
  else for (const i of [6, 16]) crest(g, { ...d, Symbol: 0 }, i, -25, 0.64)
  g.restore()
}
