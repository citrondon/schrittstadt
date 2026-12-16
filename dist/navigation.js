import { groups, byId, search, favorites, pinnable, lockReason } from './catalog.js'
import { panorama } from './menuArt.js'
import { esc } from './profiles.js'

const el = (id) => document.getElementById(id)
const group = (id) => groups.find((g) => g.id === id)
const category = (id) => 'category/' + id
const star = (id, on) =>
  '<button type="button" class="pin10" data-pin="' +
  id +
  '" aria-label="Favorit: ' +
  byId.get(id).label +
  '" aria-pressed="' +
  on +
  '" title="Favoriten bearbeiten">' +
  (on ? '★' : '☆') +
  '</button>'

export function navigation(ui, profile, routes) {
  const dialog = el('dialog'),
    content = el('content'),
    head = el('dialogHead'),
    back = el('back10')
  const storage = 'schrittstadt.favorites.10.' + profile.id
  let pins = favorites(),
    stack = [],
    parent = null,
    dirty = null,
    query = '',
    pinFocus
  try {
    pins = favorites(JSON.parse(localStorage.getItem(storage)))
  } catch {}
  const current = () => stack.at(-1)
  const state = () => ({ demo: ui.demo(), busy: ui.busy(), online: ui.connected() })
  function clear() {
    stack = []
    parent = dirty = null
    query = ''
    if (el('pinPanel').open) el('pinPanel').close()
  }
  function remember() {
    const frame = current()
    if (!frame) return
    frame.scroll = (el('results10') || dialog).scrollTop
    frame.focus = [...content.querySelectorAll('button,input,select,a')].indexOf(document.activeElement)
  }
  function restore(frame) {
    const target = content.querySelectorAll('button,input,select,a')[frame.focus]
    target?.focus({ preventScroll: true })
    const scroller = el('results10') || dialog
    scroller.scrollTop = frame.scroll || 0
  }
  function enter(id, render) {
    if (!dialog.open) clear()
    if (dirty && !dismiss()) return
    remember()
    const found = stack.findIndex((s) => s.id === id)
    if (found >= 0) stack.length = found
    stack.push({ id, render })
    render()
  }
  function dismiss() {
    if (dirty?.() && !confirm('Ungespeicherte Änderungen verwerfen?')) return false
    dirty = null
    return true
  }
  function close() {
    if (!dismiss()) return
    dialog.close()
  }
  function previous() {
    if (el('pinPanel').open) {
      hidePins()
      return
    }
    if (!dismiss()) return
    if (parent) {
      const fn = parent
      parent = null
      fn()
      return
    }
    if (stack.length < 2) {
      dialog.close()
      return
    }
    stack.pop()
    const frame = current()
    frame.render()
    restore(frame)
  }
  function decorate() {
    if (!dialog.open && stack.length > 1) clear()
    parent = dirty = null
    if (el('pinPanel').open) el('pinPanel').close()
    dialog.classList.remove('hub10', 'list10')
    back.hidden = stack.length < 2
    const id = current()?.id
    const entry = byId.get(id)
    el('path10').textContent = entry
      ? group(entry.group).title
      : id?.startsWith('category/')
        ? 'Spielmenü'
        : id === 'wizard'
          ? 'Pixel Watch'
          : ''
    el('currentPin').innerHTML = pinnable(id) ? star(id, pins.includes(id)) : ''
  }
  function setParent(fn) {
    parent = fn
    back.hidden = !fn && stack.length < 2
  }
  function label(id) {
    if (id === 'demo' && ui.demo()) return 'Demo verlassen'
    if (id === 'sound') return el('sound').ariaLabel
    if (id === 'screen') return document.fullscreenElement ? 'Vollbild verlassen' : 'Vollbild'
    return byId.get(id).label
  }
  function quick() {
    el('quick10').innerHTML = pins
      .map((id) => '<button data-go="' + id + '" title="' + label(id) + '">' + label(id) + '</button>')
      .join('')
  }
  function hidePins() {
    if (el('pinPanel').open) el('pinPanel').close()
    pinFocus?.focus({ preventScroll: true })
  }
  function choose(id, source) {
    const panel = el('pinPanel')
    pinFocus = source
    const active = pins.indexOf(id)
    panel.innerHTML =
      '<strong id="slotTitle">' +
      byId.get(id).label +
      '</strong><span>' +
      (active < 0 ? 'Welchen Platz ersetzen?' : 'Lieblingsplatz tauschen') +
      '</span>' +
      pins
        .map(
          (p, i) =>
            '<button data-slot="' +
            i +
            '" ' +
            (active === i ? 'disabled' : '') +
            '>' +
            (i + 1) +
            ' · ' +
            byId.get(p).label +
            '</button>',
        )
        .join('') +
      '<button data-cancel>Abbrechen</button>'
    panel.showModal()
    panel.querySelector('button:enabled').focus()
    panel.onclick = (e) => {
      const b = e.target.closest('button')
      if (!b) return
      if (b.hasAttribute('data-cancel')) return hidePins()
      const slot = +b.dataset.slot
      const next = [...pins]
      if (active >= 0) next[active] = pins[slot]
      next[slot] = id
      try {
        localStorage.setItem(storage, JSON.stringify(next))
      } catch {
        panel.querySelector('span').textContent = 'Speichern nicht möglich.'
        return
      }
      pins = next
      quick()
      hidePins()
      if (current()?.id === 'quick') {
        current().render()
        content.querySelectorAll('[data-pin]')[slot]?.focus()
      }
      for (const btn of dialog.querySelectorAll('[data-pin]')) {
        const on = pins.includes(btn.dataset.pin)
        btn.textContent = on ? '★' : '☆'
        btn.setAttribute('aria-pressed', String(on))
      }
      el('pinNote').textContent = label(id) + ' auf Platz ' + (slot + 1) + ' gespeichert'
    }
  }
  function row(e, withPath = false, quickList = false) {
    const reason = lockReason(e.id, state())
    return (
      '<div class="item10"><button data-go="' +
      e.id +
      '" ' +
      (reason ? 'disabled' : '') +
      '><strong>' +
      esc(
        !quickList && e.id === 'station'
          ? 'Freundschaftsbahnhof'
          : !quickList && e.id === 'Training'
            ? 'Gegner & Zieltempo'
            : label(e.id),
      ) +
      '</strong><small>' +
      (withPath ? group(e.group).title + ' · ' : '') +
      (reason || e.hint) +
      '</small></button>' +
      (pinnable(e.id) ? star(e.id, pins.includes(e.id)) : '') +
      '</div>'
    )
  }
  function list(g) {
    ui.show(
      g.title,
      '<div class="items10">' +
        g.items
          .filter((e) => e.id !== 'Demo-Labor' || ui.demo())
          .map((e) => row(e, false, current()?.id === 'quick'))
          .join('') +
        '</div>',
    )
    dialog.classList.add('list10')
  }
  function home() {
    ui.show(
      'Spielmenü',
      '<div class="find10"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15L21 21"/></svg><input id="find10" type="text" inputmode="search" autocomplete="off" aria-label="Im Spielmenü suchen" placeholder="Suchen, z. B. Puls oder Drache" maxlength="64"><button type="button" id="clear10" aria-label="Suche löschen" hidden>×</button></div>' +
        '<div id="results10"></div><div class="bottom10"><button data-go="help">Hilfe & Tasten</button>' +
        (!ui.busy() && !ui.demo() ? '<button data-go="quit">Spiel speichern & schließen</button>' : '') +
        '<button class="primary" data-return>Zur Strecke</button></div>',
    )
    dialog.classList.add('hub10')
    const input = el('find10'),
      results = el('results10')
    function update() {
      query = input.value
      results.scrollTop = 0
      el('clear10').hidden = !query
      results.className = query.trim() ? 'items10' : 'tiles10'
      if (query.trim()) {
        const hits = search(query, ui.demo())
        results.innerHTML =
          hits.map((e) => row(e, true)).join('') ||
          '<p class="empty10" role="status">Kein Treffer. Probiere „Uhr“, „Zug“ oder „Outfit“.</p>'
      } else {
        results.innerHTML = groups
          .map(
            (g) =>
              '<button class="tile10" data-group="' +
              g.id +
              '"><canvas aria-hidden="true" width="128" height="56"></canvas><span><strong>' +
              g.title +
              '</strong><small>' +
              g.hint +
              '</small></span></button>',
          )
          .join('')
        results.querySelectorAll('canvas').forEach((canvas, i) => panorama(canvas, i, ui.city()))
      }
    }
    input.value = query
    input.oninput = update
    input.onkeydown = (e) => {
      if (!e.isComposing && (e.key === 'Enter' || e.key === 'ArrowDown')) {
        e.preventDefault()
        const first = results.querySelector('button[data-go]:enabled,button[data-group]')
        if (e.key === 'Enter' && query.trim()) first?.click()
        else first?.focus()
      }
    }
    el('clear10').onclick = () => {
      input.value = ''
      update()
      input.focus()
    }
    update()
  }
  function go(id) {
    if (lockReason(id, state())) {
      ui.notice(lockReason(id, state()))
      return
    }
    if (id === 'quit' || id === 'demo') {
      routes[id]()
      return
    }
    if (id === 'sound' || id === 'screen') {
      const frame = current()
      remember()
      Promise.resolve(routes[id]()).then(() => {
        if (dialog.open && frame === current()) {
          frame.render()
          restore(frame)
        }
      })
      return
    }
    if (routes[id]) enter(id, routes[id])
    else ui.book(id)
  }
  function clicks(e) {
    const b = e.target.closest('button')
    if (!b) return
    const { pin, go: target, group: g } = b.dataset
    if (pin) choose(pin, b)
    else if (target) go(target)
    else if (g) enter(category(g), () => list(group(g)))
    else if (b.hasAttribute('data-return')) close()
  }
  el('pinPanel').addEventListener('cancel', (e) => {
    e.preventDefault()
    e.stopPropagation()
    hidePins()
  })
  el('quick10').onclick = clicks
  el('quickButton').onclick = () =>
    enter('quick', () => list({ title: 'Favoriten', items: pins.map((id) => byId.get(id)) }))
  dialog.addEventListener('click', clicks)
  back.onclick = previous
  head.querySelector('.close').onclick = close
  // Some browsers make repeated native cancel events non-cancelable.
  dialog.addEventListener('keydown', (e) => {
    if (!dialog.open || e.key !== 'Escape' || e.isComposing) return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat && !head.querySelector('.close').hidden) previous()
  })
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (!head.querySelector('.close').hidden) previous()
  })
  dialog.addEventListener('close', () => {
    if (!dialog.open) clear()
  })
  quick()
  return {
    enter,
    go,
    previous,
    close,
    clear,
    decorate,
    setParent,
    isRoute: (id) => current()?.id === id,
    guard: (fn) => {
      dirty = fn
    },
    menu: () => enter('menu', home),
  }
}
