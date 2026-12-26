// Tüm süreler saniye. Uzun ve kısa bipler aynı AudioContext saatiyle sıralanır.
const patterns = {
  ram: [0.38, 0.38, 0.38],
  gpu: [0.38, 0.1, 0.1, 0.1],
  fault: [0.065, 0.065, 0.065],
  success: [0.12],
  'single-short': [0.12],
  'three-short': [0.12, 0.12, 0.12],
}

// PCM, 8 kHz, mono, tek sıfır örneği. Yalnızca eski iOS medya kanalını açar.
const silentWav = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA=='

function preparePlayback(target, context) {
  try {
    const nav = target.navigator ?? globalThis.navigator
    if (nav?.audioSession) {
      try {
        nav.audioSession.type = 'playback'
        if (nav.audioSession.type === 'playback') return
      } catch { /* Bazı WebView sürümleri özelliği salt okunur sunar. */ }
    }
    const ios = /iPhone|iPad|iPod/.test(nav?.userAgent) || (nav?.platform === 'MacIntel' && nav.maxTouchPoints > 1)
    if (!ios) return
  } catch { return }
  try {
    const Media = target.Audio ?? globalThis.Audio
    if (Media) new Media(silentWav).play()?.catch(() => {})
  } catch { /* HTML ses desteği Web Audio'dan bağımsızdır. */ }
  try {
    const silent = context.createBufferSource()
    silent.buffer = context.createBuffer(1, 1, context.sampleRate)
    silent.connect(context.destination)
    silent.onended = () => silent.disconnect()
    silent.start()
  } catch { /* Sessiz örnek desteklenmezse resume ile devam et. */ }
}

// Tanı metinlerinden bağımsız ses önceliği. GPU uyarısı sistemi durdurmaz.
export function postCode(result, installed = []) {
  if (result.beepPattern) return result.beepPattern
  if (result.noPower || !installed.includes('psu') || !installed.includes('power')) return 'noPower'
  if (!installed.includes('ram1') && !installed.includes('ram2')) return 'ram'
  if (!result.ok) return 'fault'
  return installed.includes('gpu') ? 'success' : 'gpu'
}

