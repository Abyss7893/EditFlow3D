import { examples, fileID } from './cases.js'

const $ = id => document.getElementById(id)
const canvas = $('scene'), stage = $('stage'), gallery = $('gallery')
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const dialog = $('imageDialog')
const controls = ['auto','in','out','home'].map($)
const preview = (id, side) => 'assets/preview/' + fileID(id) + '-' + side + '.webp'
const limit = (val, min, max) => Math.max(min, Math.min(max, val))
const pdf = 'https://arxiv.org/pdf/2608.03179'
let active = 0, version = 0, renderer, boot, loaded = false, visible = true
let yaw = 0, pitch = 0, zoom = 1, playing = !reduced.matches
let animation, last = 0, startAt = 0, dirty = false, stacked = false
const fingers = new Map()

function setIcon(button, id, label) {
  button.querySelector('use').setAttribute('href', '#' + id)
  button.title = label
  button.setAttribute('aria-label', label)
}
function updateControls() {
  setIcon($('auto'),playing?'pause':'play',playing?'Pause rotation':'Play rotation')
  $('out').disabled = !loaded || zoom <= 0.65
  $('in').disabled = !loaded || zoom >= 2.8
}
function setPlaying(value) {
  playing = value
  startAt = 0
  updateControls()
  schedule()
}
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight
  // Ignore transient collapsed layouts (e.g. tab snapshots or a minimized window).
  if (w < 100 || h < 60) return
  stacked = gallery.classList.contains('enlarged') && matchMedia('(max-width:740px) and (orientation:portrait)').matches
  const dpr = Math.min(2, Math.max(1.4,devicePixelRatio), Math.sqrt(3200000/(w*h)))
  // Resize and redraw together so a paused view never shows a cleared buffer.
  const rect = stage.getBoundingClientRect()
  visible = rect.top < innerHeight && rect.bottom > 0
  if (renderer && loaded) {
    renderer.resize(w, h, dpr)
    renderer.draw(yaw,pitch,zoom,examples[active].span,stacked)
    stage.classList.add("ready")
  }
  const paneWidth = stacked ? w : w/2, paneHeight = stacked ? h/2 : h
  const scale = Math.min(1, (paneWidth/paneHeight) * 0.58 * (examples[active].span || 1) / 0.65)
  stage.querySelectorAll('.posters img').forEach(img => {
    img.style.width = (paneHeight * 1.2 * scale) + 'px'
    img.style.maxWidth = 'none'
    img.style.left = stacked ? '50%' : img.id === 'source' ? '25%' : '75%'
    img.style.transform = 'translateX(-50%)'
  })
  schedule()
}
function schedule() {
  dirty = true
  if (!animation && visible && loaded && !document.hidden) animation = requestAnimationFrame(frame)
}
function frame(now) {
  animation = 0
  if (!visible || !loaded || document.hidden) return
  const moving = playing && !dialog.open && fingers.size === 0
  if (moving && now >= startAt && (!last || now - last >= 1000/36)) {
    if (last) yaw += Math.min(70,now-last) * 0.00032
    last = now
    dirty = true
  }
  if (dirty) {
    renderer.draw(yaw,pitch,zoom,examples[active].span,stacked)
    dirty = false
    stage.classList.add('ready')
  }
  if (moving) animation = requestAnimationFrame(frame)
  else last = 0
}
function reset() {
  yaw = examples[active].yaw
  pitch = examples[active].pitch ?? 0.15
  zoom = 1
  startAt = performance.now() + 1800
  last = 0
  updateControls()
  updateShadow()
  schedule()
}
function updateShadow() {
  for (const s of stage.querySelectorAll('.shadow')) {
    s.style.opacity = limit(1 - Math.abs(pitch-0.15)*3 - Math.abs(zoom-1)*5, 0, 1)
  }
}
function changeZoom(value) {
  zoom = limit(value,0.65,2.8)
  updateControls()
  updateShadow()
  schedule()
}
function move(dx,dy) {
  yaw -= dx * 0.009
  pitch = limit(pitch + dy * 0.009, -1.5, 1.5)
  updateShadow()
  schedule()
}
function selectThumb(index) {
  const strip = $('thumbs')
  const button = strip.children[index]
  for (const b of strip.children) b.setAttribute('aria-pressed', String(b === button))
  const br = button.getBoundingClientRect(), sr = strip.getBoundingClientRect()
  if (br.left < sr.left-1 || br.right > sr.right+1) {
    strip.scrollTo({left:strip.scrollLeft + br.left-sr.left - (sr.width-br.width)/2,
      behavior: reduced.matches?'instant':'smooth'})
  }
}

