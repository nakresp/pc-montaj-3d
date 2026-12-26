import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { setupStudio } from './scene/studio.js'
import { createComputer } from './scene/components.js'
import { createController } from './controller.js'
import { createLabUI } from './ui/lab.js'

function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 1, 6000)
  camera.position.z = 1000
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  setupStudio(scene, renderer)
  const computer = createComputer(scene)
  computer.door.traverse(object => { object.castShadow = false })
  const runtime = createController(computer, camera, canvas, reduced)
  createLabUI(runtime.api)
  const stage = canvas.parentElement
  const card = document.getElementById('part-card')
  function resize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height || !stage.clientHeight) return
    const ratio = Math.min(devicePixelRatio, 1.5)
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio) ||
        renderer.getPixelRatio() !== ratio) {
      renderer.setDrawingBufferSize(width, height, ratio)
    }
    const inset = card.offsetWidth && card.getBoundingClientRect().top < stage.getBoundingClientRect().bottom
      ? card.offsetWidth + 24 : 0
    runtime.resize(width, stage.clientHeight, height, inset)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  observer.observe(card)
  resize()

  let last = performance.now()
  renderer.setAnimationLoop(now => {
    // Düşük FPS'te animasyon adımı sınırlı kalır, ısınma sayacı gerçek süreyi izler.
    const elapsed = Math.max(0, (now - last) / 1000)
    last = now
    const { shadowDirty, pickingDirty } = runtime.update(Math.min(elapsed, 0.1), elapsed)
    if (shadowDirty) renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    runtime.updatePicking(pickingDirty)
  })
  return runtime.api
}

export let controller
try {
  controller = start()
} catch (error) {
  const statusBox = document.querySelector('#status')
  const statusText = document.querySelector('#status .status-text') ?? statusBox
  if (statusBox) statusBox.dataset.error = 'true'
  if (statusText) {
    statusText.textContent = '3D sahne başlatılamadı. Tarayıcınızda WebGL 2 desteğini kontrol edin.'
  }
  console.error(error)
}
