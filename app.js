const deck = $('#deck'), viewer = $('#viewer'), book = $('#book'), info = $('#info')
const progressKey = 'lumora:collection:2'
const originKey = 'lumora:origins:1'
let hand = [], collection = {}, origins = {}
try {
  collection = JSON.parse(localStorage.getItem(progressKey) || localStorage.getItem('lumora:collection:1')) || {}
  origins = JSON.parse(localStorage.getItem(originKey)) || {}
} catch { /* Private windows can still play for the duration of this visit. */ }

function remember(print) {
  const { id, foil } = print
  if (collected(print, foil)) return
  origins[print.serial] = series[selected].art
  // The old album recorded only the best print (1 or 2). Both bits mean both cards.
  collection[id] = (collection[id] || 0) | (foil ? 2 : 1)
  updateTotal()
  try {
    localStorage.setItem(progressKey, JSON.stringify(collection))
    localStorage.setItem(originKey, JSON.stringify(origins))
  } catch { /* Keep the in-memory album. */ }
}

function busy(value) {
  action.disabled = $('#album').disabled = $('#source').disabled = value
  for (const slot of deck.children) slot.disabled = value
}

// Older albums and the standalone preview have no pack history.
function albumPack(print) {
  return series.find(pack => pack.art === origins[print.serial]) || series[print.group]
}

const pause = ms => new Promise(resolve => setTimeout(resolve, reduced.matches ? 0 : ms))
function tween(ms, update) {
  return new Promise(resolve => {
    const start = performance.now()
    function next(t) {
      const p = reduced.matches ? 1 : clamp((t - start) / ms, 0, 1)
      update(p)
      if (p === 1) resolve()
      else requestAnimationFrame(next)
    }
    requestAnimationFrame(next)
  })
}

const artwork = {}
const requests = {}
function loadLayers(id) {
  if (artwork[id]) return Promise.resolve()
  if (!requests[id]) requests[id] = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `./art/layers/${id}.js`
    script.onload = () => resolve()
    script.onerror = () => { delete requests[id]; reject(new Error(id)) }
    document.head.append(script)
  })
  return requests[id]
}

function cardHTML(print, shown) {
  return `<span class="card ${print.foil ? 'foil' : ''} ${shown ? 'seen' : ''}" aria-hidden="true">
    <span class="tilt"><span class="core">
      <span class="reverse"></span>
      <span class="face">
        <span class="scene"><img class="place" draggable="false" alt=""><img class="hero" draggable="false" alt=""></span>
        <span class="serial">${print.serial}</span>
        <span class="inscription">
          <span class="rank">${print.foil ? '✦ ✦ ✦' : '✦'}</span>
          <strong>${print.name}</strong>
          <small>${print.title}</small>
        </span>
        <span class="glint"></span>
      </span>
    </span></span>
  </span>`
}

async function paintCard(node, print) {
  await loadLayers(print.id)
  const layers = artwork[print.id]
  const place = node.querySelector('.place'), hero = node.querySelector('.hero')
  place.src = layers.plate
  hero.src = print.foil ? layers.special : layers.normal
  await Promise.all([place.decode(), hero.decode()])
}

function deal() {
  hand = drawFive(selected)
  setBack(deck, series[selected])
  deck.replaceChildren()
  $('#progress').innerHTML = '<i></i>'.repeat(hand.length)
  return Promise.all(hand.map(({ card, foil }, i) => {
    const slot = document.createElement('button')
    slot.className = 'slot'
    slot.disabled = true
    slot.setAttribute('aria-label', `翻开第 ${i + 1} 张`)
    slot.style.setProperty('--i', i - 2)
    slot.style.setProperty('--col', i < 3 ? i - 1 : i - 3.5)
    slot.style.setProperty('--row', i < 3 ? -1 : 1)
    const print = edition(card, foil)
    slot.innerHTML = cardHTML(print, false)
    slot.onclick = () => {
      if (slot.firstElementChild.classList.contains('seen')) inspect(card, foil, slot)
      else revealOne(i)
    }
    deck.append(slot)
    return paintCard(slot, print)
  }))
}

