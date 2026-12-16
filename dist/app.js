import { phoneGuide } from './phoneSetup.js'
import { navigation } from './navigation.js'
import { online } from './online.js'
import { townStudio } from './townStudio.js'
import { studio } from './studio.js'
import { updatePanel, confirmUpdate } from './updates.js'
import { visit, routeDetails } from './visits.js'
import { station } from './station.js'
import { partnerRace } from './exchange.js'
import { tutorial } from './tutorial.js'
import { local, watchWizard } from './wizard.js'
import { profiles, profilePanel } from './profiles.js'
import { dragonRank, localAction } from './frontier.js'
import { catchUp, lineup, lanes, phase, phases } from './universe.js'
import { growDay } from './life.js'
import { applyImport, replay, overlap, healthRound, importHealth } from './sync.js'
import { upgradeWorld, expedition, journal, hatchLeft, checkWorld } from './journey.js'
import { makeViews } from './views.js'
import { paintIcon } from './icons.js'
import { createScene } from './scene.js'
import {
  goals,
  levelFor,
  newRun,
  sample,
  changeSpeed,
  race,
  chooseGhost,
  totals,
  demoGhost,
  openSave,
  resultName,
} from './game.js'
import { toggleSound, chime, ambient } from './sound.js'
import { receiver as receive, record, summary, graph } from './watch.js'
import { fresh, migrate, credit, atmosphere, award, finalize, events, gridStats, worlds } from './city.js'
import { createBook } from './book.js'

const get = (id) => document.getElementById(id)
const draw = createScene(get('scene'), get('you'))
const dialog = get('dialog')
const start = get('start'),
  other = get('other')
const number = (value) => value.toLocaleString('de-DE', { maximumFractionDigits: 2 })
const meters = (value) => number(Math.floor(value + 1e-7)) + ' m'
const distance = (value) =>
  value >= 1000 ? (Math.floor(value) / 1000).toLocaleString('de-DE') + ' km' : meters(value)
function time(ms) {
  const seconds = Math.floor(ms / 1000)
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600))
  return parts.map((n) => String(n).padStart(2, '0')).join(':')
}
function text(id, value) {
  const element = get(id)
  if (element.textContent !== value) element.textContent = value
}
function action(button, icon, label) {
  paintIcon(button.querySelector('i'), icon)
  button.querySelector('span').textContent = label
}
let db,
  rounds = [],
  stats = totals([]),
  run,
  ghost,
  ghostTitle
let speed = 3,
  demo = false,
  trialFlight = false,
  speedBeforeDemo = 3,
  previewMeters = 0,
  ready = false,
  finishing = false
let lastUpdate = 0,
  previousLevel = 0,
  previousGap = 0,
  wasBehind = false,
  finishedRace = false
let celebration = 0,
  noticeTimer,
  lastFrame = 0,
  lastSave = 0
let storageError = false
let lastGoalMeter = -1
let listening = false,
  stale = false,
  watchTimer,
  connecting = false
const registry = profiles(localStorage)
const profile = registry.current
const receiver = (cmd, m = '', v = false, h = {}) => receive(cmd, m, v, { 'X-Profile': profile.id, ...h })
let stride = Number(localStorage.getItem(registry.strideKey)) || 70
let weight = null
let city = fresh(),
  realCity,
  scene = {},
  event = null,
  eventEnd = 0,
  idleSince = 0
let drainSince = 0,
  climate = atmosphere(city),
  climateAt = 0
let field = []
let watchMilestone = ''
let virtual = null,
  clockAt = 0,
  gesture = 0
const views = makeViews(
  draw,
  notify,
  (i) => openBook('Bewohner', i),
  () => openBook('Atlas'),
  (place, who) => {
    if (!ready || finishing) return
    if (place === 4) {
      const ok = localAction(city, 'visit', who)
      if (ok) save()
      notify(ok ? 'Gemeinsamer Tee · +2 Nahrung' : 'Der nächste Besuch ist nach 250 m möglich.')
      return ok
    }
    if (place === 0 || place === 1) {
      openBook('Stadtviertel', undefined, place)
      return
    }
    const ok = localAction(city, place === 2 ? 'meal' : 'ride')
    if (ok) {
      city.revision++
      save()
    }
    notify(
      ok
        ? place === 2
          ? 'Menü serviert · +6 Gold'
          : 'Riesenrad · +2 Gold'
        : place === 2 && city.stock.Nahrung < 2
          ? 'Du brauchst 2 Nahrung.'
          : 'Nach weiteren 250 m wieder verfügbar.',
    )
    return ok
  },
)
function camera(n) {
  if (!ready || finishing) return
  views.enter(-1)
  dialog.close()
  // Keep the previous camera and the player's actual distance during a trial.
  trialFlight = n === 10 && dragonRank(city) < 3
  if (trialFlight) return
  city.preferences.camera = n
  save()
}
get('camName').onclick = () => {
  if (trialFlight) trialFlight = false
  else if (city.preferences.camera === 6) camera(1)
  else openBook('Kamera')
}
get('trip').onclick = () => openBook(get('trip').dataset.dest)
function download(data) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  link.download = 'Schrittstadt-' + new Date().toISOString().slice(0, 10) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
function preview(km) {
  if (!demo || !Number.isFinite(km) || km < 0 || km > 10000) return
  const meters = km * 1000
  previewMeters = meters - sample(run).meters
  city.meters = meters
  if (city.preferences.camera === 10 && dragonRank(city) < 3) city.preferences.camera = 1
  if (city.life.port > Math.floor(meters / 1000)) city.life.port = 0
  city.lastGoal = levelFor(meters)
  previousLevel = city.lastGoal
  city.revision++
  updateHud()
}
function simulate(mode, bpm, steps) {
  if (!demo) return
  if (mode === 'live')
    virtual = { bpm: Math.max(40, Math.min(220, bpm)), steps: Math.max(0, Math.min(200, steps)), lost: false }
  if (mode === 'lost' && virtual) virtual.lost = true
  if (mode === 'resume' && virtual) virtual.lost = false
  if (mode === 'offline') {
    previewMeters += 500
    updateHud()
    return
  }
  if (mode === 'stop') virtual = null
  changeSpeed(run, virtual ? (virtual.lost ? 0 : virtual.steps * 0.042) : speedBeforeDemo)
  speed = virtual ? virtual.steps * 0.042 : speedBeforeDemo
  setButtons()
  dialog.close()
}

