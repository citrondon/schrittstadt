import { animatePreview } from './studio.js'
import { choices, paints, crest, flag, signboard, designLock } from './heraldry.js'
import { ctx, use, box, oval, pine } from './scenery.js'
import { cottage, flowerBed } from './village.js'
export function postcard(g, c, t, d = c.design, confetti = false) {
  const old = ctx
  use(g)
  try {
    const sky = g.createLinearGradient(0, 0, 0, 78)
    sky.addColorStop(0, '#5066b9')
    sky.addColorStop(1, '#ffd895')
    box(0, 0, 208, 112, sky)
    oval(165, 32, 18, 18, '#ffea9d')
    for (let i = 0; i < 4; i++) {
      const x = ((t * 2 + i * 57) % 255) - 37
      box(x, 14 + i * 6, 36, 2, '#ffedcdab')
      box(x + 7, 11 + i * 6, 17, 3, '#ffedcdab')
    }
    for (let j = 0; j < 2; j++)
      for (let x = 0; x < 208; x++) {
        const y = 53 + j * 15 + 10 * Math.sin(x * 0.057 + j * 3) + 5 * Math.cos(x * 0.087)
        box(x, y, 1, 92 - y, j ? '#467e77' : '#7b84a3')
      }
    box(0, 83, 208, 29, '#80b86a')
    box(0, 98, 208, 11, '#ebaa65')
    box(0, 99, 208, 2, '#ffd889')
    for (const x of [0, 12, 104, 198, 207]) pine(x, 88, 35 + (x % 20), x + 53)
    for (let x = 0; x < 208; x += 7) box(x, 91 + (x % 5), 2, 2, x % 2 ? '#ffeb86' : '#ffe6e9')
    cottage(52, 92, 0.85, 0, d)
    flag(g, d, 110, 66, t)
    signboard(g, d, c.townLabel, c.people, 154, 96)
    if (confetti)
      for (let i = 0; i < 48; i++)
        box(
          (i * 37 + 4 * Math.sin(t + i)) % 208,
          (i * 31 + t * (21 + (i % 17))) % 108,
          2,
          3,
          ['#ffeb8a', '#f16a93', '#7ff7db'][i % 3],
        )
  } finally {
    use(old)
  }
}
const groups = {
  Wappen: ['Symbol', 'Form', 'Stadtfarbe'],
  Haus: ['Dach', 'Fassade', 'Tür'],
  Garten: ['Garten', 'Fahne'],
}
function optionArt(key, design) {
  const icon = document.createElement('canvas')
  icon.setAttribute('aria-hidden', 'true')
  icon.width = icon.height = key === 'Fahne' ? 42 : key === 'Garten' ? 23 : 19
  const g = icon.getContext('2d')
  if (key === 'Fahne') flag(g, design, 9, 40, 0)
  else if (key === 'Garten') {
    const prior = ctx
    use(g)
    try {
      flowerBed(11, 18, design.Garten)
    } finally {
      use(prior)
    }
  } else crest(g, design, 9, 9)
  return icon
}

export function townStudio(ui, back = ui.close, done = back) {
  const c = ui.city(),
    d = { ...c.design }
  let group = 'Wappen',
    key = 'Symbol'
  ui.show(
    'Stadt gestalten',
    `<div class="atelier townDesign"><div class="mirror"><canvas id="postcard" width="208" height="112" aria-label="Vorschau von Haus, Garten, Fahne und Ortsschild"></canvas>
 <div class="crest86"><canvas width="42" height="42" id="shield86"></canvas><div><strong id="place86"></strong><small id="motto86"></small></div></div></div>
 <div class="picker"><div id="townGroups" class="choices86"></div><div id="townParts" class="chips86"></div><div id="townItems" class="colors86"></div></div></div>
 <div id="need86" role="status"></div>
 <div class="bar86"><button id="reset86" class="action secondary">Zurücksetzen</button><button id="cancel86" class="action secondary">Abbrechen</button><button class="action primary" id="townApply">Übernehmen</button></div>`,
  )
  const el = (id) => document.getElementById(id)
  el('dialog').classList.add('studio')
  if (back !== ui.close && done !== back) ui.parent(back)
  const changed = () => Object.keys(d).some((k) => d[k] !== c.design[k])
  ui.guard(changed)
  el('place86').textContent = c.townLabel
  const lock = (k, i) => (ui.demo() || c.design[k] === i ? '' : designLock(c, k, i))
  function draw() {
    const tabs = Object.keys(groups)
    function row(id, names, current, change) {
      const parent = el(id)
      parent.replaceChildren(
        ...names.map((name, i) => {
          const b = document.createElement('button')
          b.textContent = name
          b.setAttribute('aria-pressed', String(name === current))
          if (id === 'townItems') {
            if (paints[key] && key !== 'Garten') b.style.setProperty('--swatch', paints[key][i])
            else b.prepend(optionArt(key, { ...d, [key]: i }))
            const reason = lock(key, i)
            if (reason) {
              b.className = 'locked86'
              b.title = reason
              b.setAttribute('aria-label', name + ' · Gesperrt · ' + reason)
            }
          }
          b.onclick = () => {
            const previous = key
            change(name, i)
            draw()
            if (key !== previous) el('townItems').scrollTop = 0
            el(id).children[i]?.focus({ preventScroll: true })
          }
          return b
        }),
      )
    }
    row('townGroups', tabs, group, (v) => {
      group = v
      key = groups[group][0]
    })
    row('townParts', groups[group], key, (v) => (key = v))
    el('townItems').classList.toggle('gardenOptions', group === 'Garten')
    row('townItems', choices[key], choices[key][d[key]], (_, i) => (d[key] = i))
    const block = lock(key, d[key]) ? key : Object.keys(d).find((k) => lock(k, d[k]))
    el('townApply').disabled = !!block
    el('reset86').disabled = !changed()
    el('need86').textContent = block
      ? 'Gesperrt · ' + block + ' · ' + choices[block][d[block]] + ' · ' + lock(block, d[block])
      : key + ' · ' + choices[key][d[key]]
    const g = el('shield86').getContext('2d')
    g.clearRect(0, 0, 42, 42)
    crest(g, d, 21, 21, 2)
    el('motto86').textContent = choices.Symbol[d.Symbol] + ' · ' + choices.Stadtfarbe[d.Stadtfarbe]
  }
  draw()
  el('cancel86').onclick = () => {
    ui.guard(null)
    back()
  }
  el('reset86').onclick = () => {
    Object.assign(d, c.design)
    draw()
    el('townItems').querySelector('[aria-pressed=true]').focus()
  }
  el('townApply').onclick = () => {
    if (c !== ui.city() || Object.keys(d).some((k) => lock(k, d[k]))) return
    c.design = d
    c.revision++
    ui.save()
    ui.guard(null)
    done()
  }
  animatePreview(el('postcard'), (g, t) => postcard(g, c, t, d))
}
