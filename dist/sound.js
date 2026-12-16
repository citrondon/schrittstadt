let audio
let enabled = false
let beat = 0
let nextNote = 0
let nextStep = 0
let nextNature = 0
let rain
const melody = [
  76, 0, 71, 0, 69, 71, 0, 64, 67, 0, 71, 0, 74, 0, 0, 0, 72, 0, 67, 69, 0, 64, 0, 67, 69, 0, 64, 0, 62, 0, 0,
  0,
]

function note(pitch, length, gain = 0.035, delay = 0, shape = 'sine') {
  if (!enabled) return
  const oscillator = audio.createOscillator()
  const envelope = audio.createGain()
  const at = audio.currentTime + delay
  oscillator.type = shape
  oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
  envelope.gain.setValueAtTime(0, at)
  envelope.gain.linearRampToValueAtTime(gain, at + 0.013)
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + length)
  oscillator.connect(envelope).connect(audio.destination)
  oscillator.start(at)
  oscillator.stop(at + length)
}
export function toggleSound() {
  audio ??= new AudioContext()
  enabled = !enabled
  if (enabled) {
    audio.resume()
    note(76, 0.5)
    note(83, 0.7, 0.04, 0.14)
  } else audio.suspend()
  return enabled
}
export function chime(cheer = false) {
  const chord = cheer ? [67, 71, 74, 79, 83] : [76, 79, 83]
  chord.forEach((value, i) => note(value, 0.48, 0.045, i * 0.11, 'triangle'))
  if (cheer) {
    for (let i = 0; i < 10; i++) note(76 + (i % 4), 0.21, 0.019, 0.13 * i)
  }
}
function weatherSound(climate) {
  const wet = climate.weather === 2 || climate.weather === 3
  if (wet && !rain) {
    const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.032
    rain = audio.createBufferSource()
    rain.buffer = noise
    rain.loop = true
    const filter = audio.createBiquadFilter()
    filter.frequency.value = 2700
    rain.connect(filter).connect(audio.destination)
    rain.start()
  } else if (!wet && rain) {
    rain.stop()
    rain = null
  }
  if (audio.currentTime < nextNature) return
  nextNature = audio.currentTime + 5 + Math.random() * 5
  if (climate.weather === 3) note(30, 2, 0.07, 0, 'triangle')
  else if (climate.phase < 3) {
    note(95, 0.14, 0.012)
    note(99, 0.22, 0.012, 0.14)
    note(97, 0.2, 0.01, 0.3)
  } else if (climate.phase >= 5) note(103, 0.08, 0.008)
}
let rhythm = 0.365
export function ambient(speed, climate, region, cadence, boss) {
  if (!enabled) return
  weatherSound(climate)
  if (!speed) return
  if (audio.currentTime >= nextNote) {
    const shift =
      (boss >= 0 ? [-5, 3, -7, 4, -9, 6, -3, 8][boss] : 0) + [0, -5, 2, -2, 5, -7, -3, 7, -4, 4, 9][region]
    if (beat % 8 === 0) note([52, 55, 48, 50][beat / 8] + shift, 2.7, 0.044, 0, 'triangle')
    const pitch = melody[(beat * (region * 2 + 1)) % melody.length]
    if (pitch) note(pitch + shift, 1, 0.032, 0, region % 2 ? 'triangle' : 'sine')
    if (beat === 15) note(95, 0.14, 0.012, 0.2)
    beat = (beat + 1) % melody.length
    const normal = [0.365, 0.43, 0.48, 0.31, 0.29, 0.45, 0.24, 0.39, 0.56, 0.34, 0.28][region]
    rhythm += ((cadence ? Math.max(0.18, Math.min(0.55, 30 / cadence)) : normal) - rhythm) * 0.25
    if (boss >= 0 && beat % 4 === 0) note(43 + boss, 0.25, 0.04, 0, 'triangle')
    nextNote = audio.currentTime + rhythm
  }
  if (audio.currentTime >= nextStep) {
    note(39, 0.075, 0.026, 0, 'triangle')
    nextStep = audio.currentTime + 1 / (0.9 + speed * 0.28)
  }
}
