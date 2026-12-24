import * as THREE from 'three'
import { group, mesh, box, m, disc, ring, screw } from './geometry.js'

// Düzenli yüzey ağı, göbekten uca doğru burulan kanatta yumuşak normaller verir.
function curvedBlade(radius) {
  const blade = new THREE.PlaneGeometry(1, 1, 10, 5)
  const vertices = blade.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i) + 0.5
    const v = vertices.getY(i)
    const distance = radius * (0.24 + u * (0.62 - 0.065 * v * v))
    const angle = 0.62 * u * u - 0.45 * u + v * (0.57 - u * 0.09)
    const height = radius * (0.017 - 0.06 * v - 0.055 * v * v)
    vertices.setXYZ(i, distance * Math.cos(angle), distance * Math.sin(angle), height)
  }
  blade.computeVertexNormals()
  return blade
}

export function fan(parent, name, size, x, y, z, accent = m.halo) {
  const frame = group(parent, name, x, y, z)
  const r = size / 2
  if (name === 'exhaust') {
    // Arka ızgaradan aynı rotorun arka yüzü görünür.
    const rim = new THREE.Shape()
    rim.moveTo(-r, -r)
    rim.lineTo(r, -r)
    rim.lineTo(r, r)
    rim.lineTo(-r, r)
    rim.closePath()
    rim.holes.push(new THREE.Path().absarc(0, 0, r * 0.91, 0, Math.PI * 2))
    mesh(frame, new THREE.ExtrudeGeometry(rim, { depth: 14, bevelEnabled: false }), m.dark, 0, 0, -13)
    for (const angle of [-0.78, 0.78]) {
      box(frame, m.dark, 5, size * 1.25, 4, 0, 0, -10).rotation.z = angle
    }
    disc(frame, m.trim, r * 0.35, 13, 0, 0, -6)
  } else {
    box(frame, m.dark, size, size, 12, 0, 0, -7, 5)
    disc(frame, m.rubber, r * 0.97, 2, 0, 0, 0, 64)
  }
  const lip = name === 'intake' ? 5.5 : 2
  ring(frame, accent, r * 0.96, r * 0.045, 0, 0, lip)
  ring(frame, m.graphite, r * 0.9, 1.5, 0, 0, 2)
  if (name === 'intake') ring(frame, m.mint, r * 0.985, 0.8, 0, 0, lip)
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    screw(frame, i * r * 0.84, j * r * 0.84, 0, 2.1)
  }

  const rotor = group(frame, 'rotor', 0, 0, 3)
  const blade = curvedBlade(r)
  for (let i = 0; i < 9; i++) {
    mesh(rotor, blade, m.blade, 0, 0, 1).rotation.z = i * Math.PI * 2 / 9
  }
  disc(rotor, m.dark, r * 0.32, 6, 0, 0, 2)
  disc(rotor, m.graphite, r * 0.255, 1, 0, 0, 5)
  ring(rotor, accent, r * 0.256, 1, 0, 0, 6)
  for (let i = -1; i <= 1; i++) {
    box(rotor, m.white, r * 0.04, r * 0.18, 1, i * r * 0.08, 0, 6).rotation.z = -0.42
  }
  return frame
}
