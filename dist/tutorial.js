import { emptyPlot, items, price, pay } from './city.js'
import { profilePanel, esc } from './profiles.js'
import { studio, animatePreview, drawTeam } from './studio.js'
import { townStudio, postcard } from './townStudio.js'
import { hamster } from './art.js'
import { use, ctx } from './scenery.js'

export const hasPark = (c) => Object.values(c.plots).some((p) => p.name === 'Park')
export function plant(c) {
  const k = emptyPlot(c)
  if (k === undefined || !pay(c, price(items.Park))) return false
  c.plots[k] = { name: 'Park', level: 1 }
  c.revision++
  return true
}
export function foundTown(c) {
  if (!c.founding?.active || c.founding.step !== 5 || c.meters < 50 || !hasPark(c)) return false
  c.founding.active = false
  c.revision++
  if (c.awards.includes('Stadtgründer')) return false
  c.awards.push('Stadtgründer')
  c.title = 'Stadtgründer'
  c.style.Halstuch = 4
  return true
}
const titles = [
  'Hallo, Bürgermeister!',
  'Dein erster Look',
  'Unsere Heimat',
  'Die ersten 50 Meter',
  'Der erste Park',
  'Das erste Ortsschild',
]
export function tutorial(ui, registry) {
  const p = registry.current,
    el = (id) => document.getElementById(id),
    guide = el('guide8')
  let last = '',
    marked
  function sync() {
    const c = ui.city(),
      q = c.founding
    const active = !ui.demo() && q?.active
    const m = Math.min(50, Math.floor(c.meters))
    const mode = ui.training()
    const key = [active, q?.step, m, mode, el('dialog').open].join('/')
    if (key === last) return
    last = key
    guide.hidden = !active
    marked?.classList.remove('glint86')
    marked = null
    if (!active) return
    const walking = q.step === 3
    guide.textContent = walking && m < 50 ? 'Quest · ' + m + '/50 m' : 'Quest · ' + (q.step + 1) + '/6'
    guide.title = titles[q.step]
    const progress = el('meters86')
    if (progress) progress.textContent = m + ' / 50 m'
    if (!el('dialog').open) {
      const target =
        walking && m < 50
          ? mode === 'idle'
            ? 'start'
            : mode === 'manual'
              ? 'guide8'
              : 'vitals'
          : walking && mode !== 'idle'
            ? 'other'
            : 'guide8'
      marked = el(target)
      marked?.classList.add('glint86')
    }
  }
  function open(n) {
    if (ui.demo()) return
    const c = ui.city()
    const step = n ?? (c.founding?.active ? c.founding.step : 0)
    c.founding = { step, active: true }
    c.revision++
    ui.save()
    const next = () => open(step + 1)
    const again = () => open(step)
    const name = esc(c.name)
    const goal = c.meters >= 50
    const park = hasPark(c)
    const explanations = [
      'Ich bin ' +
        name +
        ', dein Hamster. Unser Dorf braucht ein Ortsschild! Zuerst geben wir uns und dem Dorf einen Namen.',
      'Für unser Eröffnungsfoto brauchen wir einen Look. Probier Jacken und Frisuren aus. Unter „Hamster“ darfst du auch mein Fell aussuchen!',
      'Welches Wappen soll auf unserer Fahne wehen? Gestalte unser Haus und sieh dir den Entwurf für das Ortsschild an.',
      goal
        ? 'Geschafft! Deine ersten 50 Meter zählen schon.'
        : 'Stell unten mit + und − das Tempo deines Laufbands ein und wähle „Starten“. Oder nutze die Pixel Watch. Deine Meter zählen auch über mehrere Runden.',
      park
        ? 'Ein Park ist schon da. Hier können wir unser Ortsschild einweihen!'
        : 'Ein grüner Platz für unser Fest! Wir können einen Park für 2 Gold und 1 Holz pflanzen. Du kannst den Platz auch selbst im Stadtplan wählen.',
      'Unser Schild ist fertig! Lass uns ' + esc(p.town) + ' feierlich eröffnen.',
    ]
    const actions = []
    if (step === 0)
      actions.push(['Namen wählen', () => profilePanel(ui, registry).edit(false, next, again), 'primary'])
    if (step === 1) actions.push(['Zum Ankleideraum', () => studio(ui, again, next), 'primary'])
    if (step === 2) actions.push(['Haus & Wappen gestalten', () => townStudio(ui, again, next), 'primary'])
    if (step === 3) {
      if (goal) actions.push(['Weiter zum Park', next, 'primary'])
      else if (ui.busy()) actions.push(['Zur Strecke', ui.close, 'primary'])
      else
        actions.push(
          [
            'Manuell laufen',
            () => {
              ui.close()
              ui.notice('Tempo einstellen und Starten drücken. Die Leertaste pausiert.')
            },
            'primary',
          ],
          ['Pixel Watch', ui.watch],
        )
    }
    if (step === 4) {
      if (park) actions.push(['Zur Einweihung', next, 'primary'])
      else
        actions.push(
          [
            'Park pflanzen',
            () => {
              if (!hasPark(c) && !plant(c)) {
                el('tip8').textContent =
                  'Kein freier Platz oder zu wenig Material. Geh weiter oder räume ein Grundstück frei.'
                return
              }
              next()
            },
            'primary',
          ],
          ['Zum Stadtplan', () => ui.book('Stadt')],
        )
    }
    if (step === 5)
      actions.push([
        'Ortsschild enthüllen',
        () => {
          if (c.meters < 50) return open(3)
          if (!hasPark(c)) return open(4)
          const first = foundTown(c)
          ui.save()
          ui.celebrate('Willkommen in ' + p.town + '!', true)
          ui.show(
            'Willkommen in ' + p.town + '!',
            `<canvas class="questArt" id="reveal86" width="208" height="112" aria-label="Dein neues Ortsschild"></canvas><p class="bubble86">${first ? 'Du trägst jetzt den Titel „Stadtgründer“ und ich meinen goldenen Gründerschal!' : 'Unser Ortsschild steht wieder an seinem Platz!'} Am Bahnhof kannst du unsere Stadt mit Freunden teilen.</p>`,
            [
              ['Zum Dorf', ui.close, 'primary'],
              ['Freundschaftsbahnhof · F8', ui.station],
            ],
          )
          el('dialog').classList.add('quest')
          animatePreview(el('reveal86'), (g, t) => {
            postcard(g, c, t, c.design, true)
            const old = ctx
            use(g)
            hamster(81, 108, t, { city: c, stridePhase: t * 5, speed: 0, celebrate: true })
            use(old)
          })
          sync()
        },
        'primary',
      ])
    if (step > 0) actions.push(['Zurück', () => open(step - 1)])
    actions.push([
      'Überspringen',
      () => {
        c.founding.active = false
        c.revision++
        ui.save()
        ui.close()
        sync()
      },
    ])
    ui.show(
      titles[step],
      `<div class="journey86"><span>Das erste Ortsschild</span><strong>${step + 1} / 6</strong></div><div class="steps86">${titles.map((_, i) => '<i class="' + (i <= step ? 'done' : '') + '"></i>').join('')}</div>
 ${step < 3 || step === 5 ? '<canvas id="questView" class="questArt" width="208" height="112" aria-label="Deine Stadt und dein Team"></canvas>' : ''}
 <div class="speech86"><canvas id="host86" width="62" height="53"></canvas><div class="bubble86"><b>${name}</b><div id="tip8">${explanations[step]}</div></div></div>
 ${step === 3 ? '<strong id="meters86">' + Math.min(50, Math.floor(c.meters)) + ' / 50 m</strong>' : ''}`,
      actions,
    )
    el('dialog').classList.add('quest')
    if (step > 0) ui.parent(() => open(step - 1))
    const view = el('questView')
    if (view) animatePreview(view, (g, t) => (step <= 1 ? drawTeam(g, c, t) : postcard(g, c, t)))
    animatePreview(el('host86'), (g, t) => {
      const prev = ctx
      use(g)
      g.clearRect(0, 0, 62, 53)
      hamster(29, 48, t, { city: c, stridePhase: t * 5, speed: 3 })
      use(prev)
    })
    sync()
  }
  return {
    open,
    sync,
    init(fresh) {
      const c = ui.city()
      if (!c.founding && fresh) {
        open(0)
        return
      }
      // The earlier tour did not record quest actions. Offer the new story without interrupting an existing game.
      if (!c.founding && p.tutorial >= 0 && p.tutorial < 6) {
        c.founding = { active: true, step: 0 }
        ui.save()
      }
      sync()
    },
  }
}