const openBook = createBook({
  camera,
  navigate: (id, draw) => nav.enter(id, draw),
  guard: (fn) => nav.guard(fn),
  stats: () => nav.go('stats'),
  preview,
  simulate,
  enter: (n) => {
    camera(1)
    views.enter(n)
  },
  visit: (i, who = 0) => {
    camera(3)
    views.visit(i, who)
  },
  async previous() {
    const [latest, frontier, universe, life, post, old] = await db.backup()
    if (latest || frontier || universe || life || post || old)
      download(latest ?? frontier ?? universe ?? life ?? post ?? old)
    else alert('Es gibt noch keine ältere Sicherung.')
  },
  city: () => city,
  rounds: () => rounds,
  raceField: () => (run ? field : lineup(rounds, Date.now(), city.target)),
  run: () => run,
  ready: () => ready && !finishing,
  demo: () => demo,
  running: () => !!run || listening || connecting,
  persist: () => {
    climateAt = 0
    award(city, rounds)
    save()
  },
  show,
  notice: notify,
  event: triggerEvent,
  scene: () => scene,
  time,
  townStudio: () => nav.go('design'),
  studio: () => nav.go('studio'),
  watch: () => nav.go('watch'),
  demoStart: secondary,
  exportData() {
    advance()
    updateHud()
    download({ format: 'Schrittstadt-4', city, rounds, active: run ?? null, stride })
  },
  async restore(data) {
    if (run || listening || connecting) return
    ready = false
    setButtons()
    try {
      upgradeWorld(data.city, data.rounds)
      checkWorld(data.city)
      await db.restore(data.rounds, data.active, data.city, stride)
      if (Number.isFinite(data.stride) && data.stride >= 20 && data.stride <= 160)
        localStorage.setItem(registry.strideKey, String(data.stride))
      location.reload()
    } catch (error) {
      ready = true
      setButtons()
      throw error
    }
  },
})
for (const node of document.querySelectorAll('[data-page]')) node.onclick = () => openBook(node.dataset.page)
function triggerEvent(index) {
  event = index
  eventEnd = performance.now() + 8200
  notify(events[index].join(' · '), 5100)
}
const watchMode = () => listening || !!run?.watch
const running = () => !stale && !!run?.changes.at(-1).speed
const speedNow = () => (running() ? speed : 0)
const totalDistance = () => (demo ? previewMeters : stats.meters) + (run ? sample(run).meters : 0)

