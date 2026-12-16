import { endpoint, apiKey } from './server.js'
import { cardFor, validateCard } from './exchange.js'
import { sample } from './game.js'

export const goods = ['', 'Holz', 'Stein', 'Nahrung']
export const milestones = [10000, 25000, 50000, 100000]
export const phaseFor = (cm) => milestones.filter((m) => cm >= 100 * m).length
export const secret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, '0')).join('')
export function monday(date = new Date()) {
  const [d, m, y] = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
    .format(date)
    .split('.')
  const stamp = new Date(Date.UTC(+y, +m - 1, +d))
  stamp.setUTCDate(stamp.getUTCDate() - ((stamp.getUTCDay() + 6) % 7))
  return stamp.toISOString().slice(0, 10)
}
export function batch(city, id) {
  if (!Array.isArray(city.onlineQueue)) return []
  return city.onlineQueue
    .filter(
      (e) =>
        e?.account === id &&
        Number.isSafeInteger(e.cm) &&
        e.cm > 0 &&
        e.cm <= 100000000 &&
        typeof e.id === 'string' &&
        /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(e.id) &&
        typeof e.week === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(e.week),
    )
    .slice(0, 50)
    .map(({ id, week, cm }) => ({ id, week, cm }))
}
// Fix both endpoints on the same local run timeline. The server clock only
// controls the countdown. Network jitter must not stretch the 60-second course.
export function raceSample(run, startAt, now, starts) {
  const elapsed = now - starts
  const at = startAt + Math.min(Math.max(0, elapsed), 60000)
  const cm =
    elapsed <= 0 ? 0 : Math.max(0, Math.round((sample(run, at).meters - sample(run, startAt).meters) * 100))
  return { cm, done: elapsed >= 60000 && (run.elapsed >= startAt + 60000 || elapsed >= 63000) }
}
const errors = {
  code: 'Dieser Code wurde schon benutzt, ist abgelaufen oder falsch.',
  key: 'Der Wiederherstellungsschlüssel passt nicht.',
  device: 'Gerät abgemeldet. Bitte mit deinem privaten Schlüssel wiederherstellen.',
  busy: 'Ihr müsst beide laufen, sichtbar sein und ein freies Duell haben.',
  expired: 'Diese Einladung ist abgelaufen.',
  stock: 'Nicht genug Kisten oder noch eine Lieferung unterwegs.',
  friend: 'Diese Freundschaft besteht nicht mehr.',
  letter: 'Das Angebot ist bereits erledigt.',
  full: 'Bitte schließt zuerst offene Angebote ab.',
  goal: 'Die Expedition ist noch unterwegs.',
  card: 'Die Stadtkarte ist ungültig.',
}
async function request(token, cmd, args) {
  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(9000),
    headers: { apikey: apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, cmd, args }),
  })
  const data = await res.json()
  if (!res.ok)
    throw Object.assign(Error(errors[data.message] || 'Aktion fehlgeschlagen. Aktualisiere den Bahnhof.'), {
      reason: data.message,
    })
  return data
}