function setDescription(item, index) {
  $('prompt').textContent = item.text
  $('kind').textContent = item.page ? 'Edit instruction' : 'Edit description'
  $('counter').textContent = fileID(index+1) + ' / ' + examples.length
  $('caseName').textContent = item.name
  $('figureLink').hidden = !item.fig
  $('sourceNote').hidden = !!item.page
  if (item.fig) {
    $('figureLink').textContent = 'Figure ' + item.fig
    $('figureLink').href = pdf + '#page=' + item.page
  }
  $('reference').hidden = !item.ref
  if (item.ref) {
    $('refImage').src = 'assets/images/' + item.ref + '.webp'
    $('refImage').alt = item.refAlt
  }
  for (const [key,side] of [['source','before'],['edited','after']]) {
    const img = $(key)
    img.alt = item.name + ' ' + side + ' editing'
    img.src = preview(item.id, side)
  }
  selectThumb(index)
}

async function select(index) {
  const ticket = ++version
  active = (index + examples.length) % examples.length
  const item = examples[active]
  if (ticket > 1) {
    const url = new URL(location.href)
    url.searchParams.set('case', item.id)
    history.replaceState(null, '', url)
  }
  loaded = false
  fingers.clear()
  controls.forEach(b => b.disabled = true)
  stage.classList.remove('ready')
  stage.setAttribute('aria-busy','true')
  $('hint').textContent = 'Loading 3D…'
  $('retry').hidden = true
  setDescription(item,active)
  reset()
  try {
    boot ??= import('./renderer.js').then(module => module.createRenderer(canvas))
    renderer = await boot
    if (ticket !== version) return
    resize()
    await renderer.load(item)
    if (ticket !== version) return
    loaded = true
    resize()
    startAt = performance.now() + 1800
    controls.forEach(b => b.disabled = false)
    updateControls()
    $('hint').textContent = 'Drag to rotate'
    schedule()
  } catch (error) {
    if (ticket !== version) return
    if (!renderer) boot = undefined
    $('hint').textContent = 'Static preview'
    $('retry').hidden = false
    console.warn('Showing original preview for ' + item.name, error)
  } finally {
    if (ticket === version) stage.setAttribute('aria-busy','false')
  }
}

examples.forEach((example,index) => {
  const button = document.createElement('button')
  button.className = 'thumb'
  button.title = example.name
  button.setAttribute('aria-label', 'View ' + example.name)
  const image = document.createElement('img')
  image.alt = ''
  image.src = preview(example.id,'thumb')
  image.draggable = false
  button.append(image)
  button.onclick = () => { if (active !== index) select(index) }
  button.onkeydown = e => {
    if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
    e.preventDefault()
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? examples.length-1 :
      index + (e.key === 'ArrowRight' ? 1 : -1)
    select(next)
    $('thumbs').children[active].focus({preventScroll:true})
  }
  $('thumbs').append(button)
})
$('prev').onclick = () => select(active - 1)
$('nextCase').onclick = () => select(active + 1)
$('auto').onclick = () => setPlaying(!playing)
$('in').onclick = () => changeZoom(zoom*1.2)
$('out').onclick = () => changeZoom(zoom/1.2)
$('home').onclick = reset
$('retry').onclick = () => select(active)
reduced.addEventListener('change', () => setPlaying(!reduced.matches))
const viewerSiblings = [document.querySelector('header'),document.querySelector('.hero'),
  document.querySelector('article'),document.querySelector('footer')]