function notify(message, duration = 3200) {
  clearTimeout(noticeTimer)
  text('message', message)
  get('message').hidden = false
  if (duration)
    noticeTimer = setTimeout(() => {
      get('message').hidden = true
    }, duration)
}
function celebrate(message, fireworks = false) {
  celebration = performance.now() + (fireworks ? 6000 : 1600)
  chime(true)
  notify(message)
}
function setButtons() {
  const automatic = watchMode()
  get('quick10').inert = !ready || finishing
  get('quickButton').disabled = !ready || finishing
  get('guide8').disabled = demo || !ready || finishing
  get('watch').disabled = !ready || finishing || connecting
  get('watch').setAttribute('aria-pressed', String(automatic))
  start.hidden = get('minus').hidden = get('plus').hidden = automatic
  get('vitals').hidden = !automatic
  start.disabled = other.disabled = !ready || finishing
  get('minus').disabled = speed <= 1 || finishing || automatic
  get('plus').disabled = speed >= 6 || finishing || automatic
  if (automatic) {
    const reading = run?.changes.at(-1)
    const bpm = stale ? 0 : reading?.bpm
    text('pulse', bpm ? String(bpm) : '–')
    text('steps', (reading?.steps || 0).toLocaleString('de-DE') + ' Schritte')
    get('vitals').classList.toggle('live', !!bpm)
    if (bpm) get('vitals').style.setProperty('--beat', 60 / bpm + 's')
    text('speed', speedNow().toFixed(1).replace('.', ','))
    get('mode').hidden = false
    text(
      'mode',
      !run ? 'Am Gerät starten' : stale ? 'Gerät offline' : running() ? 'Sensor · live' : 'Sensor · Pause',
    )
    action(other, 'stop', run ? 'Beenden' : 'Abbrechen')
    return
  }
  text('speed', speed.toFixed(1).replace('.', ','))
  action(start, running() ? 'pause' : 'play', running() ? 'Pause' : run ? 'Weiter' : 'Starten')
  if (run) action(other, 'stop', demo ? 'Demo aus' : 'Beenden')
  else action(other, 'ghost', 'Demo')
  get('mode').hidden = !run || (!demo && running())
  text('mode', [demo ? 'Demo ×20' : '', run && !running() ? 'Pause' : ''].filter(Boolean).join(' · '))
}
function updateGoal(total, level) {
  const wholeMeters = Math.floor(total)
  if (lastGoalMeter === wholeMeters) return
  lastGoalMeter = wholeMeters
  const target = goals[level + 1]
  const label = target?.[1] ?? 'Dorf komplett'
  text('target', label === 'Marathon-Denkmal' ? 'Denkmal' : label)
  get('goal').querySelector('.sub').textContent = target ? 'Nächstes Ziel' : 'Alle Ziele erreicht'
  const icon = get('goal').querySelector('i')
  const name = level === 0 ? 'kiosk' : target ? 'flag' : 'house'
  if (icon.dataset.icon !== name) paintIcon(icon, name)
  text(
    'goalMeters',
    !target
      ? distance(total)
      : target[0] < 1000
        ? number(Math.floor(total)) + ' / ' + meters(target[0])
        : (Math.floor(total) / 1000).toLocaleString('de-DE') +
          ' / ' +
          (target[0] / 1000).toLocaleString('de-DE') +
          ' km',
  )
  const ratio = target ? (total - goals[level][0]) / (target[0] - goals[level][0]) : 1
  get('progress').style.width = Math.min(100, ratio * 100) + '%'
}
function updateHud() {
  const current = run ? sample(run).meters : 0
  text('meters', current >= 1000 ? number(Math.floor(current / 10) / 100) : number(Math.floor(current)))
  text('unit', current >= 1000 ? 'km' : 'm')
  text('time', time(run?.elapsed ?? 0))
  const total = totalDistance()
  const now = performance.now()
  if (now >= climateAt) {
    climate = atmosphere(city)
    if (ready && !finishing && growDay(city)) save()
    climateAt = now + 10000
  }
  if (ready && !finishing) {
    const oldMeters = city.meters
    const oldPhase = phase(city)
    const seq = city.adventures.events
    const elapsed = run?.elapsed ?? 0
    const discovery = credit(city, total, Math.max(0, elapsed - clockAt))
    if (trialFlight && dragonRank(city) >= 3) {
      trialFlight = false
      city.preferences.camera = 10
      notify('Reitdrache freigeschaltet! Ab jetzt zählen deine Flugmeter.')
    }
    if (!demo && city.founding?.active && city.founding.step === 3 && oldMeters < 50 && city.meters >= 50) {
      notify('50 m geschafft! Öffne die Quest, wenn du bereit bist.', 6000)
    }
    clockAt = elapsed
    if (city.adventures.events !== seq) {
      const label = city.adventures.log[0][2]
      notify(label)
      if (run?.watch)
        watchMilestone =
          (label.startsWith('Sternenpost')
            ? 'Post'
            : label.startsWith('Höhlenschatz')
              ? 'Höhle'
              : label.includes('geschlüpft')
                ? 'Ei'
                : label.includes('Truhe') || label.includes('truhe')
                  ? 'Schatz'
                  : 'Fund') +
          ' ' +
          seq
    }
    const unlocked = worlds.findLast(([km]) => km * 1000 > oldMeters && km * 1000 <= total)
    if (unlocked && !demo) {
      celebrate('Neue Region · ' + unlocked[1])
      if (run?.watch) watchMilestone = unlocked[1]
    }
    if (phase(city) > oldPhase && !demo && !unlocked && seq === city.adventures.events)
      notify('Planet · ' + phases[phase(city)][1] + ' erreicht! Mit U ansehen.')
    else if (discovery != null && !unlocked && seq === city.adventures.events) triggerEvent(discovery)
  }
  if (eventEnd < now) event = null
  if (running() || !run || (run.watch && !current)) {
    idleSince = drainSince = 0
  } else {
    if (!idleSince) idleSince = drainSince = now
    const interval = demo ? 1000 : 12000
    if (now - drainSince >= interval) {
      const count = Math.floor((now - drainSince) / interval)
      city.stock.Energie = Math.max(
        0,
        city.stock.Energie - count * Math.max(1, Math.ceil(gridStats(city).load / 6)),
      )
      drainSince += count * interval
    }
  }
  text('charge', String(city.stock.Energie))
  text('coins', city.stock.Gold.toLocaleString('de-DE'))
  text('you', city.title || 'DU')
  const level = levelFor(total)
  updateGoal(total, level)
  if (level > previousLevel) {
    celebrate(goals[level][1] + ' freigeschaltet!', level === 8)
    if (run?.watch) watchMilestone = goals[level][1]
  }
  previousLevel = level
  const match = race(run, ghost)
  get('rival').hidden = !match || city.preferences?.camera === 9
  if (match) {
    const gap = Math.abs(match.gap)
    const gapLabel =
      gap < 0.05
        ? 'Gleichauf'
        : number(Math.round(gap * 10) / 10) + ' m ' + (match.gap > 0 ? 'vorn' : 'zurück')
    text(
      'rivalTitle',
      match.result
        ? 'Rennende · ' + gapLabel
        : ghostTitle + ' · noch ' + time(Math.ceil(match.remaining / 1000) * 1000),
    )
    text('lead', match.result ? resultName[match.result] : gapLabel)
    if (match.gap < -0.2) wasBehind = true
    if (!finishedRace && match.result) {
      finishedRace = true
      run.result = match.result
      if (city.preferences.camera !== 9) {
        if (match.result === 'win') celebrate('Gewonnen! Du kannst weitergehen.')
        else notify(resultName[match.result] + ' · Weiter geht’s!')
      }
    } else if (!finishedRace && wasBehind && previousGap <= 0 && match.gap > 0) {
      wasBehind = false
      if (city.preferences.camera !== 9) celebrate('Überholt! Das Dorf jubelt!')
    }
    previousGap = match.gap
  }
  const live = friends.live()
  if (live) {
    get('rival').hidden = false
    text('rivalTitle', live.name + ' · ' + (live.stale ? 'Verbindung prüfen' : live.label))
    text('lead', number(live.own / 100) + ' m · ' + number(live.rival / 100) + ' m')
  }
  const currentPoint = run?.changes.at(-1)
  const cadence = run?.watch && !stale ? currentPoint.cadence : 0
  scene = {
    city,
    trialFlight,
    climate,
    event,
    coffee: idleSince > 0 && now - idleSince < 15000,
    power: city.stock.Energie > 0 ? 0.56 : 0.06,
    bpm: virtual ? !virtual.lost && virtual.bpm : !stale && currentPoint?.bpm,
    cadence: virtual ? !virtual.lost && virtual.steps : cadence,
    speed: speedNow(),
    level,
    demo,
    paused: !!run && !running(),
    delta: live?.state === 'live' ? live.gap : match && !match.result ? match.gap : null,
    onlineStyle: live?.state === 'live' ? live.style : null,
    ghostSpeed: live?.state === 'live' ? speedNow() : match?.speed,
    lanes: city.preferences?.camera === 9 ? lanes(run ? field : standby(), run) : null,
    meters: run ? sample(run).meters : 0,
    celebrate: performance.now() < celebration,
  }
  if (ready) tour.sync()
  return scene
}
let idleField, idleRounds, idleTarget, idleDay, idleHistory
function standby() {
  const day = new Date().toDateString()
  if (
    !idleField ||
    idleHistory !== rounds ||
    idleRounds !== rounds.length ||
    idleTarget !== city.target ||
    day !== idleDay
  ) {
    idleHistory = rounds
    idleRounds = rounds.length
    idleTarget = city.target
    idleDay = day
    idleField = lineup(rounds, Date.now(), city.target)
  }
  return idleField
}
function advance() {
  const now = performance.now()
  if (run && !finishing && !run.watch) run.elapsed += (now - lastUpdate) * (demo ? 20 : 1)
  lastUpdate = now
}
function save() {
  if (!db || demo || !ready || finishing) return
  if (run && totalDistance() > city.meters) updateHud()
  lastSave = performance.now()
  db.save(run, city)
    .then(() => {
      if (storageError) {
        storageError = false
        notify('Spielstand wieder gesichert')
      }
    })
    .catch(() => {
      storageError = true
      notify('Speichern fehlgeschlagen. Bitte Speicherplatz prüfen.', 0)
    })
}
function animate(now) {
  requestAnimationFrame(animate)
  const frameRate = run || celebration > now ? 32 : 16
  if (now - lastFrame < 1000 / frameRate) return
  lastFrame = now
  advance()
  const scene = updateHud()
  if (virtual)
    text(
      'mode',
      virtual.lost
        ? 'Virtuelle Uhr · offline'
        : 'Demo · ' + virtual.bpm + ' bpm · ' + virtual.steps + ' Schritte/min',
    )
  views.render(now / 1000, scene)
  const encounter = city.adventures && expedition(city)
  ambient(scene.speed, scene.climate, city.region, scene.cadence, encounter?.stage === 2 ? encounter.i : -1)
}
function begin(isDemo, started = Date.now()) {
  demo = isDemo
  previewMeters = 0
  if (demo) {
    trialFlight = false
    speedBeforeDemo = speed
    realCity = city
    city = upgradeWorld(fresh())
    city.time = realCity.time
    city.weather = realCity.weather
    city.season = realCity.season
    city.stock = { Energie: 100, Gold: 5000, Stein: 300, Holz: 300, Nahrung: 100, Forschung: 1000 }
    city.land = 2
    climateAt = 0
  }
  clockAt = gesture = 0
  run = newRun(speed, started)
  if (!demo) friends.refresh()
  run.postStart = city.post.visits.reduce((sum, n) => sum + n, 0)
  run.eventStart = city.adventures.events
  run.rival = city.rival
  if (run.rival === 7 && city.partner?.ghost) run.partner = city.partner.id
  run.target = city.target
  field = lineup(rounds, run.date, run.target, demo)
  watchMilestone = ''
  if (listening && weight) run.kcalPerKm = weight * 0.5
  const reference =
    run.rival === 7 ? partnerRace(city.partner) : chooseGhost(rounds, run.date, run.rival, run.target)
  ghost = demo ? demoGhost() : reference.ghost
  ghostTitle = demo ? 'Beispielgeist' : reference.title
  previousLevel = levelFor(totalDistance())
  wasBehind = false
  previousGap = 0
  finishedRace = false
  lastUpdate = performance.now()
  if (!ghost && !listening && city.rival !== 6) notify('Deine Runde wird zum Geist.')
  if (demo) notify('Demo-Labor · alle Welten ausprobieren', 2800)
}
function toggle() {
  if (!ready || finishing || watchMode() || connecting) return
  advance()
  if (!run) begin(false)
  else changeSpeed(run, running() ? 0 : speed)
  setButtons()
  updateHud()
  save()
}
function adjust(step) {
  if (finishing || watchMode()) return
  advance()
  speed = Math.max(1, Math.min(6, speed + step * 0.5))
  if (running()) changeSpeed(run, speed)
  setButtons()
  save()
}

