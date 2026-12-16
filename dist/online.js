import { network, goods, phaseFor, milestones } from './network.js'
import { esc } from './profiles.js'
import { bridge } from './bridge.js'
const el = (id) => document.getElementById(id)
const dist = (cm) =>
  cm < 100000
    ? (cm / 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' m'
    : (cm / 100000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' km'
const labels = ['Am Fluss', 'Fundamente', 'Pfeiler', 'Gleise', 'Festzug']
const status = { run: 'Läuft gerade', here: 'Online', away: 'Offline oder unsichtbar' }
const picture =
  '<canvas id="bridge9" width="320" height="100" aria-label="Die Freundschaftsbrücke zwischen euren Städten"></canvas>'
const ticket = (html) => '<div class="ticket8">' + html + '</div>'
const meter = (v, max) => '<progress value="' + Math.min(v, max) + '" max="' + max + '"></progress>'
const grouped = (code) => code.match(/.{1,4}/g).join('-')
const input = () => el('code9').value.trim().replace(/[\s-]/g, '')
const line = (text, actions = '') => '<div class="line9"><span>' + text + '</span>' + actions + '</div>'
const grid = (buttons) => '<div class="grid9">' + buttons + '</div>'
export function online(ui, profile) {
  const open = () => el('dialog').open && !!el('online9')
  let repaint,
    stamp,
    loading = false,
    callbacks = []
  const net = network({ ...ui, open }, profile, () => {
    if (!open() || loading || el('pinPanel').open) return
    if (el('error9')) el('error9').textContent = net.error
    const next = signature()
    if (repaint && stamp !== next) {
      const y = el('dialog').scrollTop
      const position = [...el('content').querySelectorAll('button')].indexOf(document.activeElement)
      repaint()
      el('content').querySelectorAll('button')[position]?.focus({ preventScroll: true })
      el('dialog').scrollTop = y
    }
  })
  function signature() {
    const d = net.data
    return JSON.stringify([
      net.account?.id,
      net.account?.enabled,
      d?.friends,
      d?.race?.state,
      d?.race?.id,
      d?.stock,
      d?.score,
      d?.mail,
      d?.claimed,
    ])
  }
  function button(label, fn) {
    const id = callbacks.push(fn) - 1
    return '<button data-online="' + id + '">' + esc(label) + '</button>'
  }
  function page(title, body, actions = [], refresh) {
    const handlers = callbacks
    callbacks = []
    ui.show(title, '<div id="online9">' + body + '<p id="error9" role="status"></p></div>', actions)
    el('dialog').classList.add('friends', 'online')
    const previous = actions.find((action) => action.back)
    if (previous) ui.parent(previous.back)
    el('online9').onclick = (e) => {
      const b = e.target.closest('button[data-online]')
      if (b && !loading) handlers[Number(b.dataset.online)]()
    }
    stamp = signature()
    repaint = refresh
  }
  // Keep the header and the explicit return button on the same path.
  function returnTo(fn, label = 'Zurück', style = 'secondary') {
    return Object.assign([label, ui.previous, style], { back: fn })
  }
  const back = returnTo(home, 'Zurück zu Freunden')
  async function perform(task, done = home) {
    if (loading) return
    loading = true
    const panel = el('online9')
    const buttons = el('content').querySelectorAll('button')
    buttons.forEach((b) => (b.disabled = true))
    el('error9').textContent = 'Verbinde …'
    try {
      const d = await task()
      if (open() && panel.isConnected) done(d)
    } catch (e) {
      if (open() && panel.isConnected) el('error9').textContent = e.message
    } finally {
      loading = false
      buttons.forEach((b) => (b.disabled = false))
    }
  }
  const action =
    (cmd, args = {}, done = home) =>
    () =>
      perform(() => net.act(cmd, args), done)
  function setup(recover = false, link = false, previous = home) {
    const hint = link
      ? 'Ein Freundescode verbindet eure Städte. Jeder Code funktioniert einmal.'
      : 'Du teilst deine Stadtkarte mit Namen, Gestaltung, Tieren und Gebäuden sowie Wochen- und Gesamtstrecke ab jetzt. Freunde sehen auch Duelle und gemeinsame Post. Dein Status ist zunächst verborgen.'
    page(
      recover ? 'Zugang wiederherstellen' : link ? 'Freund hinzufügen' : 'Online-Freunde',
      (link ? '' : picture) +
        '<div class="friendsForm"><p>' +
        hint +
        '</p>' +
        (!link
          ? '<p>Gespeichert bei Supabase in Frankfurt. Puls, Gewicht, Schritte und Trainingsverlauf bleiben auf deinem PC. Du kannst jederzeit pausieren oder dein Online-Profil löschen.</p>'
          : '') +
        (recover
          ? '<p>Das bisherige Gerät wird abgemeldet. Diese lokale Stadt ersetzt deine geteilte Karte. Für den lokalen Spielstand brauchst du deine eigene Sicherung.</p>'
          : '') +
        '<label>' +
        (recover
          ? 'Privater Wiederherstellungsschlüssel'
          : link
            ? 'Freundescode'
            : 'Freundescode oder Startcode') +
        '<input id="code9" type="' +
        (recover ? 'password' : 'text') +
        '" autocomplete="off" spellcheck="false" maxlength="96" placeholder="' +
        (recover ? '64 Zeichen' : 'XXXX-XXXX-XXXX-XXXX') +
        '"></label></div>',
      [
        [
          recover ? 'Zugang wiederherstellen' : link ? 'Freund hinzufügen' : 'Online aktivieren',
          () => {
            const v = input()
            if (!(recover ? /^[a-f0-9]{64}$/i : /^[a-f0-9]{16}$/i).test(v)) {
              el('error9').textContent =
                'Bitte gib den vollständigen ' + (recover ? 'Schlüssel' : 'Code') + ' ein.'
              return
            }
            action(
              recover ? 'recover' : link ? 'link' : 'join',
              recover ? { recovery: v.toLowerCase() } : { code: v.toUpperCase() },
            )()
          },
          'primary',
        ],
        ...(!link && !recover ? [['Ich habe einen Wiederherstellungsschlüssel', () => setup(true)]] : []),
        link ? returnTo(previous) : recover ? returnTo(() => setup()) : ['Zum Bahnhof', ui.station],
      ],
    )
    ui.guard(() => !!el('code9')?.value)
    if (!link) bridge(el('bridge9'), 3)
  }
  function keep() {
    const code = grouped(net.account.recovery)
    page(
      'Dein privater Schlüssel',
      ticket('<strong>Nur für dich</strong><p><code>' + code + '</code></p>') +
        '<p>Sichere diesen Schlüssel an einem privaten Ort. Wer ihn hat, kann dein Online-Profil übernehmen. Zum Einladen gibt es einen eigenen Freundescode.</p><p>Er stellt Freunde, Lager und Ergebnisse wieder her. Sichere deinen lokalen Spielstand separat.</p>',
      [
        [
          'Schlüssel herunterladen',
          () => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(new Blob([code + '\n'], { type: 'text/plain' }))
            a.download = 'Schrittstadt-Privat-' + profile.player.replace(/[^\p{L}\p{N}]/gu, '') + '.txt'
            a.click()
            setTimeout(() => URL.revokeObjectURL(a.href), 5000)
          },
          'primary',
        ],
        [
          'Schlüssel sicher abgelegt',
          () => {
            net.saved()
            home()
          },
        ],
      ],
    )
  }
  function invite(d, previous = home) {
    const code = grouped(d.invite)
    page(
      'Einladung für einen Freund',
      ticket('<strong>Freundescode</strong><p><code id="invite9">' + code + '</code></p>') +
        '<p>Einmal gültig für 48 Stunden. Ein neuer Code ersetzt den vorherigen. Dein Freund öffnet F8 → Online-Freunde und gibt diesen Code ein.</p>',
      [
        [
          'Code kopieren',
          async () => {
            try {
              await navigator.clipboard.writeText(code)
              el('error9').textContent = 'Kopiert'
            } catch {
              el('error9').textContent = 'Markiere den Code und kopiere ihn selbst.'
            }
          },
          'primary',
        ],
        returnTo(previous),
      ],
    )
  }
  function racePanel() {
    const r = net.data?.race,
      match = net.live()
    if (!match) return ''
    const id = r.id
    return (
      ticket(
        '<strong>Live · ' +
          esc(match.name) +
          '</strong><p>' +
          esc(match.label) +
          ' · ' +
          dist(match.own) +
          ' gegen ' +
          dist(match.rival) +
          '</p>',
      ) +
      (r.state === 'done'
        ? ''
        : grid(
            (r.state === 'asked' && !match.host
              ? button('Duell annehmen', action('accept', { id }, ui.close))
              : '') +
              (r.state === 'live' ? button('Zur Strecke', ui.close) : '') +
              button(
                r.state === 'live' || match.host ? 'Duell abbrechen' : 'Ablehnen',
                action('cancel', { id }),
              ),
          ))
    )
  }
  function home() {
    const a = net.account,
      d = net.data
    if (!a?.id) return setup(net.pending === 'recover')
    if (net.invalid) return setup(true)
    if (a.recovery) return keep()
    if (!a.enabled || !d) {
      page(
        'Online-Freunde',
        picture +
          '<p>' +
          esc(
            net.error ||
              (!a.enabled
                ? 'Synchronisierung pausiert. Lokal kannst du weiterspielen.'
                : 'Lade deinen Bahnhof …'),
          ) +
          '</p>',
        [
          [
            a.enabled ? 'Aktualisieren' : 'Online fortsetzen',
            a.enabled ? action('sync') : () => perform(() => net.toggle('enabled')),
            'primary',
          ],
          ['Zugang wiederherstellen', () => setup(true)],
          ['Zum Bahnhof', ui.station],
        ],
        home,
      )
      bridge(el('bridge9'), 0)
      if (a.enabled && !net.error) net.refresh()
      return
    }
    const first = d.friends.slice().sort((a, b) => b.bridge - a.bridge)[0]
    const phase = phaseFor(first?.bridge || 0)
    const roster = d.friends
      .map((f) =>
        line(
          '<b>' +
            esc(f.card.player) +
            '</b> · ' +
            esc(f.card.town) +
            '<small>' +
            status[f.status] +
            ' · ' +
            dist(f.score) +
            ' diese Woche</small>',
          button('Zur Stadt', () => friend(f.id)),
        ),
      )
      .join('')
    const unread = d.mail.filter((m) => m.state === 'open' && m.recipient === d.id).length
    page(
      'Online-Freunde',
      picture +
        racePanel() +
        (first
          ? line(
              '<b>' +
                esc(profile.player) +
                '</b> · ' +
                dist(d.score) +
                ' diese Woche<small>' +
                (a.visible ? 'Status sichtbar' : 'Status verborgen') +
                ' · ' +
                dist(d.total) +
                ' insgesamt</small>',
            ) + roster
          : ticket(
              '<strong>Der erste Zug wartet</strong><p>Erstelle einen Freundescode und gib ihn deinem Freund. Sobald er ihn eingibt, taucht seine Stadt hier auf.</p>',
            )) +
        grid(
          button('Code erstellen', action('invite', {}, invite)) +
            button('Code eingeben', () => setup(false, true)) +
            button('Post & Lager' + (unread ? ' (' + unread + ')' : ''), mail) +
            button('Wochenexpedition', weekly) +
            button('Privatsphäre', settings) +
            button('Aktualisieren', action('sync')),
        ),
      [['Zum Bahnhof', ui.station]],
      home,
    )
    bridge(el('bridge9'), phase)
    el('error9').textContent = net.error
  }
  function settings(previous = home) {
    const a = net.account
    page(
      'Privatsphäre',
      '<p>Mit sichtbarem Status sehen Freunde, ob du online bist oder läufst. Bei einem Duell teilt ihr 60 Sekunden lang eure relative Strecke. Der Status verschwindet nach spätestens 45 Sekunden ohne Kontakt.</p><p>Beim Pausieren bleibt deine letzte geteilte Karte sichtbar. Pausierte Runden bleiben lokal. Löschen entfernt Online-Profil, Freundschaften und Online-Fortschritt. Deine Stadt auf dem PC bleibt erhalten.</p>',
      [
        [
          a.visible ? 'Status verbergen' : 'Status zeigen & Duelle erlauben',
          () => perform(() => net.toggle('visible')),
          'primary',
        ],
        ['Synchronisierung pausieren', () => perform(() => net.toggle('enabled'))],
        [
          'Online-Profil löschen …',
          () =>
            page(
              'Online-Profil löschen?',
              '<p>Das lässt sich nicht rückgängig machen. Auch dein privater Schlüssel verfällt.</p>',
              [
                returnTo(() => settings(previous), 'Abbrechen', 'primary'),
                ['Endgültig löschen', action('delete')],
              ],
            ),
        ],
        returnTo(previous),
      ],
    )
  }
  function friend(id, previous = home) {
    const f = net.data.friends.find((p) => p.id === id)
    if (!f) return home()
    const stage = phaseFor(f.bridge),
      goal = milestones[stage] || 100000
    const duel = net.account.visible && ui.running() && f.status === 'run'
    page(
      f.card.town,
      picture +
        ticket(
          '<strong>Freundschaftsbrücke · ' +
            labels[stage] +
            '</strong>' +
            meter(f.bridge, goal * 100) +
            '<p>' +
            dist(f.bridge) +
            ' gemeinsam · ' +
            (stage === 4
              ? 'Festzug freigeschaltet!'
              : 'Bei ' + goal / 1000 + ' km folgen ' + labels[stage + 1]) +
            '.</p>',
        ) +
        line(
          '<b>' +
            esc(f.card.player) +
            '</b> · ' +
            status[f.status] +
            '<small>' +
            dist(f.total) +
            ' seit dem Beitritt</small>',
        ) +
        line('Siege · Remis · Niederlagen', '<b>' + f.record.join(' · ') + '</b>') +
        racePanel() +
        grid(
          button('Stadt besuchen', () => ui.visit(f.card, () => friend(id, previous))) +
            button('Geschenk & Tausch', () => compose(f, () => friend(id, previous))) +
            (duel
              ? button('60 s herausfordern', () =>
                  perform(async () => {
                    await net.act('sync')
                    return net.act('challenge', { peer: id })
                  }),
                )
              : button('Live-Duell einrichten', () => settings(() => friend(id, previous)))) +
            button('Freund entfernen', () =>
              page(
                'Freund entfernen?',
                '<p>Eure Brücke, Post und Duelle werden gelöscht. Offene Angebote gehen zurück ins Lager.</p>',
                [
                  returnTo(() => friend(id, previous), 'Abbrechen', 'primary'),
                  ['Freundschaft beenden', action('unlink', { peer: id })],
                ],
              ),
            ),
        ) +
        (duel
          ? ''
          : '<p>Für ein Duell startet ihr beide eine Runde und macht euren Status unter Privatsphäre sichtbar.</p>'),
      [previous === home ? back : returnTo(previous)],
      () => friend(id, previous),
    )
    bridge(el('bridge9'), stage)
  }
  function weekly() {
    const d = net.data
    const rows = [{ card: profile, score: d.score, id: d.id }, ...d.friends].sort((a, b) => b.score - a.score)
    const sum = rows.reduce((s, p) => s + p.score, 0)
    page(
      'Wochenexpedition',
      ticket(
        '<strong>Zum Leuchtturm</strong>' +
          meter(sum, 2500000) +
          '<p>' +
          dist(sum) +
          ' von 25 km · ' +
          rows.length +
          ' im Team</p>',
      ) +
        '<p>Deine Strecke und die deiner direkten Freunde zählen. Ab 25 km gibt es je eine Kiste Holz, Stein und Nahrung. Montags um 0 Uhr in Berlin beginnt die nächste Tour.</p>' +
        rows
          .map((f, i) =>
            line(
              i + 1 + '. ' + esc(f.card.player) + (f.id === d.id ? ' · Du' : ''),
              '<b>' + dist(f.score) + '</b>',
            ),
          )
          .join('') +
        (d.claimed ? '<p>Wochenbelohnung abgeholt</p>' : ''),
      [
        ...(sum >= 2500000 && !d.claimed ? [['Kisten abholen', action('claim', {}, weekly), 'primary']] : []),
        ...(ui.isRoute('weekly') ? [] : [back]),
      ],
      weekly,
    )
  }
  function warehouse() {
    return ticket(
      '<strong>Bahnhofslager</strong><p>' +
        net.data.stock.map((n, i) => n + ' × ' + goods[i + 1]).join(' · ') +
        '</p>',
    )
  }
  function compose(f, previous) {
    const choices = goods
      .slice(1)
      .map((g, i) => '<option value="' + (i + 1) + '">' + g + '</option>')
      .join('')
    page(
      'Post an ' + f.card.player,
      warehouse() +
        '<div class="friendsForm"><label>Eine Kiste senden<select id="give9">' +
        choices +
        '</select></label><label>Gewünschte Gegenleistung<select id="want9"><option value="0">Keine · verschenken</option>' +
        choices +
        '</select></label><p>Geschenke kommen direkt an. Beim Tausch bleibt deine Kiste reserviert, bis jemand das Angebot annimmt oder zurückzieht.</p></div>',
      [
        [
          'Abschicken',
          () => {
            const give = +el('give9').value,
              want = +el('want9').value
            if (give === want) {
              el('error9').textContent = 'Wähle zwei verschiedene Waren.'
              return
            }
            action('send', { peer: f.id, id: crypto.randomUUID(), give, want }, mail)()
          },
          'primary',
        ],
        returnTo(previous),
      ],
    )
  }
  function mail() {
    const d = net.data
    const boxes = d.stock
      .map((n, i) => (n ? button(goods[i + 1] + ' ausladen', action('take', { give: i + 1 }, mail)) : ''))
      .join('')
    page(
      'Post & Lager',
      warehouse() +
        '<p>Alle 500 m kommt eine neue Kiste an. Ausladen bringt 5 Einheiten in deine Stadt.</p>' +
        grid(boxes) +
        '<h3>Briefkasten</h3>' +
        (d.mail
          .map((m) => {
            const sent = m.sender === d.id,
              f = d.friends.find((p) => p.id === (sent ? m.recipient : m.sender))
            const state = {
              gift: 'Geschenk zugestellt',
              open: 'Angebot offen',
              accepted: 'Getauscht',
              returned: 'Zurück im Lager',
            }[m.state]
            const text =
              (sent ? 'An ' : 'Von ') +
              esc(f?.card.player) +
              ' · ' +
              goods[m.give] +
              (m.want ? ' gegen ' + goods[m.want] : '') +
              '<small>' +
              state +
              '</small>'
            const answer = (a) => action('reply', { id: m.id, answer: a }, mail)
            return line(
              text,
              m.state === 'open'
                ? (sent ? '' : button('Annehmen', answer('yes'))) +
                    button(sent ? 'Zurückziehen' : 'Ablehnen', answer('no'))
                : '',
            )
          })
          .join('') || '<p>Hier kommen Geschenke und Tauschangebote an.</p>'),
      ui.isRoute('mail') ? [] : [back],
      mail,
    )
  }
  const connected = () => !!(net.account?.enabled && !net.account.recovery && net.data && !net.invalid)
  function shortcut(target) {
    if (!connected()) return home()
    if (target === 'code') {
      page(
        'Freundescode',
        '<p>Verbinde zwei Städte mit einem einmaligen Code. Ein neuer Code ersetzt deinen bisherigen und ist 48 Stunden gültig.</p>',
        [
          ['Code erstellen', action('invite', {}, (d) => invite(d, () => shortcut(target))), 'primary'],
          ['Code eingeben', () => setup(false, true, () => shortcut(target))],
          ['Online-Freunde', ui.online],
        ],
      )
      return
    }
    const duel = target === 'duel'
    const cities = net.data.friends
    page(
      duel ? 'Live-Duell' : 'Freundschaftsbrücke',
      '<p>' +
        (cities.length
          ? duel
            ? 'Wähle eine Stadt. Für ein Duell müsst ihr beide laufen und euren Status freigeben.'
            : 'Wähle eine Stadt, um eure Strecke und den nächsten Brückenabschnitt zu sehen.'
          : 'Lade zuerst jemanden mit einem Freundescode ein.') +
        '</p>' +
        cities
          .map((f) =>
            line(
              esc(f.card.player) +
                ' · ' +
                esc(f.card.town) +
                '<small>' +
                (duel ? status[f.status] : dist(f.bridge) + ' gemeinsam') +
                '</small>',
              button('Zur Stadt', () => friend(f.id, () => shortcut(target))),
            ),
          )
          .join(''),
      [['Online-Freunde', ui.online]],
      () => shortcut(target),
    )
  }
  return {
    connected,
    start: net.start,
    enqueue: net.enqueue,
    live: net.live,
    refresh: net.refresh,
    home: (target) => {
      if (['code', 'duel', 'bridge'].includes(target)) shortcut(target)
      else if (target && connected()) {
        if (target === 'weekly') weekly()
        else mail()
      } else home()
      net.refresh()
    },
  }
}
