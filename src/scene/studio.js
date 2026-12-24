import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { texture } from './geometry.js'

export function setupStudio(scene, renderer) {
  const room = new RoomEnvironment()
  // Dar stüdyo ışığının yansıması kamera hareketiyle camın üzerinde kayar.
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.6, 6), side: THREE.DoubleSide }),
  )
  strip.position.set(-3.9, 1.6, 4)
  strip.rotation.set(0, -0.75, -0.54)
  room.add(strip)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(room, 0.035).texture
  scene.environmentIntensity = 0.65
  room.dispose()
  pmrem.dispose()

  // Camın kırılma geçişini düşük çözünürlükte tut, ana görüntü tam çözünürlükte.
  renderer.transmissionResolutionScale = 0.5
  const key = new THREE.DirectionalLight(0xfff4e6, 1.95)
  key.position.set(320, 480, 850)
  const fill = new THREE.DirectionalLight(0xd5e8ff, 1.45)
  fill.position.set(-510, 60, 430)
  const rim = new THREE.DirectionalLight(0xe3f3ff, 3.1)
  rim.position.set(410, 380, -550)
  scene.add(key, fill, rim)

  // Yalnızca ilk karede ve bileşenlerin hareket ettiği karelerde güncelle.
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, {
    left: -1080, right: 460, top: 430, bottom: -700, near: 250, far: 1650,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.55
  key.shadow.radius = 5
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  const shade = texture(256, 256, ctx => {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(22,35,56,0.64)')
    gradient.addColorStop(0.52, 'rgba(22,35,56,0.35)')
    gradient.addColorStop(1, 'rgba(22,35,56,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 256)
  })
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(810, 475),
    new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -240
  scene.add(shadow)
}
