import { motherboardIO } from './ports.js'
import * as THREE from 'three'
import { mounts, posts } from '../data/layout.js'
import { box, disc, group, label, m, mesh, mountingScrews, screw, texture } from './geometry.js'

function circuitry() {
  const map = texture(976, 1220, (ctx, w, h) => {
    ctx.strokeStyle = '#344447'
    ctx.lineWidth = 2
    for (let row = 0; row < 12; row++) {
      for (let i = 0; i < 11; i++) {
        const x = (row * 173) % (w - 460) + i * 8
        const y = 26 + row * 98 + i * 6
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 150, y)
        ctx.lineTo(x + 222, y + 72)
        ctx.lineTo(x + 336, y + 72)
        ctx.lineTo(x + 376, y + 32)
        ctx.stroke()
        ctx.fillStyle = '#667475'
        ctx.fillRect(x + 374, y + 30, 5, 5)
      }
    }
  })
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

function powerSocket(board, power, pins, x, y) {
  const socket = group(power, 'power-' + pins, x, y, mounts.motherboard[2])
  const base = group(board, 'power-base-' + pins, x, y, 0)
  const length = pins / 2 * 4.2 + 2
  if (pins === 24) base.rotation.z = socket.rotation.z = Math.PI / 2
  box(base, m.dark, length + 2, 12, 5, 0, 0, 2.5, 1)
  box(base, m.gold, length - 2, 7, 1, 0, 0, 5)
  box(socket, m.gold, length, 10.4, 7, 0, 0, 8.5, 0.6)
  box(socket, m.gold, 8, 2, 4, 0, 5.5, 8)
  for (let i = 0; i < pins / 2; i++) {
    for (const row of [-2.1, 2.1]) {
      const px = 4.2 * (i + 0.5 - pins / 4)
      box(socket, m.dark, 3.5, 3.5, 0.3, px, row, 12)
      box(socket, m.silver, 1, 1, 0.4, px, row, 12.2)
    }
  }
  if (pins === 8) label(socket, '8-PIN', 6, -1, -11, 6)
  else label(socket, '24-PIN', 6, 0, -9, 6)
}

function chipset(board, id, code, x, y, width, height) {
  const block = group(board, id, x, y, 0)
  box(block, m.trim, width, height, 5, 0, 0, 2.5, 1.5)
  for (let dx = 2; dx < width; dx += 4) {
    box(block, m.graphite, 2.6, height - 2, 5, dx - width / 2, 0, 7, 0.6)
  }
  box(block, m.alloy, width - 3, 11, 1.5, 0, 0, 10, 0.6)
  box(block, m.mint, 2, 9, 1, -width / 2 + 4, 0, 10.6)
  label(block, code, 9, 1, 0, 10.9, '#19242c')
}