export function network(ui, profile, update) {
  const key = 'schrittstadt.online.9.' + profile.id
  let account,
    pending,
    data,
    error = '',
    timer,
    chain = Promise.resolve(),
    offset = 0,
    anchor,
    lastCard = '',
    lastSeen = 0,
    receipt,
    invalid = false
  try {
    account = JSON.parse(localStorage.getItem(key))
    pending = JSON.parse(localStorage.getItem(key + '.pending'))
  } catch {}
  const persist = () => localStorage.setItem(key, JSON.stringify(account))
  const active = () => account?.id && account.enabled && !invalid
  const run = () => (ui.demo() ? null : ui.run())
  const now = () => performance.now() + offset
  function enqueue(next, meters, started = Date.now()) {
    if (!active() || ui.demo() || !(meters > 0)) return
    if (!Array.isArray(next.onlineQueue)) next.onlineQueue = []
    let cm = Math.round(meters * 100)
    while (cm > 0 && Number.isSafeInteger(cm)) {
      next.onlineQueue.push({
        account: account.id,
        id: crypto.randomUUID(),
        week: monday(new Date(started)),
        cm: Math.min(cm, 100000000),
      })
      cm -= 100000000
    }
  }
  function schedule(delay) {
    clearTimeout(timer)
    if (!active()) return
    const race = data?.race?.state
    timer = setTimeout(
      () => act('sync').catch(() => {}),
      delay ??
        (error
          ? 12000
          : race === 'live' || race === 'asked'
            ? 900
            : ui.open() || run()
              ? 3500
              : document.hidden
                ? 60000
                : 20000),
    )
  }
  function live() {
    const r = data?.race
    if (!active() || !r || ui.demo() || (r.state === 'done' && now() - r.starts > 90000)) return
    const host = r.host === data.id
    const other = data.friends.find((f) => f.id === (host ? r.guest : r.host))
    if (!other) return
    const t = now() - r.starts
    const saved = host ? r.x : r.y,
      rival = host ? r.y : r.x
    const own =
      r.state === 'live' && anchor?.run === run() && run()
        ? raceSample(run(), anchor.startAt, now(), r.starts).cm
        : saved
    const gap = (own - rival) / 100
    const label =
      r.state === 'asked'
        ? host
          ? 'Anfrage gesendet'
          : 'Duell annehmen · F8'
        : r.state === 'done'
          ? gap === 0
            ? 'Gleichstand'
            : gap > 0
              ? 'Gewonnen!'
              : 'Zweiter Platz'
          : t < 0
            ? 'Start in ' + Math.ceil(-t / 1000) + ' s'
            : t >= 60000
              ? 'Zieleinlauf …'
              : Math.ceil((60000 - t) / 1000) + ' s übrig'
    return {
      name: other.card.player,
      style: other.card.style,
      label,
      gap,
      own,
      rival,
      host,
      state: r.state,
      stale: performance.now() - lastSeen > 5500,
    }
  }
  async function collect(d) {
    const c = ui.city(),
      p = d.receipt
    if (!p || !goods[p.give] || !ui.writable()) return
    if (c.lastOnlineReceipt !== p.id) {
      c.stock[goods[p.give]] += 5
      c.lastOnlineReceipt = p.id
    }
    await ui.commit()
    receipt = p.id
  }
  function prepare(cmd, args) {
    const c = ui.city(),
      packet = {}
    if (cmd === 'join' || cmd === 'recover') {
      if (!pending || pending.cmd !== cmd || (cmd === 'recover' && args.recovery !== pending.recovery)) {
        pending = { cmd, token: secret(), recovery: cmd === 'recover' ? args.recovery : secret() }
        localStorage.setItem(key + '.pending', JSON.stringify(pending))
      }
      return { ...args, recovery: pending.recovery, card: cardFor(c, profile) }
    }
    if (cmd !== 'sync') return args
    if (account.enabled && !ui.demo()) {
      const card = cardFor(c, profile),
        encoded = JSON.stringify(card)
      if (encoded !== lastCard) packet.card = card
      packet.visible = account.visible
      packet.running = !!run() && ui.running()
      packet.events = batch(c, account.id)
      if (receipt) packet.ack = receipt
    }
    const r = data?.race
    if (r?.state === 'live') {
      packet.race = r.id
      if (!account.enabled || !account.visible || !run() || anchor?.run !== run()) packet.stop = true
      else Object.assign(packet, raceSample(run(), anchor.startAt, now(), r.starts))
    }
    return packet
  }
  async function exec(cmd, args) {
    clearTimeout(timer)
    if (cmd === 'sync' && (!account?.id || invalid || (!account.enabled && !args.pause))) return
    if (cmd === 'sync' && ui.demo()) {
      schedule(15000)
      return
    }
    if (cmd === 'take' && receipt) await exec('sync', {})
    const packet = prepare(cmd, args)
    const start = performance.now()
    const joining = cmd === 'join' || cmd === 'recover'
    const d = await request(joining ? pending.token : account.token, cmd, packet)
    if (cmd === 'delete') {
      forget()
      return
    }
    lastSeen = performance.now()
    offset = d.now - (lastSeen + start) / 2
    if (joining) {
      account = { id: d.id, token: pending.token, recovery: pending.recovery, enabled: true, visible: false }
      invalid = false
      persist()
      pending = null
      localStorage.removeItem(key + '.pending')
    }
    if (packet.card) lastCard = JSON.stringify(packet.card)
    if (packet.events?.length && ui.writable()) {
      const ids = new Set(packet.events.map((e) => e.id))
      const c = ui.city()
      c.onlineQueue = c.onlineQueue?.filter((e) => !ids.has(e.id)) ?? []
      ui.save()
    }
    if (!d.receipt) receipt = null
    d.friends = d.friends.filter((f) => {
      try {
        validateCard(f.card)
        return !f.card.ghost
      } catch {
        return false
      }
    })
    const r = d.race
    if (r?.state === 'live' && anchor?.id !== r.id) {
      const current = run()
      anchor = current && {
        id: r.id,
        run: current,
        startAt: current.elapsed + r.starts - now(),
      }
    }
    if (r?.state === 'asked' && r.guest === d.id && data?.race?.id !== r.id)
      ui.notice('Live-Duell am Bahnhof · F8', 6500)
    if (r?.state === 'done' && data?.race?.state === 'live')
      ui.celebrate(
        'Zieleinlauf · ' +
          (r.x === r.y ? 'Gleichstand' : r.x > r.y === (r.host === d.id) ? 'Gewonnen!' : 'Zweiter Platz'),
      )
    if (d.mail[0]?.recipient === d.id && data && d.mail[0].id !== data.mail[0]?.id)
      ui.notice('Neue Post im Bahnhof · F8', 5500)
    data = d
    error = ''
    await collect(d)
    return d
  }
  function act(cmd, args = {}) {
    const task = chain
      .then(() => exec(cmd, args))
      .catch((e) => {
        if (e.reason === 'device' && account && cmd !== 'recover') {
          invalid = true
          account.enabled = false
          persist()
        }
        error = e.reason ? e.message : 'Verbindung unterbrochen. Du kannst lokal weiterspielen.'
        throw Error(error)
      })
      .finally(() => {
        schedule()
        update()
      })
    chain = task.catch(() => {})
    return task
  }
  function forget() {
    clearTimeout(timer)
    account = data = anchor = receipt = undefined
    lastCard = error = ''
    invalid = false
    localStorage.removeItem(key)
    pending = null
    localStorage.removeItem(key + '.pending')
  }
  function toggle(field) {
    account[field] = !account[field]
    persist()
    return act('sync', { pause: true })
  }
  return {
    get account() {
      return account
    },
    get pending() {
      return pending?.cmd
    },
    get invalid() {
      return invalid
    },
    get data() {
      return data
    },
    get error() {
      return error
    },
    forget,
    act,
    live,
    toggle,
    enqueue,
    refresh: () => schedule(30),
    saved() {
      delete account.recovery
      persist()
    },
    start() {
      schedule(50)
      document.addEventListener('visibilitychange', () => schedule(50))
    },
  }
}
