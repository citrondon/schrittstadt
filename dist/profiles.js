import { options } from './city.js'
import { use, ctx } from './scenery.js'
import { walker } from './scene.js'
import { hamster } from './art.js'

export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const validName = (s) =>
  typeof s === 'string' && s === s.trim() && s.length > 0 && s.length <= 24 && !/[<>\p{C}]/u.test(s)
const key = 'schrittstadt.profiles.1'
export function profiles(storage) {
  // The original database and receiver remain in place, even on an interrupted upgrade.
  const data = JSON.parse(storage.getItem(key) || 'null') ?? {
    selected: 'default',
    list: [{ id: 'default', publicId: crypto.randomUUID(), player: 'Du', town: 'Schrittstadt' }],
  }
  const current = data.list.find((p) => p.id === data.selected)
  if (!current) throw Error('Profil fehlt')
  function persist() {
    storage.setItem(key, JSON.stringify(data))
  }
  persist()
  return {
    current,
    list: data.list,
    persist,
    select(id) {
      if (!data.list.some((p) => p.id === id)) throw Error('Unbekanntes Profil')
      data.selected = id
      persist()
    },
    add(player, town) {
      if (!validName(player) || !validName(town)) throw Error('Name ungültig')
      const profile = { id: crypto.randomUUID(), publicId: crypto.randomUUID(), player, town }
      data.list.push(profile)
      return profile.id
    },
    strideKey: current.id === 'default' ? 'stride' : 'stride.' + current.id,
  }
}

export function portrait(canvas, c, jacket = c.style.Jacke) {
  const prior = ctx,
    g = canvas.getContext('2d')
  use(g)
  g.clearRect(0, 0, canvas.width, canvas.height)
  walker(21, 46, 1, 1.5, false, false, { ...c.style, Jacke: jacket })
  hamster(68, 46, 1, { city: c, stridePhase: 1, speed: 0 })
  use(prior)
}

export function profilePanel(api, registry) {
  const c = api.city(),
    me = registry.current
  const get = (id) => document.getElementById(id)
  function edit(newProfile = false, then = home) {
    if (api.busy() && newProfile) return
    const nameField = (id, title, value) =>
      '<label>' +
      title +
      '<input autocomplete="off" id="' +
      id +
      '" maxlength="24" required value="' +
      esc(value) +
      '"></label>'
    api.show(
      newProfile ? 'Neues Profil' : 'Deine Spielfigur',
      '<form class="friendsForm" id="identity"><canvas id="portrait" width="100" height="51"></canvas>' +
        nameField('player', 'Spielername', newProfile ? '' : me.player) +
        nameField('town', 'Stadtname', newProfile ? '' : me.town) +
        (newProfile
          ? ''
          : nameField('petName', 'Hamster', c.name) +
            '<label>Jackenfarbe<select id="jacket">' +
            options.Jacke.map(
              (v, i) => '<option ' + (c.style.Jacke === i ? 'selected' : '') + '>' + v + '</option>',
            ).join('') +
            '</select></label>') +
        '<p role="status"></p><button class="action primary">' +
        (newProfile ? 'Anlegen und wechseln' : 'Speichern') +
        '</button></form>',
      [['Zurück', home]],
    )
    const preview = () => portrait(get('portrait'), c, get('jacket')?.selectedIndex ?? 0)
    if (get('jacket')) get('jacket').onchange = preview
    preview()
    get('identity').onsubmit = async (e) => {
      e.preventDefault()
      const [player, town, pet] = ['player', 'town', 'petName'].map((id) => get(id)?.value.trim())
      if (![player, town, ...(newProfile ? [] : [pet])].every(validName)) {
        e.target.querySelector('p').textContent = 'Bitte gib gültige Namen mit bis zu 24 Zeichen ein.'
        return
      }
      if (newProfile) return api.switchTo(registry.add(player, town))
      Object.assign(me, { player, town })
      c.name = pet
      c.style.Jacke = get('jacket').selectedIndex
      registry.persist()
      api.save()
      then()
    }
  }
  function home() {
    const busy = api.busy()
    api.show(
      'Spielerprofile',
      '<div class="friendsCard"><canvas id="portrait" width="100" height="51"></canvas><div><b>' +
        esc(me.player) +
        '</b><br>' +
        esc(me.town) +
        ' · ' +
        esc(c.name) +
        '</div></div>' +
        (busy
          ? '<p>Zum Wechseln erst die Runde und den Uhrenempfang beenden.</p>'
          : '<p>Jedes Profil hat eine eigene Stadt, Chronik und Uhr. Profile sind lokal auf diesem Browser gespeichert.</p>'),
      [
        ['Profil bearbeiten', () => edit(), 'primary'],
        ...(!busy
          ? [
              ...registry.list
                .filter((p) => p !== me)
                .map((p) => [p.player + ' · ' + p.town, () => api.switchTo(p.id)]),
              ['+ Neues Profil', () => edit(true)],
            ]
          : []),
        ['Zurück zum Spiel', () => get('dialog').close()],
      ],
    )
    portrait(get('portrait'), c)
  }
  return { home, edit }
}
