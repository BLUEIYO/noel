// A winter waltz. Each bar holds the left hand's three notes followed by
// six eighth-note positions in the melody (zero lets the last note ring).
const score = [
  [48, 55, 64, 76, 0, 79, 0, 84, 0],
  [47, 55, 62, 83, 0, 79, 76, 74, 0],
  [45, 52, 60, 72, 0, 76, 0, 79, 81],
  [43, 50, 59, 79, 0, 0, 0, 74, 76],
  [41, 48, 57, 77, 0, 81, 0, 84, 0],
  [40, 48, 55, 83, 0, 79, 0, 76, 0],
  [38, 45, 53, 74, 0, 77, 81, 79, 77],
  [43, 50, 59, 74, 0, 0, 0, 0, 79],
  [48, 55, 64, 84, 0, 83, 0, 79, 0],
  [47, 55, 62, 86, 0, 83, 0, 79, 0],
  [45, 52, 60, 88, 0, 84, 83, 81, 0],
  [40, 47, 55, 79, 0, 0, 0, 76, 0],
  [41, 48, 57, 81, 0, 77, 0, 72, 0],
  [43, 48, 55, 79, 0, 76, 0, 72, 0],
  [43, 50, 59, 74, 0, 79, 0, 71, 0],
  [36, 43, 52, 72, 0, 0, 0, 0, 0],
]
const bells = [72, 74, 76, 79, 81, 84, 86, 88]
let ctx, keys, forest, player, wave, timer, noise
let music = false, ambient = false, track = '', failed = '', pending = false
let step = 0, next = 0, lastBell = -1

function gain(volume, target) {
  const node = ctx.createGain()
  node.gain.value = volume
  node.connect(target)
  return node
}

function fade(bus, volume) {
  bus.gain.setTargetAtTime(volume, ctx.currentTime, 0.075)
}

function init() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext
  if (!AudioEngine) return
  try {
    ctx = new AudioEngine()
  } catch {
    // Some embedded browsers allocate audio hardware only after a gesture.
    return
  }
  keys = gain(0, ctx.destination)
  forest = gain(0, ctx.destination)
  wave = ctx.createPeriodicWave(
    new Float32Array(7), new Float32Array([0, 1, .36, .17, .075, .04, .015])
  )
  // A quiet repeat on the piano only, so a muted layer stays silent.
  const delay = ctx.createDelay()
  delay.delayTime.value = .28
  delay.connect(gain(.14, keys))
  keys.echo = delay
  noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  wind()
  player = new Audio()
  player.loop = true
  player.volume = .52
  player.addEventListener('error', () => {
    if (player.src !== track || !player.error) return
    failed = track
    sync()
  })
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pageshow', sync)
  window.addEventListener('pagehide', pause)
}

function wind() {
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 460
  const air = gain(.23, forest)
  source.connect(low).connect(air)
  const gusts = ctx.createOscillator()
  gusts.frequency.value = .095
  gusts.connect(gain(.1, air.gain))
  gusts.connect(gain(170, low.frequency))
  source.start()
  gusts.start()
}

function crackle(time) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 800 + Math.random() * 2000
  const env = gain(.001, forest)
  env.gain.setValueAtTime(.001, time)
  env.gain.linearRampToValueAtTime(.016 + Math.random() * .055, time + .002)
  env.gain.exponentialRampToValueAtTime(.0001, time + .04 + .06 * Math.random())
  source.connect(filter).connect(env)
  source.start(time, Math.random() * 5, .12)
}

function tone(out, at, hz, volume, seconds, piano = false) {
  const osc = ctx.createOscillator()
  if (piano) osc.setPeriodicWave(wave)
  osc.frequency.value = hz
  const env = gain(0, out)
  if (out.echo) env.connect(out.echo)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(volume, at + (piano ? .012 : .005))
  env.gain.exponentialRampToValueAtTime(volume * .45, at + .14)
  env.gain.exponentialRampToValueAtTime(.00003, at + seconds)
  osc.connect(env)
  osc.start(at)
  osc.stop(at + seconds + .015)
}

function hz(note) {
  return 440 * 2 ** ((note - 69) / 12)
}

function tick() {
  if (ctx.state !== 'running') return
  const now = ctx.currentTime
  if (ambient && Math.random() < .29) {
    crackle(now)
    if (Math.random() < .3) crackle(now + .039)
  }
  if (!usePiano()) return
  if (next < now) next = now + .025
  if (next > now + .2) return
  const pos = step % 6
  const bar = score[Math.floor(step / 6)]
  if (pos % 2 === 0) {
    tone(keys, next, hz(bar[pos / 2]), pos ? .069 : .103, pos ? 2.4 : 3.9, true)
  }
  const note = bar[3 + pos]
  if (note) {
    const at = next + .014
    tone(keys, at, hz(note), pos ? .105 : .13, 2.9, true)
    tone(keys, at, hz(note) * 2.003, .024, 1.3)
    if (step % 24 === 0) tone(keys, at + .08, hz(note) * 3, .012, 2.3)
  }
  next += .418 + (pos % 2 ? -.01 : .01)
  step = (step + 1) % (6 * score.length)
}

function usePiano() {
  return music && (!track || track === failed)
}

function pause() {
  clearInterval(timer)
  timer = null
  player.pause()
  ctx.suspend().catch(() => {})
}

function sync() {
  if (!ctx || document.hidden || !(music || ambient)) {
    if (ctx) pause()
    return
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  fade(keys, usePiano() ? 1 : 0)
  fade(forest, ambient ? 1 : 0)
  if (timer == null) timer = setInterval(tick, 100)
  if (!music || usePiano()) {
    if (!player.paused) player.pause()
  } else if (player.paused && !pending) {
    if (player.src !== track) player.src = track
    pending = true
    Promise.resolve(player.play()).catch(() => {
      // Browser playback policy can require another direct user gesture.
    }).finally(() => {
      pending = false
      if (music && track && player.src !== track) sync()
    })
  }
}

function unlock() {
  if (!(music || ambient)) return
  if (!ctx) {
    init()
    sync()
  } else if (ctx.state !== 'running' || (music && !usePiano() && player.paused)) {
    sync()
  }
}

for (const event of ['pointerup', 'touchend', 'click', 'keydown']) {
  window.addEventListener(event, unlock, { capture: true, passive: true })
}

export function setSound(musicOn, ambientOn, customUrl = '') {
  music = Boolean(musicOn)
  ambient = Boolean(ambientOn)
  let url = ''
  if (customUrl) {
    try {
      const candidate = new URL(customUrl, location.href)
      if ((candidate.origin === location.origin || (location.origin === 'https://blueiyo.github.io' && candidate.origin === 'https://noel-snow-7mq26.peachydell28.chatgpt.site' && candidate.pathname === '/api/tree')) && /^https?:$/.test(candidate.protocol)) {
        url = candidate.href
      }
    } catch { /* Use the built-in music for invalid paths. */ }
  }
  if (url !== track) {
    player?.pause()
    failed = ''
    track = url
  }
  if (!ctx && (music || ambient)) init()
  sync()
}

export function ding(noteIndex = 0) {
  if (!ctx || !ambient || document.hidden) return
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  const now = ctx.currentTime
  if (now - lastBell < .045) return
  lastBell = now
  const root = hz(bells[Math.abs(noteIndex | 0) % bells.length])
  tone(forest, now, root, .093, 2.1)
  tone(forest, now, root * 2.01, .036, 1.3)
  tone(forest, now, root * 3.97, .014, .68)
}
