import { PerspectiveCamera, Scene, WebGLRenderer, MathUtils } from 'three'
import { setupStudio } from './scene/studio.js'
import { createComputer } from './scene/components.js'
import { cameraRig } from './scene/camera.js'
import { transition } from './logic/motion.js'
import { exploration } from './logic/exploration.js'
import { explodedView } from './scene/explode.js'
import { enablePicking } from './scene/picking.js'
import { testPanel } from './ui/test.js'

function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 1, 6000)
  camera.position.z = 1000
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  setupStudio(scene, renderer)
  const { pc, door, components } = createComputer(scene)
  const animateParts = explodedView(pc, reduced)
  const updatePicking = enablePicking(canvas, camera, pc, components)
  door.traverse(object => { object.castShadow = false })

  let open = false
  let swing
  function toggleDoor() {
    open = !open
    const from = door.rotation.y
    const to = open ? MathUtils.degToRad(-112) : 0
    swing = transition(reduced.matches ? 0 : 0.75, t => {
      door.rotation.y = MathUtils.lerp(from, to, t)
    })
    return open
  }

  const panel = testPanel(id => rig.select(id), toggleDoor)
  const rig = cameraRig(camera, canvas, reduced, panel.markView)
  const stage = canvas.parentElement
  function resize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height || !stage.clientHeight) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(width, height, false)
    rig.resize(width, stage.clientHeight, height)
  }
  new ResizeObserver(resize).observe(stage)
  resize()

  let last = performance.now()
  renderer.setAnimationLoop(now => {
    const delta = Math.min((now - last) / 1000, 0.1)
    last = now
    if (swing && !swing(delta)) swing = null
    const moving = animateParts(delta, exploration.state.exploded, rig)
    if (moving) renderer.shadowMap.needsUpdate = true
    const cameraMoving = rig.update(delta)
    renderer.render(scene, camera)
    updatePicking(moving || cameraMoving || Boolean(swing))
    panel.measure(now)
  })
}

try {
  start()
} catch (error) {
  document.querySelector('#status').textContent = '3D sahne başlatılamadı. WebGL 2 desteğini kontrol edin.'
  console.error(error)
}