async function unseal() {
  if (app.dataset.step !== 'tear') return
  app.dataset.step = 'opening'
  $('#back').hidden = true
  pointer = null
  busy(true)
  const ready = deal().then(() => true, () => false)
  const from = tear
  const bounds = sleeves[selected].node.getBoundingClientRect()
  await tween((1 - from) * 465, p => {
    tear = from + (1 - from) * p
    sound.rip(tear)
    const x = bounds.left + bounds.width * (direction > 0 ? tear : 1 - tear)
    burst(x, bounds.top + bounds.height * .105, 2)
  })
  sound.release()
  burst(innerWidth / 2, bounds.top + bounds.height * .105, 90)
  deck.hidden = false
  await tween(720, p => {
    flight = Math.min(1, p * 2.3)
    drop = Math.max(0, (p - .18) / .82) ** 2
  })
  app.dataset.step = 'dealing'
  $('#shelf').hidden = true
  for (let i = 0; i < hand.length; i++) sound.fan(i)
  deck.classList.add('spread')
  caption('翻开卡牌', '任选一张，找出本包的特殊卡', '全部翻开')
  await Promise.allSettled(deck.firstChild.getAnimations().map(animation => animation.finished))
  if (!await ready) {
    restart()
    busy(false)
    $('#hint').textContent = '插画未能载入，请重新开启'
    return
  }
  app.dataset.step = 'cards'
  busy(false)
  action.focus({ preventScroll: true })
}

function turnUp(i) {
  const slot = deck.children[i]
  const { card, foil } = hand[i]
  if (foil) inspect(card, true, slot, true)
  if (!collected(card, foil)) slot.classList.add('fresh')
  $('#progress').children[i].className = foil ? 'turned hit' : 'turned'
  slot.firstElementChild.classList.add('seen')
  const print = edition(card, foil)
  slot.setAttribute('aria-label', `查看${print.name} · ${print.title} · ${print.label}`)
  remember(print)
  sound.flip(i)
}
function remaining() {
  return hand.map((_, i) => i).filter(i => !deck.children[i].firstElementChild.classList.contains('seen'))
}
function finishHand() {
  app.dataset.step = 'result'
  const added = deck.querySelectorAll('.fresh').length
  caption('本包收获', (added ? `新收录 ${added} 张` : '都已收录') + '  ·  点选卡牌可放大', '再选一包')
}
function revealOne(i) {
  deck.classList.add('neat')
  turnUp(i)
  const left = remaining().length
  if (!left) finishHand()
  else caption('翻开卡牌', `已翻开 ${hand.length - left} / ${hand.length} 张`, '翻开剩余卡牌')
}
async function revealAll() {
  if (app.dataset.step !== 'cards') return
  app.dataset.step = 'revealing'
  busy(true)
  deck.classList.add('neat')
  for (const i of remaining()) {
    turnUp(i)
    await pause(350)
  }
  finishHand()
  busy(false)
}
action.onclick = () => {
  if (app.dataset.step === 'pick') pick()
  else if (app.dataset.step === 'tear') unseal()
  else if (app.dataset.step === 'cards') revealAll()
  else if (app.dataset.step === 'result') restart()
}

const detail = $('#detail')
const browse = viewer.querySelectorAll('.browse')
let visit = 0
async function inspect(card, foil, source, entrance = false) {
  const token = ++visit
  const origin = entrance && source.getBoundingClientRect()
  const print = edition(card, foil)
  print.pack = book.open ? albumPack(print) : series[selected]
  setBack(viewer, print.pack)
  viewer.classList.toggle('special', foil)
  viewer.classList.toggle('entrance', entrance)
  viewer.classList.toggle('flying', entrance)
  viewer.classList.add('waiting')
  viewer.style.setProperty('--light', accents[card.id].color)
  viewer.setAttribute('aria-label', `${print.name} · ${print.title} · ${print.label}`)
  $('#edition').innerHTML = `${series[card.group].title}<span>${print.label}</span>`
  $('#story').textContent = print.line
  $('#signature').textContent = `No. ${print.serial}　${print.name} · ${print.title}`
  if (foil) viewer.prepend(sky.canvas)
  viewer.classList.toggle('browsing', book.open && book.querySelectorAll('.entry:enabled').length > 1)
  if (book.open) {
    browse.forEach((button, i) => {
      button.onclick = () => {
        const entries = [...book.querySelectorAll('.entry:enabled')]
        const index = entries.indexOf(source) + (i ? 1 : -1)
        entries[(index + entries.length) % entries.length].click()
      }
    })
  }
  if (!viewer.open) viewer.showModal()
  const current = () => viewer.open && token === visit
  const ready = gallery.show(print, entrance, current, source)
  if (origin) {
    const dest = detail.getBoundingClientRect()
    const x = origin.left + origin.width / 2 - dest.left - dest.width / 2
    const y = origin.top + origin.height / 2 - dest.top - dest.height / 2
    if (!reduced.matches) {
      const fly = detail.animate([
        { transform: `translate(${x}px,${y}px) scale(${origin.width / dest.width})` },
        { transform: 'translate(0,0) scale(1)' }
      ], { duration: 610, easing: 'cubic-bezier(.19,.71,.21,1)' })
      await fly.finished.catch(() => {})
    }
    await ready
    if (!current()) return
    viewer.classList.remove('flying')
    gallery.reveal()
    sound.gold()
    await pause(220)
    if (!current()) return
    burst(dest.left, dest.top + dest.height * .58, 62)
    burst(dest.right, dest.top + dest.height * .45, 62)
    await pause(400)
    if (!current()) return
  } else {
    await ready
    if (!current()) return
  }
  viewer.classList.remove('waiting')
}

