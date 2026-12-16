export const goals = [
  [0, 'Zuhause'],
  [250, 'Kiosk'],
  [500, 'Dorfplatz'],
  [1000, 'Dorfdisco'],
  [2000, 'Bäckerei'],
  [5000, 'Windmühle'],
  [10000, 'Bahnhof'],
  [20000, 'Jahrmarkt'],
  [42195, 'Marathon-Denkmal'],
  [50000, 'Schloss'],
  [100000, 'Skyline'],
]
export const levelFor = (meters) => goals.findLastIndex(([distance]) => meters >= distance)
export const resultName = { win: 'Gewonnen!', loss: 'Geist gewinnt', tie: 'Gleichstand' }

// Times are in milliseconds. Cumulative values at each change keep playback
// independent of rendering frequency, including time spent in a background tab.
export function newRun(speed, date = Date.now()) {
  return { date, elapsed: 0, speed, changes: [{ at: 0, speed, meters: 0, moving: 0 }] }
}
export function sample(run, elapsed = run.elapsed) {
  const at = Math.max(0, Math.min(elapsed, run.elapsed))
  const event = run.changes.findLast((change) => change.at <= at)
  // Watch packets carry cumulative step counts. Never invent extra meters
  // between samples or while a radio connection is down.
  if (run.sampled || (run.watch && !run.watch.manual)) return event
  const duration = at - event.at
  return {
    ...(run.watch?.manual ? event : {}),
    at,
    speed: event.speed,
    meters: event.meters + (duration * event.speed) / 3600,
    moving: event.moving + (event.speed ? duration : 0),
  }
}
export function changeSpeed(run, speed) {
  const current = sample(run)
  if (speed) run.speed = speed
  if (current.speed === speed) return
  if (run.changes.at(-1).at === current.at) run.changes.pop()
  run.changes.push({ ...current, speed })
}
export const rivals = [
  'Gestern bevorzugen',
  'Letzte Runde',
  'Persönliche Bestzeit',
  'Schnellster Kilometer',
  'Sieben Tage',
  'Zieltempo',
  'Freies Gehen',
  'Gegen meinen Freund',
]

function pacer(speed, duration, title) {
  const ghost = newRun(speed)
  ghost.elapsed = duration
  return { ghost, title }
}

// For piecewise constant speed, a fastest interval starts or ends at a
// speed change. For watch data every step batch is a candidate boundary.
export function fastestKm(round) {
  if (sample(round).meters < 1000) return Infinity
  const discrete = round.sampled || (round.watch && !round.watch.manual)
  const events = [...round.changes, sample(round)]
  let best = Infinity,
    left = 0,
    right = 0
  for (const start of events) {
    while (right < events.length && events[right].meters - start.meters < 1000) right++
    if (right === events.length) break
    const end = events[right],
      speed = events[right - 1].speed
    const trim = discrete || !speed ? 0 : ((end.meters - start.meters - 1000) * 3600) / speed
    best = Math.min(best, end.at - start.at - trim)
  }
  if (discrete) return best
  for (const end of events) {
    if (end.meters < 1000) continue
    while (left + 1 < events.length && events[left + 1].meters <= end.meters - 1000) left++
    const start = events[left]
    const trim = start.speed ? ((end.meters - start.meters - 1000) * 3600) / start.speed : 0
    best = Math.min(best, end.at - start.at - trim)
  }
  return best
}