export function createSoundEngine(events, Context = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let context
  let master
  let noise
  let muted = false
  let running = false
  let fan = null
  let heatEnd = 0
  let generation = 0
  const voices = new Set()
  const target = events?.defaultView ?? events ?? globalThis
  const gestures = ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click']

  function listenForGesture() {
    if (context?.state === 'running' || context?.state === 'closed') return
    for (const event of gestures) {
      target.addEventListener?.(event, unlock, { once: true, capture: true, passive: true })
    }
  }

  // Montaj animasyonu bittiğinde ilk etkileşimin üzerinden zaman geçmiş olabilir.
  async function whenRunning(play) {
    if (!context || context.state === 'closed') return
    const current = generation
    if (context.state !== 'running') {
      try {
        await context.resume()
      } catch {
        listenForGesture()
        return
      }
    }
    // Beklerken iptal edilen POST yeni oturumda ses üretmemeli.
    if (current === generation && !muted && context.state === 'running') play()
  }

  function unlock() {
    if (context?.state === 'running') return
    try {
      if (!context) {
        context = new Context()
        preparePlayback(target, context)
        context.addEventListener?.('statechange', listenForGesture)
        master = context.createGain()
        master.gain.value = muted ? 0 : 1
        master.connect(context.destination)
        noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      whenRunning(() => { if (running) startFan() })
      // İlk istek beklemede kalırsa aynı türden sonraki hareketi de yakala.
      listenForGesture()
    } catch {
      // Tarayıcı ses başlatmayı reddederse montaj ve POST çalışmaya devam eder.
      context = null
      listenForGesture()
    }
  }
  if (Context) listenForGesture()

  function filteredNoise(frequency, loop = false) {
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = loop
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = frequency
    filter.Q.value = 0.6
    source.connect(filter)
    return { source, filter }
  }

  function play(source, output, delay, duration, volume, attack, hold) {
    const gain = context.createGain()
    const start = context.currentTime + delay
    const end = start + duration
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + attack)
    if (hold) gain.gain.setValueAtTime(volume, end - 0.012)
    gain.gain.exponentialRampToValueAtTime(0.00001, end)
    output.connect(gain).connect(master)
    voices.add(source)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    source.start(start)
    source.stop(end)
  }

  function tone(frequency, delay, duration, volume, hold = false) {
    const source = context.createOscillator()
    source.type = hold ? 'sine' : 'triangle'
    source.frequency.value = frequency
    play(source, source, delay, duration, volume, 0.004, hold)
  }

  function hiss(frequency, delay, duration, volume, attack) {
    const { source, filter } = filteredNoise(frequency)
    play(source, filter, delay, duration, volume, attack, false)
  }

  function effect(kind, delay = 0) {
    if (!context || muted) return
    return whenRunning(() => playEffect(kind, delay))
  }

  function playEffect(kind, delay) {
    switch (kind) {
      case 'shutdown':
        hiss(950, delay, 0.075, 0.24, 0.002)
        tone(95, delay, 0.125, 0.12)
        break
      case 'snap':
        hiss(3200, delay, 0.055, 0.21, 0.001)
        tone(235, delay + 0.008, 0.11, 0.105)
        hiss(1450, delay + 0.028, 0.065, 0.14, 0.002)
        break
      case 'paste':
        hiss(750, delay, 0.21, 0.12, 0.04)
        break
      case 'click':
        hiss(1900, delay, 0.065, 0.105, 0.002)
        tone(490, delay, 0.05, 0.033)
        break
      case 'warning':
        tone(235, delay, 0.13, 0.045, true)
        tone(186, delay + 0.18, 0.15, 0.045, true)
        break
      case 'slide':
        hiss(1050, delay, 0.53, 0.08, 0.14)
        break
    }
  }

  function startFan() {
    if (!context || muted || fan) return
    const now = context.currentTime
    if (heatEnd && heatEnd <= now) return
    const { source, filter } = filteredNoise(280, true)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, now)
    if (heatEnd) {
      filter.frequency.setValueAtTime(320, now)
      filter.frequency.exponentialRampToValueAtTime(3400, heatEnd)
      source.playbackRate.setValueAtTime(0.75, now)
      source.playbackRate.linearRampToValueAtTime(2.5, heatEnd)
      gain.gain.linearRampToValueAtTime(0.055, Math.min(now + 0.2, heatEnd))
      gain.gain.linearRampToValueAtTime(0.21, heatEnd)
    } else {
      gain.gain.linearRampToValueAtTime(0.043, now + 0.6)
    }
    filter.connect(gain).connect(master)
    source.onended = () => {
      if (fan?.source === source) fan = null
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    source.start()
    if (heatEnd) source.stop(heatEnd)
    fan = { source, gain }
  }

  function silence(duration) {
    generation++
    if (!context) return
    for (const source of voices) source.stop()
    voices.clear()
    if (!fan) return
    const { source, gain } = fan
    fan = null
    const now = context.currentTime
    const current = gain.gain.value
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(current, now)
    gain.gain.linearRampToValueAtTime(0, now + duration)
    // Kapanış sürerken sessize alınırsa azalan fan sesini de iptal et.
    voices.add(source)
    source.stop(now + duration)
  }

  function stop(duration = 0.1) {
    running = false
    if (heatEnd) duration = 0
    heatEnd = 0
    silence(duration)
  }

  function post(result, installed = []) {
    stop()
    const code = postCode(result, installed)
    if (code === 'none') return
    running = result.fansSpin ?? result.ok
    if (code === 'overheat-ramp') {
      running = true
      heatEnd = (context?.currentTime ?? 0) + (result.autoShutdownMs || 5000) / 1000
    }
    if (!context || muted) return
    return whenRunning(() => {
      if (code === 'noPower') return playEffect('click', 0)
      let delay = 0
      for (const length of patterns[code] ?? []) {
        tone(code === 'success' || result.beepPattern ? 1000 : 780, delay, length, 0.045, true)
        delay += length + (code === 'fault' ? 0.055 : 0.13)
      }
      if (!result.beepPattern && installed.includes('cooler') && !installed.includes('thermal_paste')) {
        playEffect('warning', delay)
      }
      if (running) startFan()
    })
  }

  function setMuted(value) {
    muted = Boolean(value)
    if (context) {
      master.gain.setValueAtTime(muted ? 0 : 1, context.currentTime)
      if (muted) silence(0)
      else if (running) whenRunning(startFan)
    }
    return muted
  }

  return { effect, post, stop, setMuted, isMuted: () => muted }
}
