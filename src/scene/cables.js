import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { batch, box, group, m, mesh } from './geometry.js'

function cable(parent, material, radius, points) {
  const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)))
  return mesh(parent, new TubeGeometry(curve, points.length * 5, radius, 8), material, 0, 0, 0)
}

// Sabit güzergâhlar kasa koordinatlarında (mm). Kablolar montaj hedeflerinin
// önünden geçse bile parça ve yuva seçimlerini engellemez.
export function internalCables(pc) {
  const loom = group(pc, 'internal-cables')
  const routes = []
  function route(name, from, to, radius, points, fittings, material = m.graphite) {
    const line = cable(loom, material, radius, points)
    line.name = name
    for (const fitting of fittings) box(line, m.rubber, ...fitting, 1)
    batch(line)
    line.traverse(item => { item.raycast = () => {} })
    routes.push({ line, from, to })
  }

  // Fiş gövdeleri rehberli montaj hedeflerini örtmemeli. Kablolar soketin
  // ağzında bekler, gövdeler ancak güç bağlantısı adımı bitince oturur.
  const plugs = group(loom, 'power-plugs')
  box(plugs, m.rubber, 12, 51, 6, 34, 117, -55, 1)
  box(plugs, m.rubber, 18, 10, 5, -174, 196, -55.5, 1)
  batch(plugs)
  route('atx-24', 'psu', 'motherboard', 5.4, [
    [-49, -146, -29], [-12, -146, -32], [92, -140, -45], [115, -106, -50],
    [115, 67, -51], [102, 106, -42], [64, 117, -34], [37, 117, -43], [34, 117, -58],
  ], [[26, 3, 19, 110, -118, -49]])
  // EPS, anakart ile kasa tepsisi arasından üst kenara çıkar.
  route('eps-8', 'psu', 'motherboard', 3.5, [
    [-49, -151, -47], [-25, -151, -57], [-24, -132, -78], [-47, -103, -78],
    [-116, -46, -78], [-116, 159, -78], [-139, 194, -78], [-166, 208, -77],
    [-175, 208, -57], [-174, 201, -47], [-174, 196, -50], [-174, 196, -58],
  ], [[20, 3, 13, -33, -118, -80]])
  route('pcie-8', 'psu', 'gpu', 4.1, [
    [-49, -147, 65], [-9, -146, 66], [38, -135, 79], [62, -110, 84],
    [66, -65, 98], [66, -38, 97], [66, -30, 89], [66, -30, 80],
  ], [[19, 11, 6, 66, -30, 86], [23, 3, 16, 57, -118, 82]])

  // HDD arka yüzünde 7 pinli veri ve 15 pinli güç uçları yan yanadır.
  route('sata-data', 'motherboard', 'sata_hdd', 2.3, [
    [36, 18, -60], [36, 18, -47], [52, 14, -45], [60, 3, -63],
    [62, -73, -67], [74, -126, -71], [82, -166, -74], [82, -176, -70], [82, -176, -63],
  ], [[13, 7, 5, 36, 18, -58], [14, 7, 6, 82, -176, -66], [16, 3, 12, 72, -118, -70]], m.mint)
  route('sata-power', 'psu', 'sata_hdd', 3.2, [
    [-49, -177, -36], [-15, -177, -40], [23, -172, -71], [62, -158, -80],
    [96, -158, -79], [104, -171, -73], [104, -176, -63],
  ], [[24, 7, 6, 104, -176, -66]], m.frame)

  return installed => {
    plugs.visible = installed.includes('power')
    for (const { line, from, to } of routes) {
      line.visible = installed.includes(from) && installed.includes(to)
    }
  }
}

export function acPowerCable(inlet) {
  const plug = group(inlet, 'ac_power_cable')
  plug.visible = false
  box(plug, m.rubber, 30, 22, 23, 0, 0, 16, 3)
  box(plug, m.graphite, 31, 23, 3, 0, 0, 9, 1)
  box(plug, m.dark, 15, 14, 14, 0, 0, 33, 3)
  for (const z of [30, 34, 38]) box(plug, m.frame, 16, 15, 2, 0, 0, z, 1)
  // Yerel +Z kasanın arkasına bakar. Kablo masaya doğru kıvrılır.
  cable(plug, m.dark, 4.4, [
    [0, 0, 39], [0, 0, 52], [-5, -6, 70], [-22, -33, 89],
    [-58, -49, 92], [-110, -50, 85], [-177, -50, 93],
  ])
}
