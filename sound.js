// All sounds are synthesized locally. No audio until a deliberate gesture.
const sound = (() => {
  let ctx, bus, noise, lastRip = 0
  const toggle = document.querySelector('#sound')
  function arm() {
    if (toggle.getAttribute('aria-pressed') === 'false' || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      bus = ctx.createGain()
      bus.gain.value = .48
      bus.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function envelope(node, peak, start, length) {
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(peak, start + Math.min(.01, length / 5))
    amp.gain.exponentialRampToValueAtTime(.0001, start + length)
    node.connect(amp).connect(bus)
  }
  function note(hz, peak = .14, length = .6, delay = 0) {
    if (!ctx) return
    const start = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    osc.frequency.value = hz
    envelope(osc, peak, start, length)
    osc.start(start)
    osc.stop(start + length)
  }
  function swish(hz, peak, length, delay = 0) {
    if (!ctx) return
    const start = ctx.currentTime + delay
    const src = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    src.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, start)
    filter.frequency.exponentialRampToValueAtTime(hz * .33, start + length)
    src.connect(filter)
    envelope(filter, peak, start, length)
    src.start(start, Math.random() * .2)
    src.stop(start + length)
  }
  function bells(notes) {
    notes.forEach((hz, n) => {
      note(hz, .17, 1.45, n * .073)
      note(hz * 2.01, .036, .56, n * .073)
    })
  }
  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-pressed') === 'false'
    toggle.setAttribute('aria-pressed', on)
    if (on) arm()
    if (ctx) bus.gain.setTargetAtTime(on ? .48 : 0, ctx.currentTime, .012)
    if (on) bells([659, 988])
  })
  return {
    arm,
    change() { swish(1950, .3, .26); note(622, .1, .24) },
    pick() { swish(2900, .23, .44); bells([330, 494]) },
    rip(amount) {
      if (performance.now() - lastRip < 22) return
      lastRip = performance.now()
      for (let i = 0; i < 6; i++) swish(2500 + Math.random() * 5800 + amount * 800, .35, .025 + Math.random() * .035, .008 * i)
      swish(880, .29, .08)
    },
    release() { swish(5200, .6, .31); note(125, .2, .32); bells([415, 622, 831]) },
    fan(i) { swish(3000, .35, .095, i * .046) },
    flip(i) { swish(2600, .29, .16); note([440, 554, 659, 831, 988][i], .12, .64) },
    gold() { swish(1400, .37, .68); bells([220, 330, 440, 659, 880, 1109, 1319]) }
  }
})()
