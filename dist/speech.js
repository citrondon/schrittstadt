export const foods = ['Sonnenblumenkerne', 'Apfelchips', 'Haselnüsse', 'Kürbiskerne']
export const hobbies = ['Sterne zählen', 'Schach', 'Aquaristik', 'Eisenbahnen', 'Gärtnern']
export const traits = ['Neugierig', 'Verfressen', 'Ehrgeizig', 'Verschlafen']
const lines = {
  start:
    'Meine Pfoten sind bereit!|Die Stadt gehört uns!|Heute entdecken wir was!|Ich hab Proviant!|Die Achse ist geölt!|Der Weg ruft!|Alle einsteigen!|Ein Schritt nach dem anderen.|Hallo, Abenteuer!|Auf ins Grüne!',
  end: 'Jetzt ein Bad in Kernen.|Meine Füße dampfen!|Das erzähle ich Emma.|Ab ins Tagebuch!|Die Stadt leuchtet.|Dein Sofa wartet schon.|Ich bin stolz auf uns.|Das war ein guter Tag.|Wir sind ein tolles Team.|Was für ein Ausblick!',
  rest: 'Kaffee? Für mich doppelt!|Sofa, ich komme!|Ich prüfe das Kissen.|Wie wär’s mit Tee?|Nur fünf Minütchen.|Wer hat meine Tasse?|Zeit zum Durchatmen.|Ich lüfte die Backen.|Kurze Pfotenpause.|Ich strecke mich mal.',
  away: 'Na endlich, Chef!|Schon drei Staffeln durch!|Ich hab die Zeitung aus.|Schön, dich zu sehen!|Dein Platz ist noch warm.|Ich hab Blumen gekauft.|Hast du mich vermisst?|Ich hab die Post geholt.|Hier ist viel passiert!|Komm, ich zeig dir was.',
  wet: 'Wo ist mein Schirm?|Pfützen voraus!|Die Enten feiern.|Alles riecht nach Regen.|Das Rad wird gewaschen.|Gummistiefeltag!|Mein Fell wird lockig.|Regen macht Musik.|Die Blumen trinken.|Ich seh einen Tropfen!',
  snow: 'Schneeball gefällig?|Kalte Pfoten!|Mein Schal ist fertig.|Alles glitzert.|Schlitten raus!|Winter im Schnurrbart.|Schneemann bauen?|Kakao für alle!|Schau, die Spuren!|Flocken zum Frühstück.',
  night:
    'Der Mond ist aus Käse.|Eulenzeit!|Leise, die Stadt schläft.|Ein Wunsch pro Stern!|Ich mag die Laternen.|Nachtzug in Sicht.|Das Licht tanzt.|Lass uns Sterne zählen.|Gute Nacht, Dorf.|Die Milchstraße ruft.',
  morning:
    'Morgen, Sonnenschein!|Gibts schon Brötchen?|Der Hahn ist spät dran.|Kaffee ist fertig!|Tau auf der Nase.|Frische Morgenluft!|Der Bäcker winkt.|Was für ein Morgen!|Noch vor dem Wecker!|Erste Runde, beste Runde.',
  win: 'Wir haben es geschafft!|Ein Hoch auf uns!|Konfetti für alle!|Wahnsinn, Chef!|Meine Ohren jubeln!|Das gibt eine Medaille.|Ich rufe den Bürgermeister!|Unser Tag!|Ganz großes Kino!|Ab in die Ruhmeshalle!',
  boss: 'Ich halte die Laterne!|Wir sind zu zweit.|Guck mal, wie groß!|Der will bestimmt spielen.|Plan B ist Kekse.|Nur Mut!|Was für ein Brummer!|Ich kenne eine Abkürzung.|Leise anschleichen!|Team Pfote ist da.',
  egg: 'Da klopft was!|Es wird kuschelig.|Ich habe ein Nest gebaut.|Das Ei wackelt!|Wer steckt da drin?|Ich brüte mit.|Ein neuer Freund?|Psst, es schläft.|Ich hör ein Piepsen.|Die Schale knistert.',
  curious:
    'Was funkelt da?|Ich sehe eine Spur!|Wo führt der Weg hin?|Was ist hinterm Berg?|Ich rieche ein Rätsel.|Da war ein Geräusch!|Zählen wir die Bäume?|Schau nach den Wolken.|Was glänzt im Gras?|Ich hab eine Idee!',
  hungry:
    'Kekse an Bord?|Meine Backen haben Platz.|Ein Kern geht noch.|Riechst du Zimt?|Ich träume von Äpfeln.|Kuchen in Sicht?|Wo ist die Brotdose?|Die Bäckerei ruft.|Zeit für einen Snack?|Krümel sind auch Essen!',
  eager:
    'Ich baue ein Kraftwerk.|Mein Rad schnurrt.|Der Dynamo brummt!|Genug Strom für zwei.|Bald bin ich Direktor!|Ich rechne in Nüssen.|Alle Räder drehen sich!|Wir schreiben Geschichte.|Die Werkstatt wartet!|Energie für die Stadt!',
  sleepy:
    'Ich bin fast wach.|Gähnen zählt auch.|Wo ist meine Decke?|Noch ein Augenblick.|Mein Bett hat Heimweh.|Ich war kurz im Traum.|So schön gemütlich.|Ein Kissen auf Rädern?|Ich döse im Takt.|Fast schon Feierabend!',
}
export function speech(c, t, mode) {
  const h = c.hamsters
  if (c.life && !mode && t % 3 === 0) {
    const mind = c.life.mind
    if (mind.last && t % 2) return 'Letztes Mal waren es ' + mind.last + ' m!'
    if (c.life.trip) return 'Noch ' + Math.ceil(c.life.trip.left) + ' m bis zur Insel!'
    if (mind.business.length)
      return 'Ich leite schon ' + mind.business.length + (mind.business.length === 1 ? ' Firma!' : ' Firmen!')
  }
  const list = lines[mode] || lines[['curious', 'hungry', 'eager', 'sleepy'][h.trait]]
  return list.split('|')[(Math.floor(t) + h.seed) % 10]
}
export function mood(s) {
  const { city: c, climate: k } = s
  return s.celebrate
    ? 'win'
    : s.paused
      ? 'rest'
      : c.hamsters.last && Date.now() - c.hamsters.last > 2 * 86400000 && !s.speed
        ? 'away'
        : c.adventures.active >= 0
          ? 'boss'
          : k.weather === 4
            ? 'snow'
            : [2, 3].includes(k.weather)
              ? 'wet'
              : k.phase >= 5
                ? 'night'
                : k.phase <= 2
                  ? 'morning'
                  : c.pets.eggs.length && c.pets.eggs[0].walk > 350
                    ? 'egg'
                    : ''
}
