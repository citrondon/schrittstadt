import { pen, sprite } from './atlas.js'
import { islands, layout } from './post.js'

const ivory = '#fff3ce',
  ink = '#211e42',
  gold = '#ffc256',
  aqua = '#7ce8da'
const palettes = [
  ['#2c285f', '#935992', '#ff9965', '#ffdf93', '#795480', '#83415d', '#64bc89'],
  ['#131e49', '#235678', '#43a4a8', '#ffdd98', '#215a71', '#503652', '#8ad36c'],
  ['#191743', '#453b96', '#9e87d9', '#ffc2cd', '#514499', '#493769', '#a6ecfa'],
]
function star(r, x, y, size, color) {
  r(x - size, y, 2 * size + 1, 1, color)
  r(x, y - size, 1, 2 * size + 1, color)
}
function cloud(r, x, y, s, color) {
  r(x, y, s * 23, s * 3, color)
  r(x + s * 3, y - s * 3, s * 16, s * 4, color)
  r(x + s * 6, y - s * 6, s * 8, s * 4, color)
  r(x + s * 8, y - s * 8, s * 5, s * 3, color)
  r(x - s * 4, y + s * 4, s * 15, s, color)
}
function island(r, x, y, s, p) {
  for (let n = 0; n < 16; n++) {
    const u = Math.floor(s * (1 - n / 17) * (0.93 + 0.07 * Math.sin(n * 2)))
    r(x - u, y + n * 2, u * 2, 3, n < 4 ? p[5] : ink)
    if (n > 1) r(x - u, y + n * 2, Math.max(3, Math.floor(u * 0.48)), 2, p[5])
    if (n < 11) r(x + u * 0.36, y + n * 2, Math.max(1, u * 0.24), 2, p[4])
  }
  r(x - s, y - 2, 2 * s, 4, p[6])
  r(x - s + 3, y - 3, 2 * s - 6, 2, ivory)
  for (let k = -s + 4; k < s - 3; k += 7) r(x + k, y, 3, 3 + Math.sin(k * 8) * 3, p[6])
}
export function bloom(r, x, y, i, stage, t) {
  const c = [gold, '#f993bc', aqua][i]
  r(x - 5, y - 3, 10, 3, '#9b4255')
  r(x - 6, y - 5, 12, 2, '#fc9269')
  if (!stage) return
  const top = y - 6 - stage * 4
  r(x - 1, top, 2, y - top - 5, '#428875')
  for (let k = 0; k < stage; k++) {
    const side = k % 2 ? 1 : -1
    r(x + side * 3 - 2, y - 9 - k * 3, 5, 2, '#83de7b')
    r(x + side * 5 - 1, y - 10 - k * 3, 3, 1, '#bcf775')
  }
  if (stage === 1) return
  if (i === 1) {
    for (let k = 0; k < 3; k++) {
      r(x - 5 + k * 2, top - k * 2, 11 - k * 4, 2, c)
      r(x, top - k * 2, 1, 2, ivory)
    }
  } else if (i === 2) {
    star(r, x, top, 5, aqua)
    for (let k of [-3, 2]) for (let j of [-3, 2]) r(x + k, top + j, 2, 2, ivory)
  } else {
    r(x - 5, top - 2, 11, 5, c)
    r(x - 2, top - 5, 5, 11, c)
    r(x - 2, top - 2, 5, 5, '#bf5c4d')
  }
  if (stage === 3)
    for (let k = 0; k < 3; k++) star(r, x + Math.cos(t + k * 2) * 9, top + Math.sin(t + k * 2) * 7, 1, ivory)
}
function landmark(r, x, y, i, t) {
  if (i === 0) {
    for (let k = 0; k < 9; k++) {
      let w = 9 - Math.floor(k / 3)
      r(x - w, y - 4 * (k + 1), 2 * w, 4, k % 4 < 2 ? ivory : '#df5544')
      r(x + w - 4, y - 4 * (k + 1), 4, 4, k % 4 < 2 ? '#e09576' : '#aa3b53')
    }
    r(x - 3, y - 9, 6, 9, ink)
    for (let k of [17, 29]) r(x - 2, y - k, 4, 5, ink)
    r(x - 11, y - 38, 22, 3, ink)
    r(x - 8, y - 49, 16, 11, ink)
    r(x - 6, y - 47, 12, 8, gold)
    r(x - 3, y - 47, 5, 8, ivory)
    for (let k = 0; k < 6; k++) r(x - 11 + 2 * k, y - 50 - k * 2, 22 - k * 4, 2, '#ff7450')
    for (let k = 0; k < 48; k++)
      r(x - 8 - k, y - 44 + Math.sin(t) * k * 0.12 - k * 0.06, 1, 3 + k * 0.12, '#fff6bd55')
  } else if (i === 1) {
    for (const [a, b] of [
      [6, 30],
      [-12, 16],
      [19, 12],
    ]) {
      const u = x + a,
        v = y - b
      r(u - 3, v, 7, b, ivory)
      r(u - 2, v + 6, 3, 5, ink)
      for (let k = 0; k < 6; k++)
        r(u - 13 + k * 2, v - k * 2, 27 - k * 4, 2, k < 1 ? ink : k < 3 ? '#d04470' : '#f67d88')
      for (let k of [-6, 0, 6]) r(u + k, v - 6 - (k === 0 ? 3 : 0), 3, 3, ivory)
      for (let k = 0; k < 6; k++)
        star(r, u + Math.sin(k * 5 + t) * 15, v - 10 - ((k * 9 + t * 3) % 17), 1, gold)
    }
  } else {
    r(x - 16, y - 17, 32, 17, '#8e739f')
    r(x - 13, y - 17, 20, 17, ivory)
    for (let k = -10; k < 12; k += 7) r(x + k, y - 11, 4, 7, '#4e4389')
    for (let k = 0; k < 16; k++) {
      const n = Math.round(Math.sqrt(256 - k * k))
      r(x - n, y - 18 - k, n * 2, 1, k < 4 ? '#384385' : '#56aaba')
      r(x - n + 2, y - 18 - k, 4, 1, aqua)
    }
    for (let k = 0; k < 15; k++) r(x - 2 - k, y - 31 - k, 9, 8, ink)
    r(x - 19, y - 46, 11, 6, gold)
    r(x - 19, y - 47, 11, 2, ivory)
  }
}
export function balloon(g, x, y, t, id) {
  const r = pen(g)
  g.save()
  g.translate(Math.round(x), Math.round(y + Math.sin(t * 1.6) * 2))
  for (let side of [-1, 1]) for (let j = 0; j < 20; j++) r(side * (12 - j * 0.24), j - 20, 1, 1, ink)
  sprite(g, id, 0, 6, t, 1)
  r(-11, -1, 22, 10, ink)
  r(-10, 1, 20, 7, '#c06444')
  r(-12, 0, 24, 2, gold)
  r(-5, 1, 10, 7, ivory)
  for (let n = 0; n < 4; n++) {
    r(-5 + n, 1 + n, 2, 1, '#ee765b')
    r(3 - n, 1 + n, 2, 1, '#ee765b')
  }
  for (let n = -17; n < 19; n++) {
    const w = Math.round(Math.sqrt(1 - (n / 19) ** 2) * 20)
    const v = n - 32
    r(-w, v, w * 2, 1, ink)
    r(-w + 1, v, 2 * w - 2, 1, n < 8 ? '#ef5d49' : '#bd4850')
    for (let s of [-1, 1]) r(s * w * 0.55 - w * 0.12, v, Math.max(1, w * 0.26), 1, n < 8 ? ivory : '#efa76a')
    r(-w * 0.1, v, w * 0.2, 1, gold)
  }
  r(-6, -14, 12, 3, ink)
  r(-5, -11, 10, 2, gold)
  r(-12, -44, 3, 5, ivory)
  g.restore()
}
// Draw directly at pixel resolution so even small previews keep sharp silhouettes.
export function sky(g, c, t, i = c.post.route, f = c.post.meters / islands[i].length) {
  if (c.preferences.calm) t = 0
  const w = g.canvas.width,
    h = g.canvas.height,
    r = pen(g),
    p = palettes[i]
  for (let k = 0; k < 32; k++) {
    const s = (k / 32) * 3,
      j = Math.floor(s)
    r(0, (k * h) / 32, w, h / 32 + 1, p[j])
    r(
      0,
      (k * h) / 32,
      w,
      h / 32 + 1,
      p[j + 1] +
        Math.floor(255 * (s - j))
          .toString(16)
          .padStart(2, '0'),
    )
  }
  for (let k = 1; k < 92; k++) {
    const u = (k * 157 + k * k * 7) % w,
      v = (k * 43 + k * k * 19) % Math.ceil(h * 0.47)
    star(r, u, v, k % 12 === 0 ? 1 : 0, Math.sin(k + t * 2) > 0.4 ? ivory : '#ffffff66')
  }
  const sunX = Math.round(w * 0.68),
    sunY = Math.round(h * 0.33)
  for (let k = -19; k < 20; k++) {
    const n = Math.sqrt(19 * 19 - k * k)
    r(sunX - n, sunY + k, 2 * n, 1, k > 8 ? gold : ivory)
  }
  for (let k = 0; k < 8; k++)
    cloud(r, w - ((k * 109 + 4 * t) % (w + 80)), h * 0.37 + (k % 4) * 11, 1 + (k % 2), '#fff3d545')
  for (let j = 0; j < 2; j++)
    for (let x = 0; x < w; x++) {
      const u = x + f * 145 * (j + 1),
        v =
          h * (0.68 + j * 0.095) + Math.sin(u * 0.04) * 8 + Math.cos(u * 0.012) * 12 + Math.sin(u * 0.14) * 2
      r(x, v, 1, h, j ? p[5] : p[4])
    }
  for (let k = 0; k < 14; k++)
    cloud(r, w - ((k * 89 + t * 8 + f * 350) % (w + 90)), h * 0.85 + (k % 4) * 9, 2 + (k % 2), '#fbe7f12b')
  const y = Math.round(h * 0.7),
    left = Math.round(w * 0.16),
    right = Math.round(w * 0.82)
  island(r, left, y, 46, p)
  island(r, right, y, 44, p)
  for (let j = 0; j < 3; j++) bloom(r, left - 24 + 23 * j, y - 3, j, c.post.beds[j], t)
  landmark(r, right + 9, y - 3, i, t)
  sprite(g, islands[i].pet, right - 20, y - 3, t)
  for (let j = 0; j < 13; j++) {
    const a = j / 12
    star(
      r,
      left + 42 + (right - left - 84) * a,
      y - 12 - 18 * Math.sin(a * Math.PI),
      a <= f ? 1 : 0,
      a <= f ? gold : ivory,
    )
  }
  balloon(
    g,
    left + 28 + f * (right - left - 63),
    y - 17 - 19 * Math.sin(f * Math.PI),
    t,
    Math.max(0, c.pets.buddy),
  )
}
export function postcard(c, i, j) {
  const art = document.createElement('canvas'),
    out = document.createElement('canvas')
  art.width = 360
  art.height = 170
  sky(art.getContext('2d'), c, 1.3, i, 0.62)
  out.width = 1134
  out.height = 720
  const g = out.getContext('2d'),
    isle = islands[i]
  g.imageSmoothingEnabled = false
  g.fillStyle = ivory
  g.fillRect(0, 0, out.width, out.height)
  g.drawImage(art, 27, 27, 1080, 510)
  g.fillStyle = ink
  g.font = '62px Jersey'
  g.fillText('Grüße aus ' + isle.name, 42, 605)
  g.font = '32px Space'
  g.fillText(isle.letters[j][0] + '  ·  ' + isle.friend, 43, 663, 830)
  g.strokeStyle = '#ac5348'
  g.lineWidth = 4
  g.strokeRect(927, 560, 159, 130)
  g.fillStyle = '#ac5348'
  g.textAlign = 'center'
  g.font = '32px Jersey'
  g.fillText('STERNENPOST', 1007, 601)
  g.font = '60px Jersey'
  g.fillText('0' + (i * 3 + j + 1), 1006, 659)
  const a = document.createElement('a')
  a.href = out.toDataURL()
  a.download = 'Schrittstadt-' + isle.name + '-' + (j + 1) + '.png'
  a.click()
}
export function cavern(g, c, t) {
  const q = c.post.cave,
    { tiles, gems, exit } = layout(q.clears),
    r = pen(g)
  const color = [aqua, '#ff87a2', '#96aaff'][q.clears % 3]
  r(0, 0, 260, 180, '#17132f')
  for (let k = 0; k < 117; k++) {
    const x = (k % 13) * 20,
      y = Math.floor(k / 13) * 20
    if (!tiles.has(k)) {
      r(x, y, 19, 17, '#35335d')
      r(x + 1, y + 1, 17, 2, '#514876')
      r(x + 3 + (k % 8), y + 6, 4, 3, '#43406b')
      if (k % 7 === 1) r(x + 4, y + 12, 3, 6, color)
    } else {
      r(x, y, 20, 20, '#191836')
      r(x + 3, y + 4, 2, 1, '#574778')
      r(x + 11, y + 15, 3, 1, '#574778')
      if (k === exit) {
        r(x + 2, y + 5, 16, 12, q.mask === 7 ? gold : '#756184')
        r(x + 2, y + 10, 16, 2, ink)
        r(x + 8, y + 9, 4, 5, ivory)
      }
      const i = gems.indexOf(k)
      if (i >= 0 && !(q.mask & (1 << i))) {
        for (let j = -7; j <= 7; j++) {
          const n = Math.round((7 - Math.abs(j)) * 0.76)
          r(x + 10 - n, y + 10 + j, 2 * n + 1, 1, j < 0 ? ivory : color)
        }
        star(r, x + 15, y + 4, 1 + Math.round(Math.sin(t * 3)), gold)
      }
      if (q.pos === k) sprite(g, Math.max(0, c.pets.buddy), x + 10, y + 18, t)
    }
  }
}
