const $ = selector => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (n, min, max) => Math.max(min, Math.min(n, max))
const app = $('#app'), action = $('#action'), packs = $('#packs')
const sleeves = []
let selected = 0, target = 0, position = 0, focus = 0, pointer = null
let mx = 0, my = 0, tear = 0, direction = 1, flight = 0, drop = 0
const signed = n => n - series.length * Math.round(n / series.length)

function caption(title, hint, button) {
  $('#label').textContent = title
  $('#hint').textContent = hint
  $('#action span').textContent = button
  $('#speak').textContent = title + '，' + hint
}

function choose(i) {
  if (app.dataset.step !== 'pick') return
  const next = (i + series.length) % series.length
  if (next !== selected) sound.change()
  target += signed(next - selected)
  selected = next
  const pack = series[next]
  document.documentElement.style.setProperty('--tint', pack.tint)
  document.documentElement.style.setProperty('--hue', pack.hue + 'deg')
  sleeves.forEach(({ node, dot }, k) => {
    node.setAttribute('aria-pressed', k === next)
    dot.setAttribute('aria-pressed', k === next)
  })
  caption(pack.title, '每包 5 张角色卡，含 1 张特殊卡', '开启卡包')
}

function pick() {
  sound.pick()
  app.dataset.step = 'tear'
  $('#back').hidden = false
  for (const { node } of sleeves) node.disabled = true
  caption('撕开封口', '沿亮线向左或向右滑动', '一键拆开')
  if (document.activeElement === document.body || packs.contains(document.activeElement)) action.focus({ preventScroll: true })
}

function restart() {
  $('#shelf').hidden = false
  $('#deck').hidden = $('#back').hidden = true
  $('#deck').className = ''
  $('#deck').replaceChildren()
  app.dataset.step = 'pick'
  sizeSleeves()
  tear = flight = drop = 0
  pointer = null
  $('#seam').style.clipPath = ''
  sleeves.forEach(({ node }) => { node.disabled = false })
  choose(selected)
  action.disabled = false
  if (document.activeElement === document.body) action.focus({ preventScroll: true })
}

function sizeSleeves() {
  if (!sleeves.length || $('#shelf').hidden) return
  const w = Math.min(890, Math.ceil(sleeves[0].node.offsetWidth * Math.max(1.8, devicePixelRatio)))
  for (const { canvas } of sleeves) {
    if (canvas.width !== Math.round(w * 1.12)) {
      canvas.width = Math.round(w * 1.12)
      canvas.height = Math.round(w * 1.6 * 1.42)
    }
  }
}

async function setupShelf() {
  const images = series.map(pack => {
    const image = new Image()
    image.src = covers[pack.art]
    return image
  })
  await Promise.all(images.map(image => image.decode()))
  for (const [i, pack] of series.entries()) {
    const node = document.createElement('button')
    const canvas = document.createElement('canvas')
    node.className = 'pack'
    node.dataset.index = i
    node.setAttribute('aria-label', pack.title)
    node.append(canvas)
    packs.append(node)
    const dot = document.createElement('button')
    dot.setAttribute('aria-label', pack.title)
    $('#dots').append(dot)
    dot.onclick = () => choose(i)
    node.onclick = e => {
      if (e.detail === 0 && app.dataset.step === 'pick') i === selected ? pick() : choose(i)
    }
    const plate = printSleeve(images[i], pack)
    const sleeve = { node, canvas, dot, render: foilRenderer(canvas, plate) }
    canvas.addEventListener('webglcontextlost', e => e.preventDefault())
    canvas.addEventListener('webglcontextrestored', () => { sleeve.render = foilRenderer(canvas, plate) })
    sleeves.push(sleeve)
  }
  choose(0)
  sizeSleeves()
  requestAnimationFrame(frame)
  action.disabled = false
}

function drawSleeves(time, dt) {
  if ($('#shelf').hidden) return
  const choosing = app.dataset.step === 'pick'
  const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 94)
  const width = sleeves[0].node.offsetWidth
  const span = clamp(40 + innerWidth / width * 23, 76, 180)
  const drag = pointer && choosing ? clamp(pointer.dx / width, -1, 1) : 0
  position += (target - drag - position) * ease
  focus += ((choosing ? 0 : 1) - focus) * ease
  const clock = reduced.matches ? 0 : time / 1000
  sleeves.forEach(({ node, render }, i) => {
    const dist = signed(i - position)
    const depth = Math.min(1, Math.abs(dist))
    const main = i === selected
    const sway = Math.sin(clock * 1.4 + i * 2) * (1 - focus)
    const float = reduced.matches ? 0 : sway * 1.12
    const x = Math.sin(dist * Math.PI / 3) * span
    const scale = 1 - .22 * depth + (main ? .076 : -.16) * focus
    const tx = main && !reduced.matches ? (1 - focus) * mx : 0
    const ty = main && !reduced.matches ? (1 - focus) * my : 0
    node.style.zIndex = Math.round(100 - depth * 80)
    node.style.opacity = Math.min(1, (1.5 - Math.abs(dist)) * 3) * (main ? 1 : 1 - focus)
    node.style.filter = `brightness(${1 - .39 * depth}) saturate(${1 - .22 * depth}) blur(${depth * .42}px) drop-shadow(0 16px 19px #0204128f)`
    node.style.transform = `translate(${x}%,${float + 2 * depth + 210 * drop}%) scale(${scale}) rotateZ(${dist * 6.5 + drop * 12}deg) rotateY(${dist * 24 + tx * 10 + sway * 2.4}deg) rotateX(${-ty * 8}deg)`
    if (!main && focus > .99) return
    render(.23 * Math.sin(clock * 1.12 + i * 2) + tx * .82, ty * .76, main ? tear : 0, direction, flight)
  })
}