function show(title, body, buttons = []) {
  nav.decorate()
  dialog.classList.remove('online', 'book', 'friends', 'visiting', 'studio', 'quest')
  dialog.scrollTop = 0
  text('heading', title)
  const content = get('content')
  content.innerHTML = body
  buttons.forEach(([label, callback, style = 'secondary']) => {
    const button = document.createElement('button')
    button.className = 'action ' + style
    button.textContent = label
    button.onclick = callback
    content.append(button)
  })
  if (!dialog.open) dialog.showModal()
  get('heading').focus({ preventScroll: true })
}
const close = () => {
  nav.clear()
  dialog.close()
}
const row = (label, value, type = '') =>
  '<div class="row ' + type + '"><span>' + label + '</span><b>' + value + '</b></div>'
function showStats() {
  const latest = rounds.findLast((r) => r.watch)
  const last = rounds
    .slice(-4)
    .reverse()
    .map((round) => {
      const date = new Date(round.date).toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      return row(date, distance(sample(round).meters) + ' · ' + time(round.elapsed))
    })
    .join('')
  show(
    'Statistik',
    row('Gesamtstrecke', distance(stats.meters)) +
      row('Gehzeit', time(stats.time)) +
      row('Längste Runde', distance(stats.longest)) +
      row('Rennsiege', stats.wins) +
      row('Gespeicherte Runden', rounds.length) +
      last +
      (latest ? '<h3>Letzte Live-Runde</h3>' + summary(latest, row) : ''),
    [['Trainingschronik', () => openBook('Chronik')]],
  )
  if (latest) graph(latest)
}
function showGoals() {
  const current = totalDistance()
  const buttons = []
  if (demo)
    buttons.push([
      'Nächstes Gebäude zeigen',
      () => {
        const previewLevel = (levelFor(totalDistance()) + 1) % goals.length
        preview(goals[previewLevel][0] / 1000)
        previousLevel = previewLevel
        close()
        celebrate(goals[previewLevel][1] + ' · Vorschau', previewLevel === 8)
      },
      'primary',
    ])
  buttons.push(['Stadt bauen', () => openBook('Stadt')], ['Weltkarte', () => openBook('Weltkarte')])
  show(
    'Dorfausbau',
    '<p>' +
      meters(current) +
      (demo ? ' in der Demo' : ' insgesamt') +
      '</p>' +
      goals
        .map(([threshold, name]) =>
          row(
            name,
            current >= threshold ? '✓ ' + meters(threshold) : meters(threshold),
            current >= threshold ? 'done' : '',
          ),
        )
        .join(''),
    buttons,
  )
}
const busy = () => !ready || !!run || listening || connecting || finishing
const ui = {
  celebrate,
  training: () => (watchMode() ? 'watch' : run ? 'manual' : 'idle'),
  demo: () => demo,
  close,
  townStudio: () => nav.go('design'),
  studio: () => nav.go('studio'),
  watch: () => nav.go('watch'),
  book: openBook,
  station: () => nav.go('station'),
  previous: () => nav.previous(),
  isRoute: (id) => nav.isRoute(id),
  parent: (fn) => nav.setParent(fn),
  guard: (fn) => nav.guard(fn),
  rounds: () => rounds,
  visit: (p, back) => visit(ui, p, back),
  online: () => nav.go('online'),
  connected: () => friends.connected(),
  run: () => run,
  running,
  writable: () => ready && !finishing && !demo,
  commit: () => db.save(run, city),
  route: () => routeDetails(city),
  city: () => city,
  show,
  save,
  busy,
  notice: notify,
  async switchTo(id) {
    if (busy()) return
    ready = false
    setButtons()
    try {
      await db.save(null, city)
      registry.select(id)
      location.reload()
    } catch {
      ready = true
      setButtons()
      notify('Profil konnte nicht gewechselt werden.')
    }
  },
}
const friends = online(ui, profile)
function openStation() {
  if (ready && !finishing && !demo) station(ui, profile)
}

