import { CatmullRomCurve3, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'
import { mounts } from '../data/layout.js'
import { box, disc, group, label, m, mesh, ring, screw } from './geometry.js'
import { fan } from './fan.js'

function tower(cooler) {
  const air = group(cooler, 'air')
  box(air, m.alloy, 36, 36, 12, 0, 0, 6, 1)
  for (let i = 0; i < 10; i++) box(air, m.alloy, 104, 103, 2, 0, 0, 13 + i * 5, 1)
  for (const x of [-38, -24, 24, 38]) disc(air, m.gold, 3, 47, x, 0, 36)
  fan(air, 'cpu-fan', 111, 0, 0, 71)
}

function liquid(cooler) {
  const aio = group(cooler, 'aio')
  aio.visible = false
  const pump = group(aio, 'pump')
  box(pump, m.alloy, 40, 40, 4, 0, 0, 2, 2)
  for (const sign of [-1, 1]) {
    box(pump, m.graphite, 112, 10, 4, 0, 0, 6, 2).rotation.z = sign * Math.PI / 4
    for (const y of [-37, 37]) screw(pump, sign * 37, y, 8, 3)
  }
  disc(pump, m.trim, 32, 27, 0, 0, 17.5, 48)
  disc(pump, m.alloy, 30, 3, 0, 0, 32, 48)
  disc(pump, m.dark, 26, 2, 0, 0, 34, 48)
  ring(pump, m.halo, 26, 2, 0, 0, 35.2)
  label(pump, 'AIO', 12, 0, 0, 35.4)

  // Radyatörün üst yüzü kasa tavanına (y = 213 mm) oturur.
  const radiatorZ = 98
  const radiator = group(aio, 'radiator', 82, 77, radiatorZ)
  box(radiator, m.frame, 264, 22, 120, 0, 0, 0, 3)
  for (const z of [-60, 60]) {
    box(radiator, m.trim, 254, 15, 1, 0, 0, z)
    for (let x = -117; x <= 117; x += 6) box(radiator, m.graphite, 3, 13, 2, x, 0, z)
  }
  label(radiator, '240', 10, -98, 0, 61.2)
  for (const x of [-60, 60]) {
    fan(radiator, 'radiator-fan', 120, x, -24, 0).rotation.x = Math.PI / 2
  }

  // İki hat RAM'lerin önünden geçerek radyatörün sağ kolektörüne bağlanır.
  for (const side of [-1, 1]) {
    const y = side * 10
    const z = radiatorZ + side * 21
    const path = new CatmullRomCurve3([
      new Vector3(28, y, 19),
      new Vector3(46, y, 23),
      new Vector3(65, y - 12, 61),
      new Vector3(107, y - 19, z),
      new Vector3(180, y - 10, z),
      new Vector3(207, 18, z),
      new Vector3(207, 67, z),
    ])
    mesh(aio, new TubeGeometry(path, 40, 5, 10, false), m.rubber, 0, 0, 0)
    disc(aio, m.graphite, 6.5, 12, 34, y, 19).rotation.y = Math.PI / 2
    disc(aio, m.graphite, 6.5, 12, 207, 61, z).rotation.x = Math.PI / 2
  }
}

export function cooling(parent) {
  const paste = group(parent, 'thermal_paste', ...mounts.thermal_paste)
  const compound = new MeshStandardMaterial({ color: 0x85898d, roughness: 0.82, metalness: 0.08 })
  const layer = disc(paste, compound, 14, 0.4, 0, 0, 0.2, 48)
  // Hafif düzensiz kenar, yüzeye yayılmış ince macun tabakasını gösterir.
  const vertices = layer.geometry.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i)
    const y = vertices.getY(i)
    const angle = Math.atan2(y, x)
    const scale = 1 + 0.07 * Math.sin(3 * angle) + 0.04 * Math.cos(7 * angle)
    vertices.setXY(i, x * scale, y * scale)
  }
  layer.geometry.computeVertexNormals()

  const cooler = group(parent, 'cooler', ...mounts.cooler)
  tower(cooler)
  liquid(cooler)
}