packs.onpointerdown = e => {
  if (pointer || e.button !== 0 || !sleeves.length || !['pick', 'tear'].includes(app.dataset.step)) return
  const which = e.target.closest('.pack')?.dataset.index
  pointer = { id: e.pointerId, start: e.clientX, dx: 0, which, from: tear }
  packs.setPointerCapture(e.pointerId)
}
packs.onpointermove = e => {
  const bounds = sleeves[selected]?.node.getBoundingClientRect()
  if (!bounds) return
  mx = clamp((e.clientX - bounds.left) / bounds.width - .5, -.64, .64)
  my = clamp((e.clientY - bounds.top) / bounds.height - .5, -.64, .64)
  if (pointer?.id !== e.pointerId) return
  pointer.dx = e.clientX - pointer.start
  if (app.dataset.step !== 'tear') return
  if (!pointer.from && !tear) direction = Math.sign(pointer.dx) || 1
  const next = clamp(pointer.from + Math.abs(pointer.dx) / bounds.width, tear, 1)
  if (next > tear) {
    tear = next
    sound.rip(tear)
    $('#seam').style.clipPath = direction > 0 ? `inset(-20px 0 -20px ${tear * 100}%)` : `inset(-20px ${tear * 100}% -20px 0)`
  }
}
packs.onpointerleave = () => { mx = my = 0 }
packs.onpointercancel = () => { pointer = null }
packs.onlostpointercapture = () => { pointer = null }
packs.onpointerup = e => {
  if (pointer?.id !== e.pointerId) return
  const { dx, which } = pointer
  pointer = null
  if (app.dataset.step === 'tear') {
    if (tear > .55) unseal()
    else if (tear > 0) $('#hint').textContent = '再滑一下，撕开剩下的封口'
  } else if (app.dataset.step === 'pick') {
    if (Math.abs(dx) > 34) choose(selected - Math.sign(dx))
    else if (which !== undefined && Math.abs(dx) < 12) Number(which) === selected ? pick() : choose(Number(which))
  }
}

// The same canvas holds the quiet lake dust and the short bursts at the seal.
const sky = $('#stars').getContext('2d')
let dust = [], sparks = []
function sizeSky() {
  const ratio = Math.min(devicePixelRatio, 2)
  sky.canvas.width = document.documentElement.clientWidth * ratio
  sky.canvas.height = document.documentElement.clientHeight * ratio
  sky.scale(ratio, ratio)
  dust = Array.from({ length: Math.min(135, innerWidth / 9) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: .4 + Math.random() ** 3 * 1.45, phase: Math.random() * Math.PI * 2
  }))
}
function burst(x, y, count) {
  if (reduced.matches) return
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * 2 * Math.PI, speed = .06 + Math.random() ** 2 * .54
    sparks.push({ x, y, vx: speed * Math.cos(theta), vy: speed * Math.sin(theta) - .1, life: 1, r: Math.random() * 3.2 + .55 })
  }
}
function drawSky(t, dt) {
  sky.clearRect(0, 0, sky.canvas.width, sky.canvas.height)
  if (!reduced.matches) {
    for (const dot of dust) {
      dot.y -= .005 * dot.r * dt
      if (dot.y < 0) dot.y = innerHeight
      sky.globalAlpha = .34 + .28 * Math.cos(t * .0015 + dot.phase)
      sky.fillStyle = dot.phase > 3.6 ? '#a4eae5' : '#ffe4a1'
      sky.beginPath()
      sky.arc(dot.x + Math.cos(t * .00086 + dot.phase) * 9, dot.y, dot.r, 0, 2 * Math.PI)
      sky.fill()
    }
  }
  for (const s of sparks) {
    s.life -= dt / 1000
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.vy += dt * .00035
    sky.globalAlpha = Math.max(0, s.life)
    sky.fillStyle = '#ffefb7'
    sky.fillRect(s.x - s.r, s.y - .7, 2 * s.r, 1.4)
    sky.fillRect(s.x - .7, s.y - s.r * 1.6, 1.4, 3.2 * s.r)
  }
  if (sparks.length) sparks = sparks.filter(s => s.life > 0)
}
let last = 0
function frame(time) {
  requestAnimationFrame(frame)
  if (time - last < 15) return
  const dt = Math.min(64, time - last)
  last = time
  if ($('#info').open || ($('#book').open && !$('#viewer').open)) return
  if (!$('#viewer').open) drawSleeves(time, dt)
  drawSky(time, dt)
  if ($('#viewer').open) gallery.halo(time)
}
window.addEventListener('resize', () => {
  sizeSky()
  sizeSleeves()
})
$('#prev').onclick = () => choose(selected - 1)
$('#next').onclick = () => choose(selected + 1)
$('#back').onclick = restart
document.addEventListener('pointerdown', sound.arm, { once: true })
document.addEventListener('keydown', e => {
  document.body.classList.remove('touching')
  sound.arm()
  if ($('dialog[open]') || !sleeves.length) return
  if (app.dataset.step === 'pick') {
    if (e.key === 'ArrowLeft') choose(selected - 1)
    if (e.key === 'ArrowRight') choose(selected + 1)
  }
  if (app.dataset.step === 'tear' && e.key === 'Escape') restart()
  if (e.key === 'Enter' && document.activeElement === document.body) {
    e.preventDefault()
    action.click()
  }
})
sizeSky()
setupShelf()