function openProfiles() {
  if (!ready || finishing || demo) return
  profilePanel(ui, registry).home()
}
get('profile').onclick = () => nav.go('profiles')
const tour = tutorial(ui, registry)
get('guide8').onclick = () => nav.go('tutorial')
const nav = navigation(ui, profile, {
  station: openStation,
  profiles: openProfiles,
  stats: showStats,
  goals: showGoals,
  watch: showWatch,
  tutorial: () => tour.open(),
  help: showHelp,
  sound,
  screen: fullscreen,
  studio: () => studio(ui, nav.previous),
  design: () => townStudio(ui, nav.previous),
  updates: () => updatePanel(ui, registry, db, download, exclusive),
  online: () => friends.home(),
  ...Object.fromEntries(
    ['code', 'duel', 'bridge', 'mail', 'weekly'].map((id) => [id, () => friends.home(id)]),
  ),
  demo: secondary,
  quit: quitGame,
})
const guide = phoneGuide({show,profile,connect:connectWatch,stop:secondary,close,receiver,watch:showWatch})
dialog.addEventListener('close', () => {
  if (!dialog.open && get('phoneCode') && listening && !run) reset()
})
function chooseDevice() {
  show('Wie möchtest du starten?',
    '<p>Du kannst später jederzeit über das Uhrsymbol wechseln. Das Tempo am Laufband stellst du selbst ein.</p>',
    [
      ['Mit Android-Handy', guide.download, 'primary'],
      ['Mit Smartwatch', () => watchWizard(ui, profile, chooseDevice, showWatch)],
      ['Manuell spielen', () => tour.init(true)],
      ['Überspringen', close],
    ])
}
async function exclusive(work, fail) {
  if (busy() || demo) return
  ready = false
  setButtons()
  try {
    await db.save(null, city)
    await work()
  } catch (e) {
    ready = true
    setButtons()
    fail(e)
  }
}
function quitGame() {
  exclusive(
    async () => {
      const reply = await fetch('/quit', { method: 'POST', headers: { 'X-Schrittstadt': 'watch' } })
      if (!reply.ok || !(await reply.json()).ok) throw Error('Bitte den Starter direkt beenden.')
      nav.clear()
      show('Bis bald!', '<p>Spiel gespeichert. Schrittstadt ist beendet. Du kannst diesen Tab schließen.</p>')
      dialog.querySelector('.close').hidden = true
      dialog.oncancel = (e) => e.preventDefault()
      dialog.onclick = null
    },
    (e) => notify(e.message),
  )
}
function showMenu() {
  if (ready && !finishing) nav.menu()
}
function showHelp() {
  show(
    'Hilfe & Tasten',
    '<p>Über den Stern neben einem Eintrag belegst du einen der drei Favoritenplätze. Die Auswahl gilt für dein Profil auf diesem Gerät. Im kleinen Fenster findest du deine Favoriten über ★.</p>' +
      '<p>Stell das Tempo wie auf dem Laufband ein. Die Strecke berechnet sich aus Tempo und Gehzeit. In der Pause läuft die Rennuhr weiter.</p>' +
      row('Start oder Pause', 'Leertaste') +
      row('Tempo ändern', '+ / −') +
      row('Vollbild', 'F') +
      row('Ton', 'M') +
      row('Menü oder eine Ebene zurück', 'Esc') +
      row('Freunde · Bahnhof', 'F8') +
      row('Stadtviertel · Drache · Eilpost', 'B · R · J') +
      row('Universum · Stadt-TV · Multiversum', 'U · T · 9') +
      row('Stadtzeitung · Atlas · Zeitenstraße', 'Z · K · 8') +
      '<p>Wähle unter Training deinen Gegner. Nach gleicher Zeit zählt die längere Strecke.</p>',
    [['Zurück', nav.previous]],
  )
}
function reset() {
  guide.clear()
  if (watchMode()) {
    if (run?.archiveComplete) {
      listening = stale = false
      clearTimeout(watchTimer)
    } else disconnect()
    speed = 3
    gesture = 0
  }
  run = ghost = null
  if (demo) {
    speed = speedBeforeDemo
    trialFlight = false
    views.enter(-1)
    virtual = null
    city = realCity
    climateAt = 0
    event = null
  }
  demo = false
  finishing = false
  celebration = 0
  previousLevel = levelFor(stats.meters)
  get('message').hidden = true
  setButtons()
  updateHud()
}
function confirmArchive(id) {
  receiver('ack', '', false, { 'X-Archive': id }).catch(() => {})
  setTimeout(() => {
    if (!listening && !connecting) receiver('stop').catch(() => {})
  }, 7000)
}
async function finish() {
  if (finishing || !run) return
  advance()
  updateHud()
  finishing = true
  setButtons()
  close()
  const final = sample(run)
  if (run.watch && !final.steps) {
    const next = structuredClone(city)
    const completed = run.archiveComplete && run.watch.id
    if (completed && !next.watchSync.done.includes(completed)) next.watchSync.done.push(completed)
    try {
      await db.save(null, next)
    } catch {
      finishing = false
      setButtons()
      notify('Speichern fehlgeschlagen. Bitte erneut beenden.', 0)
      return
    }
    city = next
    if (completed) confirmArchive(completed)
    reset()
    notify('Keine Schritte · Runde nicht gewertet', 6000)
    return
  }
  const result = run.result
  const next = structuredClone(city)
  finalize(next, run)
  journal(next, run)
  if (run.archiveComplete && !next.watchSync.done.includes(run.watch.id))
    next.watchSync.done.push(run.watch.id)
  const earned = award(next, [...rounds, run])
  const comparison = ghost
    ? row('Gegner · ' + ghostTitle, meters(sample(ghost, run.elapsed).meters)) +
      row('Eigene Vergleichsstrecke', meters(sample(run, ghost.elapsed).meters)) +
      row('Vergleichszeit', time(Math.min(ghost.elapsed, run.elapsed))) +
      (ghost.watch && run.watch ? pulseComparison(run, ghost) : '')
    : ''
  const raceResults =
    city.preferences.camera === 9
      ? '<h3>Multiversum</h3>' +
        lanes(field, run)
          .filter((v) => v.pace)
          .map((v) =>
            row(
              v.name,
              Math.abs(v.gap) < 0.05
                ? 'Gleichauf'
                : number(Math.abs(v.gap)) + ' m ' + (v.gap > 0 ? 'vorn' : 'zurück'),
            ),
          )
          .join('')
      : ''
  const recordDistance = final.meters > stats.longest && stats.longest > 0
  const points = Math.floor(next.meters / 10) - Math.floor(stats.meters / 10)
  try {
    friends.enqueue(next, final.meters, run.date)
    await db.finish(run, next)
  } catch {
    finishing = false
    if (!run.watch) changeSpeed(run, 0)
    setButtons()
    notify('Speichern fehlgeschlagen. Bitte erneut beenden.', 0)
    return
  }
  if (run.archiveComplete) confirmArchive(run.watch.id)
  rounds.push(run)
  city = next
  friends.refresh()
  stats = totals(rounds)
  const elapsed = run.elapsed
  const eventStart = run.eventStart ?? 0
  const deliveries = next.post.visits.reduce((sum, n) => sum + n, 0) - (run.postStart ?? Infinity)
  reset()
  if (
    next.museum.festivals.some(
      (f) => f.endsWith('km · Stadtjubiläum') && Number(f.split(' ')[0]) * 1000 > stats.meters - final.meters,
    )
  )
    celebrate('Stadtjubiläum!', true)
  else if (recordDistance) celebrate('Neuer Streckenrekord!')
  chime()
  show(
    'Runde gespeichert',
    (recordDistance ? '<p>Neuer Streckenrekord!</p>' : '') +
      row('Strecke', meters(final.meters)) +
      row('Gehzeit', time(final.moving)) +
      row('Rundenzeit', time(elapsed)) +
      row('Energie und EP', '+' + points) +
      row('Entdeckungen', next.adventures.events - eventStart) +
      (deliveries > 0 ? row('Zugestellte Briefe', deliveries) : '') +
      next.adventures.log
        .filter(([id]) => id > eventStart)
        .slice(0, 5)
        .map(([, m, l]) => row(String(l).replace(/[&<>]/g, ''), meters(m)))
        .join('') +
      comparison +
      raceResults +
      (earned.length ? '<p>' + earned.join(' · ') + '</p>' : '') +
      (result ? row('Rennen', resultName[result]) : '') +
      row('Gesamtstrecke', meters(stats.meters)) +
      summary(rounds.at(-1), row),
    [
      ...(city.founding?.active && city.founding.step === 3 && city.meters >= 50
        ? [['Quest · Weiter zum Park', () => tour.open(4), 'primary']]
        : []),
      ['Zum Dorf', close, 'primary'],
      ['Stadtzeitung', () => openBook('Stadtzeitung')],
      ...(deliveries > 0 ? [['Zum Briefkasten', () => openBook('Briefkasten')]] : []),
    ],
  )
  if (rounds.at(-1).watch) graph(rounds.at(-1))
}
function pulseComparison(current, other) {
  const end = Math.min(current.elapsed, other.elapsed)
  function average(r) {
    const points = r.changes.filter((s) => s.at <= end && s.bpm)
    if (!points.length) return '–'
    return Math.round(points.reduce((sum, s) => sum + s.bpm, 0) / points.length) + ' bpm'
  }
  return row('Ø Puls · du / Geist', average(current) + ' / ' + average(other))
}
function secondary() {
  if (!ready || finishing || connecting) return
  if (dialog.open) close()
  if (watchMode()) {
    if (!run) {
      reset()
      return
    }
    show(
      'Live-Runde beenden?',
      '<p>Beende das Training auch auf dem Gerät. Hier kannst du den zuletzt empfangenen Stand speichern.</p>' +
        row('Strecke', meters(sample(run).meters)),
      [
        ['Runde speichern', finish, 'primary'],
        ['Zurück', close],
      ],
    )
    return
  }
  if (demo) {
    reset()
    return
  }
  if (!run) {
    begin(true)
    setButtons()
    updateHud()
    return
  }
  if (running()) toggle()
  show(
    'Runde beenden?',
    '<p>Deine Figur pausiert. Die Rennuhr läuft bis zum Speichern weiter.</p>' +
      row('Strecke', meters(sample(run).meters)),
    [
      ['Runde speichern', finish, 'primary'],
      ['Zurück zur Pause', close],
    ],
  )
}
function sound() {
  const enabled = toggleSound()
  paintIcon(get('sound').querySelector('i'), enabled ? 'audio' : 'mute')
  const label = enabled ? 'Ton ausschalten' : 'Ton einschalten'
  get('sound').title = label + ' (M)'
  get('sound').ariaLabel = label
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('Vollbild ist in diesem Browser gesperrt.')
  }
}
start.onclick = toggle
other.onclick = secondary
get('plus').onclick = () => adjust(1)
get('minus').onclick = () => adjust(-1)
get('goal').onclick = () => nav.go('goals')
get('watch').onclick = () => nav.go('watch')
get('menu').onclick = showMenu
get('fullscreen').onclick = fullscreen
get('sound').onclick = sound
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) nav.close()
  }
}
document.addEventListener('keydown', (e) => {
  if (!ready || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.repeat && !['w', 'a', 's', 'd'].includes(e.key)) return
  if (dialog.open) {
    if (e.key !== '0' || get('heading').textContent !== 'Drache') return
    if (e.target.matches('input, textarea, select, [contenteditable]')) return
  }
  if (/^[1-9]$/.test(e.key)) {
    camera(+e.key)
    return
  }
  views.keys(e, true)
  const keys = {
    ' ': toggle,
    '+': () => adjust(1),
    '-': () => adjust(-1),
    b: () => openBook('Stadtviertel'),
    r: () => openBook('Drache'),
    j: () => openBook('Eilpost'),
    0: () => camera(10),
    u: () => openBook('Planet'),
    t: () => openBook('Stadt-TV'),
    p: () => openBook('Sternenpost'),
    z: () => openBook('Stadtzeitung'),
    k: () => openBook('Atlas'),
    m: sound,
    f: fullscreen,
    f8: () => nav.go('station'),
    escape: showMenu,
  }
  const fn = keys[e.key.toLowerCase()]
  if (fn) {
    e.preventDefault()
    fn()
  }
})
function accountAbsence() {
  if (!ready || finishing || demo || document.hidden) return
  growDay(city)
  if (catchUp(city)) {
    notify(city.name + ' war unterwegs · U für die Nachtschicht', 5500)
    save()
  }
}
function stampDeparture() {
  if (ready && !demo && !finishing && city.universe && !document.hidden)
    city.universe.last = Math.max(city.universe.last, Date.now())
}
window.addEventListener('pagehide', () => {
  stampDeparture()
  advance()
  save()
})
window.addEventListener('pageshow', (event) => {
  // A page restored from the back/forward cache has released its writer lock.
  if (event.persisted) location.reload()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ready && !demo && !finishing)
    city.universe.last = Math.max(city.universe.last, Date.now())
  else accountAbsence()
  advance()
  save()
})
setInterval(() => {
  if (!ready || finishing || demo || document.hidden) return
  accountAbsence()
  if (!run) save()
}, 60000)
setInterval(() => {
  if (run && performance.now() - lastSave >= 3000) {
    advance()
    save()
  }
}, 3000)
async function init() {
  try {
    db = await openSave(profile.id)
    const [history, active, loaded] = await db.read()
    rounds = history
    stats = totals(rounds)
    const previous = loaded ?? migrate(rounds, active)
    city = upgradeWorld(structuredClone(previous), rounds)
    checkWorld(city)
    city.townLabel = profile.town
    if (!previous.design) award(city, rounds)
    climateAt = 0
    if (
      previous.version !== 4 ||
      previous.post === undefined ||
      previous.life === undefined ||
      previous.universe === undefined ||
      previous.frontier === undefined
    )
      await db.migrate(
        {
          format: 'Schrittstadt-' + previous.version,
          city: previous,
          rounds,
          active: active ?? null,
          stride,
        },
        city,
      )
    clockAt = active?.elapsed ?? 0
    if (active) {
      run = active
      field = lineup(rounds, run.date, run.target ?? city.target)
      speed = active.speed
      if (run.watch) stale = true
      else changeSpeed(run, 0)
      const reference =
        run.rival === 7 ? partnerRace(city.partner) : chooseGhost(rounds, run.date, run.rival, run.target)
      ghost = reference.ghost
      ghostTitle = reference.title
      finishedRace = !!run.result
      notify('Runde wiederhergestellt · Pause')
    }
    previousLevel = levelFor(totalDistance())
    ready = true
    friends.start()
    if (growDay(city)) {
      save()
      if (!run) notify(city.name + ' hat Neuigkeiten · Zeitung mit Z öffnen', 5500)
    }
    accountAbsence()
    if (!loaded && !history.length && !active) chooseDevice()
    else tour.init(false)
    if (run?.watch) connectWatch()
    lastUpdate = performance.now()
    setButtons()
    updateHud()
    await confirmUpdate(notify)
  } catch {
    notify('Lokaler Speicher nicht verfügbar. Bitte Browser-Einstellungen prüfen.', 0)
  }
}
setButtons()
requestAnimationFrame(animate)
if (navigator.locks) {
  navigator.locks.request('schrittstadt', { ifAvailable: true }, async (lock) => {
    if (!lock) {
      notify('Schrittstadt ist bereits in einem anderen Tab geöffnet. Schließe ihn und lade neu.', 0)
      return
    }
    await init()
    await new Promise((resolve) => window.addEventListener('pagehide', resolve, { once: true }))
  })
} else init()
function showHealth() {
  show(
    'Health Connect',
    '<p>Wähle in „Schrittstadt Import“ auf dem Handy eine Runde aus.</p>' +
      '<label class="row">Rundencode<input id="healthCode" maxlength="24" autocomplete="off" spellcheck="false"></label>' +
      '<p id="healthInfo" role="status"></p>' +
      '<p>Die Dauer enthält Pausen. Das Spiel schätzt Tempo und Schritte aus Strecke und Zeit.</p>',
    [['Runde übernehmen', commit, 'primary']],
  )
  const input = get('healthCode')
  const button = get('content').querySelector('button.action')
  button.disabled = true
  input.oninput = () => {
    button.disabled = true
    try {
      const round = healthRound(input.value, rounds)
      text('healthInfo', new Date(round.date).toLocaleString('de-DE') + ' · ' +
        meters(sample(round).meters) + ' · ' + time(round.elapsed))
      button.disabled = false
    } catch (error) {
      text('healthInfo', input.value ? error.message : '')
    }
  }
  input.focus()
  async function commit() {
    if (!ready || run || finishing || connecting || listening || button.disabled) return
    finishing = true
    button.disabled = true
    input.disabled = true
    setButtons()
    try {
      const next = importHealth(city, rounds, input.value)
      await db.sync(next.history, next.city)
      city = next.city
      rounds = next.history
      stats = totals(rounds)
      previousLevel = levelFor(city.meters)
      close()
      notify('Health Connect · Runde gespeichert')
    } catch {
      input.disabled = false
      button.disabled = false
      if (input.isConnected) text('healthInfo', 'Speichern fehlgeschlagen. Bitte erneut versuchen.')
    } finally {
      finishing = false
      setButtons()
    }
  }
}

