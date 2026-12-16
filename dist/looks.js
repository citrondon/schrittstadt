// Stable indices keep the original wardrobe and old saves intact.
export const options = {
  Haar: ['Braun', 'Blond', 'Schwarz', 'Pink', 'Kupfer', 'Silber', 'Lagune', 'Flieder'],
  Frisur: ['Kurz', 'Zopf', 'Locken', 'Iro', 'Dutt', 'Lang'],
  Jacke: [
    'Sonne',
    'Minze',
    'Beere',
    'Eis',
    'Wald',
    'Jeans',
    'Mandarine',
    'Lila',
    'Creme',
    'Kohle',
    'Rose',
    'Renntrikot',
  ],
  Schuhe: ['Weiß', 'Rot', 'Gold', 'Minze', 'Blau', 'Orange', 'Pink', 'Schwarz'],
  Rucksack: ['Blau', 'Grün', 'Lila', 'Ohne', 'Drache'],
  Hut: ['Cap', 'Ohne', 'Krone', 'Zylinder', 'Bommel', 'Strohhut'],
  Brille: ['Ohne', 'Sonnenbrille', 'Rund', 'Sport'],
  Begleiter: ['Ohne', 'Katze', 'Hund', 'Fuchs'],
  Laufstil: ['Normal', 'Hüpfen', 'Gleiten'],
  Geist: ['Türkis', 'Flieder', 'Gold'],
  Kostüm: ['Automatisch', 'Pirat', 'Zauberer', 'Astronaut'],
  Haut: ['Honig', 'Porzellan', 'Pfirsich', 'Karamell', 'Kastanie', 'Ebenholz'],
  Hose: ['Indigo', 'Wald', 'Sand', 'Beere', 'Nacht', 'Himmel', 'Zimt', 'Violett'],
  Fell: ['Goldhamster', 'Panda', 'Schneeball', 'Zimt', 'Keks', 'Silber', 'Schoko', 'Pfirsich'],
  Halstuch: ['Ohne', 'Rot', 'Türkis', 'Flieder', 'Gründerschal'],
  Mütze: ['Ohne', 'Barett', 'Zylinder', 'Blümchen'],
  Laufrad: ['Klassisch', 'Minze', 'Sonnengelb', 'Beere', 'Ozean', 'Neon'],
}
export const swatches = {
  Haar: ['#492336', '#e4b25a', '#1a1732', '#ee86ac', '#bc542f', '#dfdfef', '#42cabc', '#b78afd'],
  Haut: ['#ffcc8a', '#ffe2d1', '#f3b49b', '#d78c59', '#985433', '#60392d'],
  Jacke: [
    '#ffcd39',
    '#7af2be',
    '#ec5781',
    '#abddff',
    '#399669',
    '#467dd2',
    '#ff7b32',
    '#aa7bee',
    '#fff0cd',
    '#343445',
    '#ff99b8',
    '#e9384d',
  ],
  Hose: ['#425c8e', '#30735a', '#c8a772', '#ad3e6e', '#282040', '#64abcd', '#a35a49', '#794fb1'],
  Schuhe: ['#fff4d5', '#e54b60', '#ffd754', '#69f2ce', '#468dff', '#ff8a46', '#fb79bc', '#292035'],
  Fell: ['#ffae53', '#faf2de', '#fcfbf5', '#c86b46', '#eacd94', '#a7b3cd', '#874d42', '#ffb499'],
  Laufrad: ['#df8c4c', '#5de4be', '#ffe16f', '#f26a9e', '#72c8f7', '#60ff48'],
  Halstuch: ['', '#ff485a', '#4fe5d4', '#c883ff', '#ffcf44'],
  Geist: ['#38dfeb', '#d29cff', '#ffbe55'],
}
export const backpacks = [
  ['#23416a', '#37788a'],
  ['#2e7056', '#55b77d'],
  ['#7543a6', '#a079d6'],
  null,
  ['#34704c', '#75bd69'],
]
const bodyFur = ['#dc7a3d', '#373044', '#d4e5fc', '#884034', '#b99066', '#68768d', '#63322a', '#e98364']
export function hamsterFur(look, rank) {
  return !look.Fell && rank >= 8 ? '#96bfea' : bodyFur[look.Fell]
}
export function hamsterRim(look, rank) {
  return !look.Laufrad && rank > 0 ? '#84c2de' : swatches.Laufrad[look.Laufrad]
}
export function hamsterCostume(look, rank) {
  return look.Kostüm || (rank === 7 ? 1 : rank === 9 ? 3 : 0)
}
export const styles = swatches.Jacke
export const keys = Object.keys(options)
export function initialStyle() {
  return Object.fromEntries(keys.map((k) => [k, 0]))
}
export function checkLook(style) {
  if (
    !style ||
    Array.isArray(style) ||
    Object.keys(style).length !== keys.length ||
    keys.some((k) => !Number.isInteger(style[k]) || !options[k][style[k]])
  )
    throw Error('Ungültiges Outfit.')
}
export function initLooks(c) {
  if (!c.style) throw Error('Fehlendes Outfit.')
  for (const k of keys.slice(11)) if (!Object.hasOwn(c.style, k)) c.style[k] = 0
  if (c.outfits === undefined) c.outfits = [null, null, null]
  checkLooks(c)
}
export function checkLooks(c) {
  checkLook(c.style)
  if (!Array.isArray(c.outfits) || c.outfits.length !== 3) throw Error('Ungültige Lieblingsoutfits.')
  for (const s of c.outfits) if (s !== null) checkLook(s)
}
const badges = {
  Jacke: { 1: 'Die ersten Schritte', 3: 'Frühaufsteher', 11: 'Bahnhofsduell' },
  Hut: { 2: 'Marathon', 3: 'Stromanbieter' },
  Kostüm: { 2: 'Nachtwanderer', 3: 'Weltenbummler' },
  Schuhe: { 2: 'Geisterjäger' },
  Brille: { 1: 'Kaffeeläufer' },
  Geist: { 2: 'Hamstermillionär' },
  Halstuch: { 4: 'Stadtgründer' },
}
const hints = {
  'Die ersten Schritte': '100 m gehen',
  Frühaufsteher: 'Vor 7 Uhr laufen',
  Bahnhofsduell: 'Ein Freundesduell abschließen',
  Marathon: '42,195 km gehen',
  Stromanbieter: '10 km gehen',
  Nachtwanderer: 'Ab 22 Uhr laufen',
  Weltenbummler: 'Alle Regionen erkunden',
  Geisterjäger: 'Ein Rennen gewinnen',
  Kaffeeläufer: '1 km gehen',
  Hamstermillionär: '1 Million Gold sammeln',
  Stadtgründer: 'Die Ortsschild-Quest abschließen',
}
export function locked(c, key, i) {
  const badge = badges[key]?.[i]
  if (badge && !c.awards.includes(badge)) return hints[badge]
  if (key === 'Begleiter' && i === 2 && c.meters < 5000) return '5 km gehen'
  if (key === 'Begleiter' && i === 3 && !c.album.includes(3)) return 'Weißen Fuchs entdecken'
  if (key === 'Rucksack' && i === 4 && c.meters < 25000) return '25 km gehen'
  if (key === 'Laufrad' && i === 5 && c.meters < 10000) return '10 km gehen'
  return ''
}
export function randomLook(c) {
  return Object.fromEntries(
    keys.map((k) => {
      const allowed = options[k].map((_, i) => i).filter((i) => !locked(c, k, i))
      return [k, allowed[Math.floor(Math.random() * allowed.length)]]
    }),
  )
}