// After a swipe some mobile browsers suppress the next synthetic click.
// Dispatch one click for a stationary tap, leaving pack drags and scrolling alone.
let tapStart
document.addEventListener('touchstart', e => {
  document.body.classList.add('touching')
  tapStart = e.touches.length === 1 ? e.touches[0] : null
}, { passive: true })
document.addEventListener('touchend', e => {
  const button = e.target.closest('button:not(.pack)')
  if (!tapStart || !button || !e.cancelable) return
  const end = e.changedTouches[0]
  if (Math.hypot(end.clientX - tapStart.clientX, end.clientY - tapStart.clientY) > 10) return
  e.preventDefault()
  button.click()
}, { passive: false })

const tabs = [...document.querySelectorAll('#editions button')]
const collected = (card, foil) => Boolean(collection[card.id] & (foil ? 2 : 1))
function updateTotal() {
  let count = 0
  tabs.forEach((tab, i) => {
    const n = cast.filter(card => collected(card, i === 1)).length
    count += n
    tab.querySelector('span').textContent = `${n} / ${cast.length}`
  })
  const total = `${count} / ${cast.length * 2}`
  $('#count').textContent = $('#total').textContent = total
  $('#album').setAttribute('aria-label', '打开图鉴，已收集 ' + total)
}
updateTotal()
function albumPage(foil) {
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === Number(foil)))
  const pages = $('#pages')
  pages.replaceChildren()
  $('#book-note').textContent = cast.some(card => collected(card, foil))
    ? '点选赏卡　·　拖动旋转　·　轻点翻面'
    : foil ? '每包都有一张特殊卡，翻开后会收录在这里' : '拆开一包，翻过的普通卡就会收录在这里'
  for (const card of cast) {
    const found = collected(card, foil)
    const print = edition(card, foil)
    const entry = document.createElement('button')
    entry.className = 'entry'
    entry.disabled = true
    entry.setAttribute('aria-label', `${print.name} · ${print.label} · ${found ? print.title : '未收集'}`)
    if (found) {
      setBack(entry, albumPack(print))
      entry.innerHTML = cardHTML(print, true)
      paintCard(entry, print).then(() => { entry.disabled = false }, () => { entry.textContent = '未能载入' })
      entry.onclick = () => inspect(card, foil, entry)
    } else {
      entry.innerHTML = `<span class="missing" style="--index:${cast.indexOf(card)}"><small>${print.serial}</small><i></i>${print.name}</span>`
    }
    pages.append(entry)
  }
  pages.scrollTop = 0
}
tabs.forEach((tab, i) => { tab.onclick = () => albumPage(i === 1) })
$('#album').onclick = () => {
  updateTotal()
  const onlySpecials = cast.some(card => collected(card, true)) && !cast.some(card => collected(card, false))
  albumPage(onlySpecials || tabs[1].getAttribute('aria-pressed') === 'true')
  book.showModal()
}
$('#source').onclick = () => info.showModal()
const pagesHost = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i)
if (pagesHost) {
  const first = location.pathname.split('/')[1]
  const project = first && first !== 'index.html' ? first : location.hostname
  $('#repo').href = `https://github.com/${pagesHost[1]}/${project}`
  $('#repo').textContent = 'GitHub 源码 ↗'
}
for (const modal of [viewer, book, info]) {
  modal.querySelector('.close').onclick = () => modal.close()
  modal.onclick = e => {
    if (e.target !== modal) return
    const rect = modal.getBoundingClientRect()
    if (modal === viewer || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) modal.close()
  }
}
viewer.onclose = () => {
  if (viewer.open) return
  browse.forEach(button => { button.onclick = null })
  if (viewer.contains(sky.canvas)) document.body.insertBefore(sky.canvas, $('header'))
  ++visit
  gallery.hide()
  if (!book.open && document.activeElement === document.body) action.focus({ preventScroll: true })
}