function cmosBattery(board) {
  const holder = group(board, 'cmos_battery', -19, 16, 0)
  disc(holder, m.rubber, 12.4, 1.5, 0, 0, 0.75, 48)
  // Sağdaki açıklıkta metal yay, karşı kenarda iki plastik tutucu bulunur.
  const rim = new THREE.LatheGeometry([
    new THREE.Vector2(12.4, 1.5), new THREE.Vector2(12.4, 3.7),
    new THREE.Vector2(12, 4.1), new THREE.Vector2(10.3, 4.1),
    new THREE.Vector2(10.3, 1.5),
  ], 48, Math.PI / 2 + 0.32, 2 * Math.PI - 0.64)
  mesh(holder, rim.rotateX(Math.PI / 2), m.dark, 0, 0, 0)
  for (const side of [-1, 1]) {
    box(holder, m.dark, 3.4, 3.2, 1.3, -8.9, side * 5.2, 4.6, 0.4).rotation.z = -side * 0.53
  }
  box(holder, m.alloy, 1, 5, 4.8, 11.2, 0, 2.9, 0.2)
  box(holder, m.alloy, 3.8, 5, 0.65, 9.8, 0, 5, 0.25).rotation.y = -0.12

  // 20 mm çap ve 3,2 mm kalınlık. Kıvrılmış kenar stüdyo ışığını yakalar.
  const cell = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(9.5, 0),
    new THREE.Vector2(10, 0.5), new THREE.Vector2(10, 2.8),
    new THREE.Vector2(9.7, 3.2), new THREE.Vector2(9.1, 3.2),
    new THREE.Vector2(8.8, 3), new THREE.Vector2(8.5, 3),
    new THREE.Vector2(8.3, 3.15), new THREE.Vector2(0, 3.15),
  ], 48)
  const steel = new THREE.MeshStandardMaterial({ color: 0xe5e9ed, metalness: 0.87, roughness: 0.25 })
  // Pil çıkarıldığında yuva ve metal yay anakartta kalır.
  const battery = mesh(holder, cell.rotateX(Math.PI / 2), steel, 0, 0, 1.5)
  battery.name = 'cmos-cell'
  label(battery, 'CR2032', 3.8, 0, 0, 3.22, '#232c36')
  label(battery, '3V', 3.2, 0, -4.6, 3.22, '#232c36')
  box(battery, m.dark, 3.8, 0.7, 0.12, 0, 4.8, 3.2)
  box(battery, m.dark, 0.7, 3.8, 0.12, 0, 4.8, 3.2)
}

function biosChip(board) {
  const chip = group(board, 'bios_chip', -44, 12, 0)
  const outline = new THREE.Shape()
  outline.moveTo(-6.2, -6.7)
  outline.lineTo(6.2, -6.7)
  outline.lineTo(6.2, 6.7)
  outline.lineTo(1.8, 6.7)
  outline.absarc(0, 6.7, 1.8, 0, -Math.PI, true)
  outline.lineTo(-6.2, 6.7)
  outline.closePath()
  const body = new THREE.ExtrudeGeometry(outline, {
    depth: 2.8, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 1, curveSegments: 6,
  })
  mesh(chip, body, m.dark, 0, 0, 1)
  // SOIC bacakları gövdeden dışa kıvrılarak lehim yüzeyine iner.
  for (const side of [-1, 1]) {
    for (const y of [-4.8, -1.6, 1.6, 4.8]) {
      box(chip, m.silver, 1.6, 1.5, 0.6, side * 7, y, 2.3)
      box(chip, m.silver, 0.6, 1.5, 2.3, side * 8, y, 1.4).rotation.y = -side * 0.45
      box(chip, m.silver, 2.3, 1.5, 0.6, side * 9.4, y, 0.35)
    }
  }
  disc(chip, m.gold, 0.8, 0.2, -4.5, 5, 4.1, 16)
  box(chip, m.white, 11.5, 5.6, 0.15, 0, -0.4, 4.15)
  label(chip, 'BIOS', 4, 0, -0.4, 4.3, '#19242c')
}

function frontPanelHeader(board) {
  const header = group(board, 'f_panel', 15, -82, 0)
  box(header, m.dark, 31, 15, 3, 0, 0, 1.5, 1)
  box(header, m.dark, 30, 7, 1, 0, -11, 0.5)
  label(header, 'F_PANEL', 5.5, 0, -11, 1.1)
  // Üst sıra PLED ve güç, alt sıra HDD ve Reset. Sağ üst pin yön anahtarıdır.
  const pairs = [
    [-9, 3.2, 0x48af8a], [3, 3.2, 0x5b9bed],
    [-9, -3.2, 0xea6848], [3, -3.2, 0xe6b44c],
  ]
  for (const [x, y, color] of pairs) {
    const plastic = new THREE.MeshStandardMaterial({ color, roughness: 0.66 })
    box(header, plastic, 11.4, 5.9, 2, x, y, 4, 0.5)
  }
  for (const y of [-3.2, 3.2]) {
    for (let x = -12; x <= 12; x += 6) {
      if (x === 12 && y > 0) continue
      box(header, m.gold, 1.8, 1.8, 8, x, y, 7, 0.25)
    }
  }
}