function toggleFull() {
  const full = gallery.classList.toggle('enlarged')
  viewerSiblings.forEach(el => el.inert = full)
  setIcon($('full'),full?'shrink':'expand',full?'Exit full screen':'Full screen')
  if (!full) $('full').focus({preventScroll:true})
  resize()
  selectThumb(active)
}
$('full').onclick = toggleFull
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  loaded = false
  stage.classList.remove('ready')
  $('hint').textContent = 'Static preview'
  controls.forEach(b => b.disabled = true)
})
canvas.addEventListener('webglcontextrestored', () => {
  renderer?.clear()
  renderer = boot = undefined
  select(active)
})
canvas.addEventListener('pointerdown', e => {
  if (!loaded || e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if (e.pointerType !== "touch") setPlaying(false)
})
canvas.addEventListener('pointermove', e => {
  const prev = fingers.get(e.pointerId)
  if (!prev) return
  if (playing) setPlaying(false)
  const x = e.clientX, y = e.clientY
  if (fingers.size === 2) {
    const [,other] = [...fingers].find(([id]) => id !== e.pointerId)
    changeZoom(zoom * Math.hypot(x-other.x, y-other.y) / Math.max(1,Math.hypot(prev.x-other.x,prev.y-other.y)))
  } else move(x-prev.x, y-prev.y)
  fingers.set(e.pointerId,{x,y})
})
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(event, e => { if (fingers.delete(e.pointerId) && playing) schedule() })
}
canvas.addEventListener('dblclick',reset)
canvas.addEventListener('wheel', e => {
  if (!loaded || (!gallery.classList.contains('enlarged') && document.activeElement !== canvas && !e.ctrlKey)) return
  e.preventDefault()
  changeZoom(zoom*Math.exp(-limit(e.deltaY,-150,150)*0.0025))
},{passive:false})
canvas.addEventListener('keydown', e => {
  const rotation = { ArrowLeft:[-12,0], ArrowRight:[12,0], ArrowDown:[0,12], ArrowUp:[0,-12] }[e.key]
  if (!loaded) return
  if (rotation) { setPlaying(false); move(...rotation) }
  else if (e.key === ' ') setPlaying(!playing)
  else if (e.key === 'Home') reset()
  else if (e.key === '+' || e.key === '=') changeZoom(zoom * 1.2)
  else if (e.key === '-') changeZoom(zoom / 1.2)
  else return
  e.preventDefault()
})
new ResizeObserver(resize).observe(canvas)
function checkVisibility() {
  const rect = stage.getBoundingClientRect()
  const inView = rect.top < innerHeight && rect.bottom > 0
  if (inView === visible) return
  visible = inView
  if (visible) { last = 0; schedule() }
}
new IntersectionObserver(checkVisibility).observe(stage)
window.addEventListener('resize',checkVisibility)
document.addEventListener('visibilitychange', () => { last = 0; schedule() })
const initialID = Number(new URLSearchParams(location.search).get('case'))
select(Math.max(0,examples.findIndex(item => item.id === initialID)))

// Images are local and remain available even without a WebGL context.
function picture(src,alt) {
  const img = new Image()
  img.src = src
  img.alt = alt
  return img
}
function openMedia(title,style,items) {
  $('imageTitle').textContent = title
  $('media').className = 'media ' + style
  $('media').replaceChildren(...items)
  $('media').scrollTo(0,0)
  dialog.showModal()
}
$('reference').onclick = () => {
  const item = examples[active]
  if (item.id !== 1) {
    openMedia('Reference image','single',[picture($('refImage').src,item.refAlt)])
    return
  }
  const images = [['wings','Reference image'],['source','Source view'],['guidance','Edited guidance']].map(([file,title]) => {
    const fig = document.createElement('figure')
    const cap = document.createElement('figcaption')
    cap.textContent = title
    fig.append(picture('assets/images/' + file + '.webp',title),cap)
    return fig
  })
  openMedia('Dragon knight · Editing conditions','triptych',images)
}
for (const btn of document.querySelectorAll('.diagram')) {
  btn.onclick = () => {
    const source = btn.querySelector('img')
    const img = picture(source.src,source.alt)
    img.onclick = () => img.classList.toggle('zoom')
    openMedia('Method overview','large',[img])
  }
}
$('closeBtn').onclick = () => dialog.close()
dialog.addEventListener('click', e => {if (e.target === dialog) dialog.close()})
dialog.addEventListener('close', () => { last = 0; schedule() })

