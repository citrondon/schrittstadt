import { ctx, use, box, oval, line, glow } from './scenery.js'
import { walker } from './scene.js'
import { hamster, companion } from './art.js'
import { keys, locked, options, randomLook, swatches } from './looks.js'

const groups = {
  Figur: ['Haar', 'Frisur', 'Haut', 'Jacke', 'Hose', 'Schuhe'],
  Extras: ['Hut', 'Brille', 'Rucksack', 'Begleiter', 'Laufstil', 'Geist'],
  Hamster: ['Fell', 'Halstuch', 'Mütze', 'Kostüm', 'Laufrad'],
}
const ink = '#201733'
function room(t) {
  box(0, 0, 208, 112, '#593754')
  for (let x = 0; x < 208; x += 13) {
    box(x, 0, 12, 83, x % 2 ? '#864b57' : '#905461')
    box(x + 1, 0, 1, 80, '#ad6964')
  }
  box(0, 75, 208, 37, '#372440')
  box(0, 76, 208, 3, '#b97460')
  for (let y = 81; y < 112; y += 7)
    for (let x = -(y % 3) * 16; x < 208; x += 48) {
      box(x, y, 47, 6, '#ac6154')
      box(x, y, 47, 1, '#da8a69')
      box(x + 6, y + 3, 12, 1, '#8e4d4a')
    }
  // A moonlit window with a pair of curtains and a string of lights.
  box(54, 5, 100, 67, ink)
  box(56, 7, 96, 63, '#e89b67')
  box(59, 10, 90, 56, '#473f86')
  for (let i = 0; i < 6; i++)
    box(59, 36 + i * 5, 90, 5, ['#645599', '#7c60a4', '#ac709e', '#f48d94', '#ffa277', '#ffc76e'][i])
  for (let i = 0; i < 22; i++)
    box(60 + ((i * 37) % 86), 11 + ((i * 23) % 32), 1, 1, Math.sin(t * 2 + i) > 0.2 ? '#fff5b1' : '#9a8bc8')
  oval(123, 26, 8, 8, '#fff5ba')
  oval(126, 24, 7, 7, '#473f86')
  for (let x = 60; x <= 140; x += 9) {
    const h = 6 + (x % 13)
    box(x, 66 - h, 8, h, '#393356')
    box(x + 3, 68 - h, 2, 2, '#fccb75')
  }
  box(102, 10, 3, 56, '#643751')
  box(59, 39, 90, 2, '#643751')
  for (const x of [51, 140]) {
    box(x, 5, 17, 65, '#643354')
    box(x, 5, 13, 64, '#ac4266')
    box(x + 4, 5, 3, 61, '#e06174')
    box(x, 44, 16, 3, '#ffc460')
  }
  for (let x = 0; x <= 208; x += 2) box(x, 4 + Math.sin(x * 0.06) * 4, 2, 1, ink)
  for (let x = 5; x < 208; x += 14) {
    const y = 7 + Math.sin(x * 0.06) * 4
    box(x, y - 2, 1, 3, ink)
    glow(x, y, 9, '#ffb23980')
    oval(x, y, 2, 2, '#fff598')
  }
  // Hanging coats and a chest of drawers.
  box(5, 16, 38, 64, ink)
  box(7, 18, 34, 59, '#45283c')
  box(8, 24, 32, 2, '#e8a05f')
  for (let i = 0; i < 3; i++) {
    const x = 10 + i * 10
    line(x + 4, 25, x + 4, 31, '#e6b56c')
    box(x - 1, 31, 12, 10, ink)
    box(x, 32, 10, 10 + i * 3, ['#5793a2', '#f7a33f', '#df4a67'][i])
    box(x + 4, 32, 1, 10, '#ffe5ab')
  }
  for (let i = 0; i < 2; i++) {
    box(8, 53 + 12 * i, 32, 10, '#ac5750')
    box(8, 53 + 12 * i, 32, 1, '#ffb068')
    box(21, 57 + i * 12, 6, 2, '#ffe067')
  }
  box(169, 50, 34, 31, ink)
  for (let j = 0; j < 3; j++) {
    box(171, 52 + j * 9, 30, 8, '#b86653')
    box(171, 52 + j * 9, 30, 1, '#eba35f')
    box(184, 55 + j * 9, 4, 2, '#ffde82')
  }
  for (let i = 0; i < 5; i++) {
    line(186, 40, 175 + 5 * i, 29 + (i % 2) * 4, '#335d52', 2)
    oval(175 + 5 * i, 29 + (i % 2) * 4, 4, 6, i % 2 ? '#64b673' : '#80d283')
  }
  box(179, 39, 14, 10, '#874355')
  box(177, 38, 18, 4, '#f9a368')
  oval(103, 92, 81, 15, ink)
  oval(103, 91, 79, 14, '#dc6361')
  oval(103, 91, 73, 12, '#ffcb7a')
  oval(103, 91, 69, 10, '#b84261')
}
export function drawTeam(g, c, t, pose = 0, ghost = false) {
  const prior = ctx
  use(g)
  try {
    room(t)
    const spin = pose === 1 ? 0 : t * 6
    if (c.style.Begleiter) companion(31, 94, c.style.Begleiter, spin)
    walker(70, 93, pose === 1 ? -1 : spin, 2.75, ghost, false, c.style, {
      asleep: pose === 1,
      jump: pose === 2 ? Math.abs(Math.sin(spin)) * 6 : 0,
    })
    ctx.save()
    ctx.translate(141, 94)
    ctx.scale(2, 2)
    hamster(0, 0, pose === 1 ? 1 : t, {
      city: c,
      stridePhase: spin,
      speed: pose === 0 ? 3 : 0,
      celebrate: pose === 2,
      captionBackground: ink,
    })
    ctx.restore()
  } finally {
    use(prior)
  }
}
export function animatePreview(canvas, draw) {
  const dialog = canvas.closest('dialog')
  let last = -100
  function frame(now) {
    if (!canvas.isConnected || !dialog.open) return
    if (now - last > 50) {
      draw(canvas.getContext('2d'), now / 1000)
      last = now
    }
    requestAnimationFrame(frame)
  }
  frame(performance.now())
}
export function studio(ui, back = ui.close, done = back) {
  const c = ui.city(),
    slots = structuredClone(c.outfits)
  let style = { ...c.style },
    group = 'Figur',
    key = 'Jacke',
    pose = 0
  ui.show(
    'Ankleideraum',
    `<div class="atelier">
 <div class="mirror"><canvas id="lookView" width="208" height="112" aria-label="Vorschau der Figur und des Hamsters"></canvas>
 <div id="poses" class="choices86"></div></div>
 <div class="wardrobe">
 <div class="picker"><div id="groups" class="choices86"></div><div id="parts" class="chips86"></div>
 <div id="items86" class="colors86"></div></div>
 <div class="favorites" role="group" aria-label="Lieblingsoutfits"><strong>Lieblingsoutfits</strong><div id="slots"></div></div>
 </div></div>
 <div id="need86" role="status"></div>
 <div class="bar86"><button id="dice86" class="action secondary">Zufall</button><button id="cancel86" class="action secondary">Abbrechen</button><button id="apply86" class="action primary">Übernehmen</button></div>`,
  )
  const el = (id) => document.getElementById(id)
  el('dialog').classList.add('studio')
  if (back !== ui.close && done !== back) ui.parent(back)
  ui.guard(() => JSON.stringify([style, slots]) !== JSON.stringify([c.style, c.outfits]))
  const select = (id, list, current, fn) => {
    const parent = el(id)
    parent.replaceChildren(
      ...list.map((label, i) => {
        const b = document.createElement('button')
        b.textContent = label
        b.setAttribute('aria-pressed', String(i === current))
        b.onclick = () => {
          const previous = key
          fn(i)
          render()
          if (previous !== key) el('items86').scrollTop = 0
          el(id).children[i]?.focus({ preventScroll: true })
        }
        return b
      }),
    )
  }
  const reason = (k, i) => (ui.demo() || c.style[k] === i ? '' : locked(c, k, i))
  const invalid = () => keys.find((k) => reason(k, style[k]))
  function render(note = '') {
    const names = Object.keys(groups)
    select('groups', names, names.indexOf(group), (i) => {
      group = names[i]
      key = groups[group][0]
    })
    select('parts', groups[group], groups[group].indexOf(key), (i) => (key = groups[group][i]))
    select('poses', ['Laufen', 'Schlafen', 'Jubeln'], pose, (i) => (pose = i))
    select('items86', options[key], style[key], (i) => {
      style[key] = i
      if (key === 'Laufstil') pose = 0
    })
    Array.from(el('items86').children).forEach((b, i) => {
      const color = swatches[key]?.[i]
      if (color) b.style.setProperty('--swatch', color)
      if (reason(key, i)) {
        b.classList.add('locked86')
        b.title = reason(key, i)
        b.setAttribute('aria-label', options[key][i] + ' · Gesperrt · ' + b.title)
      }
    })
    const block = invalid(),
      target = reason(key, style[key]) ? key : block
    el('need86').textContent = target
      ? 'Gesperrt · ' +
        target +
        ' · ' +
        options[target][style[target]] +
        ' · ' +
        reason(target, style[target])
      : note || key + ' · ' + options[key][style[key]]
    el('apply86').disabled = !!block
    el('slots').replaceChildren(
      ...slots.map((slot, i) => {
        const row = document.createElement('div')
        const load = document.createElement('button'),
          save = document.createElement('button')
        load.textContent = slot ? 'Look ' + (i + 1) : 'Frei'
        load.disabled = !slot
        if (slot) load.style.borderColor = swatches.Jacke[slot.Jacke]
        load.onclick = () => {
          style = { ...slot }
          render('Look ' + (i + 1) + ' anprobiert')
          el('slots').children[i].firstElementChild.focus({ preventScroll: true })
        }
        save.textContent = slot ? 'Ersetzen' : 'Merken'
        save.disabled = !!block
        save.setAttribute('aria-label', 'Look ' + (i + 1) + ' speichern')
        save.onclick = () => {
          slots[i] = { ...style }
          render('Look ' + (i + 1) + ' vorgemerkt · mit Übernehmen sichern')
          el('slots').children[i].lastElementChild.focus({ preventScroll: true })
        }
        row.append(load, save)
        return row
      }),
    )
  }
  el('dice86').onclick = () => {
    style = randomLook(c)
    render()
  }
  el('cancel86').onclick = () => {
    ui.guard(null)
    back()
  }
  el('apply86').onclick = () => {
    if (c !== ui.city() || invalid()) return
    c.style = style
    c.outfits = slots
    c.revision++
    ui.save()
    ui.guard(null)
    done()
  }
  render()
  animatePreview(el('lookView'), (g, t) => drawTeam(g, { ...c, style }, t, pose, key === 'Geist'))
}