function showWatch() {
  if (run && !run.watch) {
    show(
      'Handy oder Uhr',
      '<p>Beende zuerst die aktuelle Runde. Danach kannst du ein Training auf dem Handy oder der Uhr starten.</p>',
      [['Zurück', nav.previous]],
    )
    return
  }
  if (watchMode()) {
    if (guide.active()) {
      guide.resume()
      return
    }
    const explanation = run
      ? 'Das Gerät überträgt deine Schritte. Bei Funkstille wartet das Spiel auf neue Daten.'
      : 'Tippe am Handy oder auf der Uhr auf „Starten“.'
    show(
      'Handy oder Uhr',
      '<p>' + explanation + '</p>' + row('Schrittlänge', (run?.watch.stride ?? stride) + ' cm'),
      [
        [run ? 'Runde beenden' : 'Empfang beenden', secondary],
        ['Zurück', nav.previous, 'primary'],
      ],
    )
    return
  }
  const last = rounds.findLast((r) => r.watch && r.changes.at(-1).steps > 0)
  const steps = last?.changes.at(-1).steps
  const calibration = steps
    ? '<label class="row">Letzte Runde · ' +
      steps +
      ' Schritte<input id="actual" type="number" placeholder="Meter" min="1"></label><p>Trage zum Kalibrieren die Meter vom Laufband ein.</p>'
    : ''
  show(
    'Handy oder Uhr',
    '<p>Handy oder Uhr mit dem Netzwerk des PCs verbinden. Nach der Kopplung den Empfang aktivieren und am Gerät „Starten“ antippen.</p>' +
      '<label class="row">Schrittlänge in cm<input id="stride" type="number" min="20" max="160" step="0.1" value="' +
      stride +
      '"></label>' +
      '<label class="row">Gewicht in kg für Aktiv-kcal<input id="weight" type="number" min="1" max="500" step="0.1" placeholder="optional" value="' + (weight ?? '') + '"></label>' +
      calibration +
      '<p>Tempo und Strecke werden geschätzt. Schritte und verfügbarer Puls werden in diesem Browser gespeichert.</p><p id="watchInfo" role="status"></p>',
    [
      ['Empfang aktivieren', () => connectWatch(), 'primary'],
      ['Handy koppeln', () => {
        if (!saveCalibration()) return
        nav.guard(null)
        nav.enter('phone', guide.download)
      }],
      ['Health Connect', () => nav.enter('health', showHealth)],
      ['Uhr einrichten & prüfen', () => {
        if (!saveCalibration()) return
        nav.guard(null)
        nav.enter('wizard', () => watchWizard(ui, profile, nav.previous, nav.previous))
      }],
    ],
  )
  nav.guard(() =>
    ['weight', 'actual', 'stride'].some((id) => get(id) && get(id).value !== get(id).defaultValue),
  )
  if (steps)
    get('actual').oninput = () => {
      get('stride').value = ((get('actual').valueAsNumber * 100) / steps).toFixed(1)
    }
}

