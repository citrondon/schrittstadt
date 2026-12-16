import { wristLoot } from './life.js'
import { record } from './watch.js'
import { newRun, sample, totals } from './game.js'
import { credit, award, finalize, dateKey } from './city.js'
import { journal } from './journey.js'
export function replay(file, stride = file.stride) {
  const r = newRun(0, file.date)
  file.points.forEach(([elapsed, steps, bpm, paused], i) => {
    record(r, { id: file.id, elapsed, steps, bpm, paused, stopped: i === file.points.length - 1 }, stride)
  })
  return r
}
export function overlap(rounds, r) {
  return rounds
    .map((a, i) => [
      i,
      a.watch ? 0 : Math.min(a.date + a.elapsed, r.date + r.elapsed) - Math.max(a.date, r.date),
    ])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([i]) => i)
}
// Keep the exact manual motion curve and sample timing when adding wrist telemetry.
export function merge(r, watch) {
  const offset = watch.date - r.date
  const times = [
    ...new Set([
      0,
      r.elapsed,
      ...r.changes.map((p) => p.at),
      ...watch.changes.map((p) => p.at + offset).filter((at) => at >= 0 && at <= r.elapsed),
    ]),
  ].sort((a, b) => a - b)
  const changes = times.map((at) => {
    const w = sample(watch, at - offset)
    return {
      ...sample(r, at),
      bpm: at < offset || at > offset + watch.elapsed ? 0 : w.bpm,
      steps: w.steps,
      cadence: w.cadence ?? 0,
    }
  })
  changes.at(-1).steps = sample(watch).steps
  return { ...r, watch: { ...watch.watch, manual: true }, changes }
}
export function applyImport(city, history, file, decision = 'new', index = -1) {
  const id = file.id
  if (city.watchSync.done.includes(id)) return { city, history }
  const c = structuredClone(city),
    rounds = history.slice()
  if (file.points.at(-1)[1] === 0) {
    c.watchSync.done.push(id)
    return { city: c, history }
  }
  const previous = history.findIndex((r) => r.watch?.id === id)
  const r = replay(file, previous >= 0 ? history[previous].watch.stride : file.stride)
  if (previous >= 0) {
    index = previous
    decision = 'extend'
  }
  if (decision === 'merge' || decision === 'extend') {
    const old = rounds[index],
      before = sample(old),
      after = sample(r)
    if (decision === 'extend' && (after.meters < before.meters || r.elapsed < old.elapsed))
      throw Error('Unvollständige Übertragung')
    const d = c.days[dateKey(old.date)]
    if (d) {
      d.meters = Math.max(0, d.meters - before.meters)
      d.moving = Math.max(0, d.moving - before.moving)
      d.steps = Math.max(0, d.steps - (before.steps ?? Math.round(before.meters / 0.7)))
      if (before.meters > 0) d.runs = Math.max(0, d.runs - 1)
    }
    rounds[index] = decision === 'merge' ? merge(old, r) : { ...old, ...r, date: old.date }
    finalize(c, rounds[index])
    wristLoot(c, id, after.steps, decision === 'merge' ? 0 : before.steps)
  } else if (decision === 'new') {
    rounds.push(r)
    finalize(c, r)
  }
  if (decision !== 'discard') {
    rounds.sort((a, b) => a.date - b.date)
    const total = totals(rounds).meters
    credit(c, total, r.elapsed)
    if (decision === 'new') journal(c, r)
    if (decision === 'extend') {
      const h = c.life.mind
      const meters = Math.floor(sample(r).meters)
      if (!sample(history[index]).meters && meters) h.rounds++
      h.best = Math.max(h.best, meters)
      if (rounds.at(-1).watch?.id === id) h.last = meters
      c.museum.longest = Math.max(c.museum.longest, sample(r).meters)
      if (sample(r).meters >= 42195) c.museum.marathon = true
    }
    award(c, rounds)
  }
  c.watchSync.done.push(id)
  return { city: c, history: rounds }
}

// Matches phone/Transfer.java. The packed value exceeds Number.MAX_SAFE_INTEGER.
export function healthRound(code, history, now = Date.now()) {
  const clean = code.toUpperCase().replace(/[-\s]/g, '')
  const invalid = Error('Bitte prüfe den Code auf deinem Handy.')
  if (!/^[0-9A-Z]{1,13}[0-9A-Z*]$/.test(clean)) throw invalid
  let packed = 0n
  let check = 0
  for (const char of clean.slice(0, -1)) {
    const digit = parseInt(char, 36)
    packed = packed * 36n + BigInt(digit)
    check = (check * 17 + digit) % 37
  }
  if ('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*'[check] !== clean.at(-1)) throw invalid
  const meters = Number(packed % 200001n)
  const elapsed = Number((packed / 200001n) % 86401n) * 1000
  const date = (Number(packed / 200001n / 86401n) + 1577836800) * 1000
  const speed = (meters * 3600) / elapsed
  if (!elapsed || !meters || speed > 45 || date + elapsed > now) throw invalid
  if (history.some((r) => r.date < date + elapsed && r.date + r.elapsed > date))
    throw Error('Für diesen Zeitraum ist schon eine Runde gespeichert.')
  const round = newRun(speed, date)
  round.healthConnect = true
  round.elapsed = elapsed
  round.changes.push({ at: elapsed, meters, moving: elapsed, speed: 0 })
  return round
}

export function importHealth(city, history, code) {
  const round = healthRound(code, history)
  const next = structuredClone(city)
  const rounds = [...history, round].sort((a, b) => a.date - b.date)
  finalize(next, round)
  credit(next, totals(rounds).meters, round.elapsed)
  journal(next, round)
  award(next, rounds)
  return { city: next, history: rounds }
}
