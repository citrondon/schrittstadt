export async function receiver(command, milestone = '', vibrate = false, more = {}) {
  const response = await fetch(
    (more['X-Profile'] && more['X-Profile'] !== 'default' ? '/watch-v2/' : '/watch/') + command,
    {
      method: 'POST',
      headers: {
        'X-Schrittstadt': 'watch',
        ...more,
        'X-Milestone': encodeURIComponent(milestone),
        'X-Vibrate': vibrate ? '1' : '0',
      },
      signal: AbortSignal.timeout(4500),
    },
  )
  if (!response.ok) throw new Error('Bitte Schrittstadt nach dem Training neu starten.')
  const state = await response.json()
  if (state.error) throw new Error(state.error)
  return state
}

export function record(run, packet, stride) {
  const { id, elapsed, steps, bpm, stopped } = packet
  if (!run.watch) {
    run.watch = { id, stride }
    run.changes = [{ at: 0, steps: 0, bpm: 0, meters: 0, moving: 0, speed: 0 }]
  }
  const last = run.changes.at(-1)
  if (id !== run.watch.id || elapsed < last.at || steps < last.steps) return false
  if (elapsed === last.at && !stopped && steps === last.steps && bpm === last.bpm) return false
  const meters = (steps * run.watch.stride) / 100
  // Smooth the reported pace over about six seconds, but stand still
  // after four seconds without steps. Distance always follows actual counts.
  const baseline = run.changes.findLast((event) => event.at <= elapsed - 6000) ?? run.changes[0]
  const lastMotion = steps > last.steps ? elapsed : (last.lastMotion ?? 0)
  const walking = !packet.paused && steps > 0 && elapsed - lastMotion < 4000
  const duration = Math.max(elapsed - baseline.at, 1300)
  const speed = walking && !stopped ? Math.round(((meters - baseline.meters) * 36000) / duration) / 10 : 0
  // Sensor callbacks may batch several steps. Fill short gaps only when the
  // next batch arrives. Stop at pause boundaries and cap long radio gaps.
  const paused = !!packet.paused
  const anchor = last.paused || paused ? last.at : (last.anchor ?? last.at)
  const span = elapsed - anchor
  const gain = steps - last.steps
  const moving =
    last.moving + (gain > 0 && !paused && !last.paused ? Math.min(span, Math.max(4000, gain * 1300)) : 0)
  run.elapsed = elapsed
  run.speed = speed
  const cadence = walking ? Math.round(((steps - baseline.steps) * 60000) / duration) : 0
  run.changes.push({
    at: elapsed,
    steps,
    bpm,
    meters,
    moving,
    speed,
    lastMotion,
    cadence,
    paused,
    anchor: gain > 0 || paused || last.paused || span > 4000 ? elapsed : anchor,
  })
  return true
}

export function summary(run, row) {
  if (!run.watch) return ''
  const last = run.changes.at(-1)
  const pulses = run.changes.filter((s) => s.bpm > 0)
  const mean = pulses.reduce((sum, s) => sum + s.bpm, 0) / pulses.length
  const pace = last.moving ? (last.meters * 3600) / last.moving : 0
  return (
    row('Schritte', last.steps.toLocaleString('de-DE')) +
    (run.kcalPerKm
      ? row('Aktiv-kcal · eben, geschätzt', Math.round((last.meters * run.kcalPerKm) / 1000) + ' kcal')
      : '') +
    row('Ø Tempo', pace.toFixed(1).replace('.', ',') + ' km/h') +
    row('Ø Puls', pulses.length ? Math.round(mean) + ' bpm' : '–') +
    row('Maximalpuls', pulses.length ? pulses.reduce((max, s) => Math.max(max, s.bpm), 0) + ' bpm' : '–') +
    row('Ø Schrittfrequenz', last.moving ? Math.round((last.steps * 60000) / last.moving) + ' / min' : '–') +
    '<p>Verlauf · <span style="color:#ff858a">Puls</span> · <span style="color:#71f1ee">Tempo</span> · <span style="color:#ffdb67">Schritte/min</span></p>' +
    '<canvas class="graph" width="720" height="180" aria-label="Puls und Tempo im Zeitverlauf"></canvas>'
  )
}

export function graph(run) {
  const canvas = document.querySelector('.graph')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  for (const [field, color] of [
    ['speed', '#71f1ee'],
    ['bpm', '#ff858a'],
    ['cadence', '#ffdb67'],
  ]) {
    const max = run.changes.reduce((value, s) => Math.max(value, s[field] ?? 0), 1)
    ctx.lineWidth = 3
    ctx.strokeStyle = color
    ctx.beginPath()
    let connected = false
    for (const point of run.changes) {
      const x = (point.at / Math.max(run.elapsed, 1)) * 704 + 8
      const y = 170 - (point[field] / max) * 155
      if (point[field] === undefined || (field === 'bpm' && !point.bpm)) {
        connected = false
        continue
      }
      if (connected) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
      connected = true
    }
    ctx.stroke()
  }
}