function saveCalibration() {
  const input = get('stride')
  if (input && dialog.open) {
    if (!get('weight').reportValidity()) return
    if (!input.value || !input.reportValidity()) {
      input.focus()
      return
    }
    try {
      localStorage.setItem(registry.strideKey, input.value)
    } catch {
      text('watchInfo', 'Einstellungen konnten nicht gespeichert werden. Prüfe den Browserspeicher.')
      return false
    }
    stride = input.valueAsNumber
    weight = get('weight').valueAsNumber || null
  }
  return true
}

async function connectWatch(phone = '') {
  if (connecting || listening || !ready || finishing || (run && !run.watch)) return
  if (!saveCalibration()) return
  connecting = true
  setButtons()
  try {
    const setup = phone
      ? await receiver('phone', '', false, { 'X-Phone': phone, 'X-Stride': String(stride) })
      : await receiver('start', '', false, { 'X-Stride': String(stride) })
    listening = true
    if (dialog.open) close()
    if (phone) guide.pair(setup, phone)
    pollWatch()
  } catch (error) {
    if (dialog.open && get('watchInfo')) text('watchInfo', error.message)
    else notify(error.message, 6000)
  } finally {
    connecting = false
    setButtons()
  }
}
function disconnect() {
  clearTimeout(watchTimer)
  guide.clear()
  listening = stale = false
  receiver('stop').catch(() => notify('Empfang endet nach 90 Sekunden.'))
}
let deciding = false
async function receiveArchive(file) {
  if (deciding || finishing || run || !listening) return
  deciding = true
  const r = replay(file),
    options = overlap(rounds, r)
  async function commit(decision, index) {
    if (run || !listening || finishing) {
      deciding = false
      return
    }
    close()
    finishing = true
    setButtons()
    try {
      const next = applyImport(city, rounds, file, decision, index)
      friends.enqueue(next.city, next.city.meters - city.meters, file.date)
      await db.sync(next.history, next.city)
      friends.refresh()
      city = next.city
      rounds = next.history
      stats = totals(rounds)
      previousLevel = levelFor(city.meters)
      await receiver('ack', '', false, { 'X-Archive': file.id })
      notify(
        decision === 'empty' ? 'Keine Schritte · Runde nicht gewertet' : decision === 'discard'
          ? 'Live-Runde verworfen'
          : decision === 'merge'
            ? 'Puls und Schritte ergänzt'
            : 'Live-Runde gesichert · ' + meters(sample(r).meters),
      )
    } catch {
      notify('Abgleich unterbrochen. Die Runde bleibt auf dem Gerät.')
    } finally {
      finishing = deciding = false
      setButtons()
    }
  }
  if (file.points.at(-1)[1] === 0) return commit('empty')
  if (!options.length || rounds.some((v) => v.watch?.id === file.id)) return commit('new')
  const info = (v) =>
    new Date(v.date).toLocaleString('de-DE') + ' · ' + meters(sample(v).meters) + ' · ' + time(v.elapsed)
  nav.clear()
  show(
    'Gleiche Runde?',
    row('Gerät', info(r)) +
      '<p>Beim Zusammenführen bleiben Strecke und Zeit am PC erhalten. Schritte und verfügbarer Puls kommen vom Gerät.</p>',
    [
      ...options.map((index) => [
        'Ergänzen · ' + info(rounds[index]),
        () => commit('merge', index),
        'primary',
      ]),
      ['Getrennt zählen', () => commit('new')],
      ['Live-Runde verwerfen', () => commit('discard')],
      [
        'Später',
        () => {
          close()
          reset()
        },
      ],
    ],
  )
  dialog.addEventListener(
    'close',
    () => {
      if (!finishing && deciding) {
        deciding = false
        reset()
      }
    },
    { once: true },
  )
}
async function pollWatch() {
  if (!listening) return
  try {
    const a = expedition(city)
    const world =
      (a
        ? (a.stage === 2 ? a.chapter[4] : a.chapter[2]) + ' ' + a.left + ' m'
        : 'Nächstes Ziel ' + (goals[city.lastGoal + 1]?.[1] ?? 'Dein Rekord')) +
      ' · Ei ' +
      hatchLeft(city) +
      ' m'
    let state = await receiver('poll', watchMilestone, city.vibrate, {
      'X-World': encodeURIComponent(
        world + ' · ' + city.name.replace(/[^a-zA-Z0-9äöüÄÖÜß -]/g, '').slice(0, 18),
      ),
      'X-Stride': String(stride),
      'X-Gesture': city.preferences.gestures ? '1' : '0',
    })
    if (!listening || deciding) return
    if (!state.active) state = await receiver('start', '', false, { 'X-Stride': String(stride) })
    if (!listening) return
    guide.update(state)
    if (state.archive && !finishing) {
      const file = state.archive
      if (city.watchSync.done.includes(file.id)) {
        await receiver('ack', '', false, { 'X-Archive': file.id })
        return
      }
      if (run?.watch?.id === file.id) {
        const complete = replay(file, run.watch.stride)
        if (sample(complete).meters < sample(run).meters || complete.elapsed < run.elapsed) {
          notify('Übertragung unvollständig.')
          return
        }
        run = { ...run, ...complete, archiveComplete: true }
        await finish()
        return
      }
      if (!run) {
        await receiveArchive(file)
        return
      }
    }
    const packet = state.sample
    if (packet && city.watchSync.done.includes(packet.id)) return
    if (packet && state.camera && city.preferences.gestures && Number(state.camera) > gesture) {
      gesture = Number(state.camera)
      camera((city.preferences.camera % 5) + 1)
    }
    if (packet && !deciding && !finishing && listening) {
      if (!run) begin(false, Date.now() - packet.elapsed - (state.age || 0))
      if (packet.id !== run.watch?.id && run.watch) {
        notify('Andere Live-Runde erkannt. Zuerst die alte Runde speichern.')
        stale = true
      } else {
        const changed = record(run, packet, state.sessionStride ?? stride)
        stale = state.age > 6000
        speed = run.speed
        updateHud()
        if (changed && run.changes.length === 2) save()
        if (changed && packet.stopped) {
          await finish()
          return
        }
      }
    } else if (run) stale = true
  } catch {
    guide.update(null)
    stale = true
  } finally {
    if (listening) {
      setButtons()
      watchTimer = setTimeout(pollWatch, 1000)
    }
  }
}
