// CSS and WebGL share the exact same crest, frame and scenery for each pack.
const backMaps = {}
for (const [id, { scene, crest }] of Object.entries(backArt)) {
  document.documentElement.style.setProperty('--back-' + id, `url("${crest}"), url("${backEdge}"), url("${scene}")`)
}
function setBack(node, pack) {
  node.style.setProperty('--card-back', `var(--back-${pack.art})`)
}
function loadBack(pack) {
  if (!backMaps[pack.art]) {
    const art = backArt[pack.art]
    const images = [art.scene, backEdge, art.crest].map(async src => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    })
    backMaps[pack.art] = Promise.all(images).then(([scene, edge, crest]) => {
      const chart = document.createElement('canvas')
      chart.width = 1024
      chart.height = 1536
      const ctx = chart.getContext('2d')
      ctx.drawImage(scene, 0, 0, chart.width, chart.height)
      ctx.drawImage(edge, 0, 0, chart.width, chart.height)
      return { chart, crest }
    })
  }
  return backMaps[pack.art]
}

// One viewer for all 24 prints. The card, lighting and gesture state share the same angles.
const gallery = (() => {
  const panel = $('#viewer'), target = $('#detail'), canvas = $('#portrait'), paper = $('#paper')
  const turn = $('#turn'), spin = $('#spin')
  const PI = Math.PI
  const motion = document.createElement('canvas')
  motion.width = 512
  motion.height = 768
  let renderer, layers, print, yaw, pitch, dest, elevation, speed, held, auto, restYaw
  let frameId, previous, start, lastEffect, pointerX, pointerY, width, front, lightStart
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })

  function size() {
    width = target.clientWidth
    const ratio = Math.min(2.5, Math.max(1.5, devicePixelRatio), 2000 / canvas.clientHeight)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    paper.style.setProperty('--z', width * halfDepth / 2 + 'px')
  }

  function prepare() {
    if (gl && !gl.isContextLost()) {
      try {
        renderer ||= buildCardRenderer(gl)
        renderer.load(layers, print, accents[print.id])
      } catch (error) {
        console.warn('CSS 3D', error)
        renderer = null
      }
    }
    canvas.hidden = !renderer
    paper.hidden = Boolean(renderer)
    if (!renderer) {
      paper.innerHTML = '<div class="sheet"><div class="recto"></div><div class="verso"></div></div>'
      paper.querySelector('.recto').append(layers.city.cloneNode(), layers.person.cloneNode(), motion, layers.lettering)
    }
    size()
  }

  function setAuto(value) {
    spin.setAttribute('aria-pressed', String(value))
    spin.querySelector('span').textContent = value ? '停止旋转' : '自动旋转'
    auto = value
    restYaw = null
    speed = 0
    dest = yaw
    elevation = pitch
  }
  function flip() {
    setAuto(false)
    dest = (Math.round(yaw / PI) + 1) * PI
    elevation = 0
    pointerX = pointerY = 0
    if (Math.cos(dest) < 0) restYaw = dest
    sound.flip(0)
  }
  function tick(t) {
    if (!panel.open || !print) return
    // A queued frame can predate the texture upload or the start of a reveal.
    t = Math.max(t, previous, start)
    const dt = Math.min(50, t - previous)
    previous = t
    const time = reduced.matches ? 0 : (t - start) / 1000
    if (restYaw !== null) {
      const sway = restYaw === 0 ? .29 : .10
      dest = restYaw + (reduced.matches ? 0 : Math.sin(time * .94 - .75) * sway + pointerX * .51)
      elevation = reduced.matches ? 0 : Math.cos(time * .86) * sway * .31 - pointerY * .44
    } else if (auto) {
      dest += dt * .00076
      elevation = reduced.matches ? 0 : Math.sin(time * 1.15) * .10
    } else if (!held && !reduced.matches) {
      dest += speed * dt
      speed *= Math.exp(-dt / 103)
    }
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt / (held ? 32 : 105))
    yaw += (dest - yaw) * follow
    pitch += (elevation - pitch) * follow
    const facing = Math.cos(yaw) > 0
    if (front !== facing) {
      front = facing
      panel.classList.toggle('backward', !front)
      $('#edition').firstChild.textContent = (front ? series[print.group] : print.pack).title
      target.setAttribute('aria-label', '拖动旋转，轻点查看' + (front ? '卡背' : '卡面'))
    }
    const scale = 1 / (1 + .06 * Math.abs(Math.sin(yaw)) + .075 * Math.abs(Math.sin(pitch)))
    const update = print.foil && front && time - lastEffect >= 1/32
    if (update) {
      paintMotion(motion, print.id, time)
      lastEffect = time
    }
    if (renderer) renderer.draw(yaw, pitch, time, width * scale, update ? motion : null)
    else {
      paper.firstChild.style.transform = `scale(${scale}) rotateX(${pitch}rad) rotateY(${yaw}rad)`
      paper.querySelector('.place').style.transform = `translate(${Math.sin(yaw)*9}%,${Math.sin(pitch)*6}%) scale(1.28)`
      paper.style.setProperty('--shine', (50 + Math.sin(yaw * (front ? 1.9 : 2)) * 60) + '%')
      paper.style.setProperty('--crest-x', -Math.sin(yaw) * width * .066 + 'px')
      paper.style.setProperty('--crest-y', Math.sin(pitch) * width * .066 + 'px')
    }
    frameId = requestAnimationFrame(tick)
  }

  async function show(next, entrance, current, source) {
    hide()
    // The deck and the album have already decoded the exact two layers we need.
    const city = source.querySelector('.place'), person = source.querySelector('.hero')
    const back = await loadBack(next.pack)
    if (entrance && !reduced.matches) await new Promise(requestAnimationFrame)
    if (!current()) return
    print = next
    motion.getContext('2d').clearRect(0, 0, motion.width, motion.height)
    layers = { city, person, ...back, motion, lettering: printFrame(print) }
    prepare()
    yaw = entrance ? -PI : reduced.matches ? 0 : -.33
    pitch = pointerX = pointerY = 0
    setAuto(false)
    restYaw = entrance ? null : 0
    previous = start = performance.now()
    lightStart = entrance ? Infinity : start - 1300
    lastEffect = -1
    front = null
    if (!entrance) target.style.visibility = ''
    tick(start)
  }

  function hide() {
    cancelAnimationFrame(frameId)
    target.getAnimations().forEach(animation => animation.cancel())
    target.style.visibility = 'hidden'
    paper.replaceChildren()
    held = layers = print = null
  }

  turn.onclick = flip
  spin.onclick = () => setAuto(!auto)
  target.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || panel.classList.contains('waiting')) return
    target.setPointerCapture(e.pointerId)
    setAuto(false)
    held = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX, t: e.timeStamp, yaw, pitch, drag: false }
  }
  target.onpointermove = e => {
    if (!held) {
      if (e.pointerType === 'mouse' && restYaw !== null) {
        const r = target.getBoundingClientRect()
        pointerX = clamp((e.clientX-r.left)/r.width - .5, -.65, .65)
        pointerY = clamp((e.clientY-r.top)/r.width - .5, -.6, .6)
      }
      return
    }
    if (held.id !== e.pointerId) return
    const dx = e.clientX - held.startX, dy = e.clientY - held.startY
    if (!held.drag && Math.hypot(dx,dy) < 5) return
    held.drag = true
    dest = held.yaw + dx * PI / width
    elevation = clamp(held.pitch - dy * 1.9 / width, -1.08, 1.08)
    const rate = (e.clientX-held.x) * PI / width / Math.max(7, e.timeStamp-held.t)
    speed = .55 * speed + .45 * clamp(rate,-.008,.008)
    held.x = e.clientX
    held.t = e.timeStamp
  }
  target.onpointerup = e => {
    if (held?.id !== e.pointerId) return
    if (!held.drag) flip()
    if (e.timeStamp - held.t > 85) speed = 0
    held = null
  }
  target.onpointercancel = target.onlostpointercapture = () => {
    if (held) { held = null; speed = 0 }
  }
  target.onpointerleave = () => { pointerX = pointerY = 0 }
  panel.addEventListener('keydown', e => {
    if (panel.classList.contains('waiting')) return
    if (e.target === target && ['Enter',' '].includes(e.key)) {
      e.preventDefault()
      flip()
    }
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)) return
    e.preventDefault()
    setAuto(false)
    if (e.key === 'ArrowLeft') dest -= PI/8
    if (e.key === 'ArrowRight') dest += PI/8
    if (e.key === 'ArrowUp') elevation = Math.min(1, pitch + .22)
    if (e.key === 'ArrowDown') elevation = Math.max(-1, pitch - .22)
    if (e.key === 'Home') { dest = Math.round(yaw/(2*PI)) * 2*PI; elevation = 0 }
  })
  window.addEventListener('resize', () => { if (print) size() })
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    renderer = null
    if (print) prepare()
  })
  canvas.addEventListener('webglcontextrestored', () => { if (print) prepare() })
  return {
    show, hide,
    reveal() {
      target.style.visibility = ''
      lightStart = start = performance.now()
      restYaw = 0
    },
    halo(t) {
      if (!print?.foil || reduced.matches || t < lightStart) return
      paintHalo(sky, target.getBoundingClientRect(), accents[print.id].color, (t-lightStart)/1000, yaw, pitch)
    }
  }
})()