const nav = $('navigation')
function menu(open) {
  nav.classList.toggle('open',open)
  $('menuBtn').setAttribute('aria-expanded',String(open))
  setIcon($('menuBtn'),open?'close':'menu',open?'Close navigation':'Open navigation')
}
$('menuBtn').onclick = () => menu(!nav.classList.contains('open'))
document.addEventListener('click',e => {
  if (nav.classList.contains('open') && !e.target.closest('#menuBtn')) menu(false)
})
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || dialog.open) return
  if (gallery.classList.contains('enlarged')) toggleFull()
  menu(false)
})
function updateNav() {
  let current = '#gallery'
  for (const section of document.querySelectorAll('article section')) {
    if (section.getBoundingClientRect().top < innerHeight * 0.45) current = '#' + section.id
  }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = '#citation'
  for (const a of nav.children) {
    if (a.hash === current) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll',updateNav,{passive:true})
updateNav()

// arXiv:2608.03179, Table 1. Each row contains both benchmarks in paper order.
const data = [
  ['Nano3D', '0.275 0.221 25.42 0.826 0.153 0.883 74.50', '0.281 0.007 30.52 0.967 0.026 0.930 23.12'],
  ['PartFlow', '0.287 0.229 26.18 0.833 0.149 0.887 72.30', '0.286 0.010 29.20 0.959 0.032 0.929 23.45'],
  ['Vinedresser3D', '0.292 0.207 27.11 0.839 0.143 0.891 69.84', '0.294 0.018 28.68 0.957 0.052 0.923 31.44'],
  ['VoxHammer', '0.284 0.192 24.81 0.842 0.136 0.881 71.35', '0.291 0.014 27.63 0.952 0.043 0.922 28.79'],
  ['TRELLIS', '0.292 0.251 25.84 0.796 0.189 0.875 75.12', '0.293 0.031 21.73 0.906 0.127 0.852 37.78'],
  ['TRELLIS.2', '0.314 0.235 27.62 0.814 0.174 0.895 68.27', '0.312 0.056 22.65 0.911 0.120 0.863 35.06'],
  ['Ours (TRELLIS)', '0.299 0.158 34.76 0.892 0.091 0.923 49.20', '0.297 0.006 36.84 0.986 0.023 0.939 21.46'],
  ['Ours (TRELLIS.2)', '0.318 0.144 36.53 0.904 0.080 0.934 43.51', '0.315 0.005 39.28 0.992 0.020 0.945 19.87']
]
const tabs = document.querySelectorAll('.tabs button')
function showResults(index) {
  tabs.forEach((b,i) => b.setAttribute('aria-pressed',String(i===index)))
  $('mask').textContent = index ? 'Oracle masks' : 'Automatic masks'
  $('rows').replaceChildren(...data.map(row => {
    const tr = document.createElement('tr')
    const th = document.createElement('th')
    th.scope = 'row'
    th.textContent = row[0]
    tr.append(th)
    for (const n of row[1+index].split(' ')) tr.insertCell().textContent = n
    return tr
  }))
}
tabs.forEach((b,i) => b.onclick = () => showResults(i))
showResults(0)

let copyTimer
$('copyBib').onclick = async () => {
  const label = $('copyBib').querySelector('span')
  try {
    await navigator.clipboard.writeText($('bib').textContent)
    label.textContent = 'Copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents($('bib'))
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    label.textContent = document.execCommand('copy') ? 'Copied' : 'Text selected'
  }
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { label.textContent = 'Copy BibTeX' }, 2200)
}
