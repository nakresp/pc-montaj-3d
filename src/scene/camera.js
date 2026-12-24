import { MathUtils, Spherical, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { views, explodedViews, portraitViews } from '../data/views.js'
import { shortestAngle, transition } from '../logic/motion.js'

export function cameraRig(camera, canvas, reduced, onView) {
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.09
  controls.enableZoom = false
  controls.enablePan = false
  let active = 'general'
  let catalog = views
  let previousView = active
  let motion
  const offset = new Vector3()
  const orbit = new Spherical()
  const radians = MathUtils.degToRad

  canvas.addEventListener('pointermove', event => {
    if (!event.buttons || (!active && !motion)) return
    motion = null
    active = null
    onView(null)
  })

  function distance(view) {
    const [width, height] = view.span
    return Math.max(width / camera.aspect, height) / (2 * Math.tan(radians(camera.fov / 2)))
  }

  function select(id, instant = false) {
    active = id
    onView(id)
    const view = catalog[id]
    // Bir önceki elle dönüşün kalan ataletini temizle.
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    const from = new Spherical().setFromVector3(offset.subVectors(camera.position, controls.target))
    const start = controls.target.clone()
    const end = new Vector3(...view.target)
    const turn = shortestAngle(from.theta, radians(view.yaw))
    motion = transition(instant || reduced.matches ? 0 : 0.8, t => {
      orbit.set(
        MathUtils.lerp(from.radius, distance(view), t),
        MathUtils.lerp(from.phi, radians(90 - view.pitch), t),
        from.theta + turn * t,
      )
      controls.target.lerpVectors(start, end, t)
      camera.position.copy(controls.target).add(offset.setFromSpherical(orbit))
    })
  }

  function expandedCatalog() {
    return camera.aspect < 1.05 ? portraitViews : explodedViews
  }

  function setExploded(enabled) {
    if (enabled === (catalog !== views)) return
    if (enabled) previousView = active ?? 'general'
    catalog = enabled ? expandedCatalog() : views
    select(enabled ? 'general' : previousView)
  }

  function resize(width, height, canvasHeight) {
    const previous = distance(catalog.general)
    // Kontrollerin üstündeki alana odaklan, zemini ekranın sonuna kadar çiz.
    camera.setViewOffset(width, height, 0, 0, width, canvasHeight)
    if (catalog !== views && catalog !== expandedCatalog()) {
      catalog = expandedCatalog()
      select('general', true)
    } else if (!active) {
      camera.position.sub(controls.target).multiplyScalar(distance(catalog.general) / previous).add(controls.target)
    } else if (!motion) {
      // Devam eden geçiş mesafeyi zaten güncel en-boy oranından hesaplar.
      select(active, true)
    }
  }

  function update(delta) {
    const moving = Boolean(motion)
    if (motion && !motion(delta)) motion = null
    return controls.update() || moving
  }
  return { select, resize, update, setExploded, get portrait() { return camera.aspect < 1.05 } }
}