export function chooseGhost(rounds, start, mode = 0, target = 3) {
  const title = rivals[mode]
  if (mode === 6) return { title }
  if (mode === 5) return pacer(target, 3600000 / target, title)
  if (mode === 1) return { ghost: rounds.at(-1), title }
  if (mode === 2) {
    const pace = (r) => sample(r).meters / Math.max(1, r.elapsed)
    return {
      ghost: rounds.reduce((best, r) => (!best || pace(r) > pace(best) ? r : best), null),
      title: 'Bestes Ø-Tempo',
    }
  }
  if (mode === 3) {
    const ms = rounds.reduce((best, r) => Math.min(best, fastestKm(r)), Infinity)
    return Number.isFinite(ms) ? pacer(3600000 / ms, ms, 'Bester km') : { title }
  }
  if (mode === 4) {
    const week = rounds.filter((r) => r.date >= start - 7 * 86400000 && r.date <= start)
    const ms = week.reduce((sum, r) => sum + r.elapsed, 0)
    return ms ? pacer((totals(week).meters * 3600) / ms, ms / week.length, '7-Tage-Ø') : { title }
  }
  const yesterday = new Date(start)
  yesterday.setDate(yesterday.getDate() - 1)
  const last = rounds.findLast((r) => new Date(r.date).toDateString() === yesterday.toDateString())
  return { ghost: last ?? rounds.at(-1), title: last ? 'Gestern' : 'Letzte Runde' }
}
export function race(run, ghost) {
  if (!ghost || !run) return null
  const at = Math.min(run.elapsed, ghost.elapsed)
  const rival = sample(ghost, at)
  const gap = sample(run, at).meters - rival.meters
  const result = Math.abs(gap) < 1e-6 ? 'tie' : gap > 0 ? 'win' : 'loss'
  return {
    gap,
    speed: rival.speed,
    remaining: ghost.elapsed - at,
    result: run.elapsed >= ghost.elapsed ? result : null,
  }
}
export function demoGhost() {
  const ghost = newRun(3.5)
  for (const [at, speed] of [
    [45000, 2],
    [85000, 0],
    [106000, 3.5],
    [150000, 3],
  ]) {
    ghost.elapsed = at
    changeSpeed(ghost, speed)
  }
  ghost.elapsed = 180000
  return ghost
}
export function totals(rounds) {
  const sum = { meters: 0, time: 0, longest: 0, wins: 0 }
  for (const run of rounds) {
    const { meters, moving } = sample(run)
    sum.meters += meters
    sum.time += moving
    sum.longest = Math.max(sum.longest, meters)
    if (run.result === 'win') sum.wins++
  }
  return sum
}

export async function openSave(profile = 'default') {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(profile === 'default' ? 'schrittstadt' : 'schrittstadt.' + profile, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('rounds', { autoIncrement: true })
      req.result.createObjectStore('current')
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
  function transaction(mode, work, commitNow = false) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['rounds', 'current'], mode)
      let requests
      try {
        requests = work(tx.objectStore('rounds'), tx.objectStore('current'))
      } catch (error) {
        tx.abort()
        reject(error)
        return
      }
      tx.oncomplete = () => resolve(requests.map((req) => req.result))
      tx.onabort = () => reject(tx.error)
      // Queue the commit while the document is still alive, even on an immediate reload.
      if (commitNow) tx.commit?.()
    })
  }
  return {
    close: () => db.close(),
    snapshot: (data) => transaction('readwrite', (_, current) => [current.put(data, 'before-update')]),
    snapshotRead: async () =>
      (await transaction('readonly', (_, current) => [current.get('before-update')]))[0],
    read: () =>
      transaction('readonly', (rounds, current) => [rounds.getAll(), current.get(1), current.get(2)]),
    migrate: (prior, city) =>
      transaction('readwrite', (_, current) => [
        current.put(
          prior,
          prior.city.universe
            ? 'before-frontier'
            : prior.city.life
              ? 'before-universe'
              : prior.city.post
                ? 'before-life'
                : prior.city.version === 4
                  ? 'before-post'
                  : 'before-4',
        ),
        current.put(city, 2),
      ]),
    backup: () =>
      transaction('readonly', (_, current) => [
        current.get('before-import'),
        current.get('before-frontier'),
        current.get('before-universe'),
        current.get('before-life'),
        current.get('before-post'),
        current.get('before-4'),
      ]),
    save: (run, city) =>
      transaction(
        'readwrite',
        (_, current) => [run ? current.put(run, 1) : current.delete(1), current.put(city, 2)],
        true,
      ),
    finish: (run, city) =>
      transaction('readwrite', (rounds, current) => [
        rounds.add(run),
        current.delete(1),
        current.put(city, 2),
      ]),
    sync: (history, city) =>
      transaction('readwrite', (rounds, current) => {
        rounds.clear()
        for (const r of history) rounds.add(r)
        return [current.put(city, 2)]
      }),
    restore: (history, run, city, previousStride) =>
      transaction('readwrite', (rounds, current) => {
        const old = rounds.getAll(),
          live = current.get(1),
          world = current.get(2)
        world.onsuccess = () => {
          if (!world.result) return
          current.put(
            {
              format: 'Schrittstadt-' + world.result.version,
              rounds: old.result,
              city: world.result,
              active: live.result ?? null,
              stride: previousStride,
            },
            'before-import',
          )
        }
        rounds.clear()
        for (const round of history) rounds.add(round)
        return [run ? current.put(run, 1) : current.delete(1), current.put(city, 2)]
      }),
  }
}