export function motherboard(parent) {
  const board = group(parent, 'motherboard', ...mounts.motherboard)
  motherboardIO(board)
  box(board, m.board, 244, 305, 2, 0, 0, -1, 1)
  mesh(board, new THREE.PlaneGeometry(244, 305), circuitry(), 0, 0, 0.15)
  const b = group(board, 'pcb', -board.position.x, -board.position.y, 0)
  for (const [x, y] of posts) {
    disc(b, m.gold, 4.3, 0.6, x, y, 0.3)
  }
  mountingScrews(b, posts.map(([x, y]) => [x, y, 1.4]))
  box(b, m.dark, 12, 7, 3, 34, 64, 1.5, 1)
  disc(b, m.status, 2.6, 2, 34, 64, 3)
  label(b, 'PWR', 5, 21, 64, 1)
  const power = group(parent, 'power')
  powerSocket(b, power, 8, -174, 196)
  powerSocket(b, power, 24, 34, 117)

  // Soket çerçevesi, yön işareti ve soğutucu sabitleme noktaları.
  const socket = group(b, 'cpu-socket', mounts.cpu[0], mounts.cpu[1], 0)
  box(socket, m.silver, 50, 50, 5, 0, 0, 3, 2)
  box(socket, m.dark, 42, 42, 2, 0, 0, 5)
  disc(socket, m.gold, 2.6, 1, -22, 22, 6, 3).rotation.z = -Math.PI / 4
  for (const x of [-37, 37]) for (const y of [-37, 37]) screw(socket, x, y, 1)
  for (const slot of ['ram1', 'ram2']) {
    const [x, y] = mounts[slot]
    const socket = group(b, slot + '-slot', x, y, 0)
    socket.userData.ramSlot = slot
    box(socket, m.dark, 8, 139, 9, 0, 0, 4.5)
    box(socket, m.gold, 2.4, 132, 1, 0, 0, 9)
    for (const sign of [-1, 1]) box(socket, m.white, 8, 7, 14, 0, sign * 70, 7, 1)
  }
  box(b, m.dark, 8, 24, 7, -126, 34, 3.5)
  disc(b, m.gold, 3, 6, -44, 34, 3)
  label(b, 'M.2', 6, -137, 34, 1)
  box(b, m.silver, 93, 10, 11, -126, -15, 5.5, 1)
  box(b, m.dark, 89, 4, 1, -126, -15, 11)
  box(b, m.white, 11, 12, 14, -75, -15, 7, 1)
  label(b, 'PCIe x16', 6, -144, -3, 1)

  // Arka bağlantı bloğu, VRM soğutma kanatları ve kapasitörler.
  for (const y of [69, 101, 133, 165]) box(b, m.silver, 21, 28, 19, -189, y, 10, 1)
  box(b, m.frame, 24, 118, 19, -163, 118, 10, 2)
  box(b, m.graphite, 24, 118, 3, -163, 118, 20, 1)
  label(b, 'ATX  /  AM5', 9, -163, 111, 22).rotation.z = Math.PI / 2
  for (let i = 0; i < 20; i++) box(b, m.graphite, 3, 16, 16, -136 + i * 5, 194, 8)
  for (let i = 0; i < 9; i++) {
    disc(b, m.dark, 4.3, 9, -144, 74 + i * 12, 5)
    disc(b, m.silver, 3.6, 1, -144, 74 + i * 12, 10)
  }
  for (let i = 0; i < 5; i++) {
    box(b, m.dark, 13, 9, 10, 36, 32 - i * 14, 5, 1)
    box(b, m.silver, 10, 2, 1, 36, 32 - i * 14, 10)
  }
  for (const x of [-138, -86, -34]) box(b, m.dark, 41, 7, 9, x, -80, 5)
  cmosBattery(b)
  biosChip(b)
  frontPanelHeader(b)
  chipset(b, 'northbridge', 'NB', -48, 55, 30, 17)
  chipset(b, 'southbridge', 'SB', 11, 17, 32, 29)
}
