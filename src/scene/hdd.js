import { mounts } from '../data/layout.js'
import { box, disc, group, label, m, ring, mountingScrews, screw } from './geometry.js'

function sataConnector(panel, x, pins) {
  const width = pins * 1.27 + 4
  box(panel, m.rubber, width + 3, 8, 5, x, 0, 2.5, 0.6)
  box(panel, m.graphite, width, 2, 5, x, 1, 5)
  box(panel, m.graphite, 2, 4, 5, x - width / 2 + 1, 0, 5)
  for (let i = 0; i < pins; i++) {
    box(panel, m.gold, 0.75, 1, 4, x + (i - (pins - 1) / 2) * 1.27, 2, 6)
  }
}

export function hardDrive(parent) {
  const drive = group(parent, 'sata_hdd', ...mounts.sata_hdd)
  box(drive, m.dark, 101.6, 22, 146, 0, -1, 0, 3)
  box(drive, m.board, 93, 2, 75, 0, -12, -34, 1)
  const lid = group(drive, 'hdd-lid', 0, 10, 0)
  lid.rotation.x = -Math.PI / 2
  box(lid, m.alloy, 100, 145, 3, 0, 0, 1.5, 1.5)
  disc(lid, m.silver, 45, 1, 0, -22, 3, 48)
  ring(lid, m.graphite, 41, 1, 0, -22, 3.6)
  for (const x of [-44, 44]) for (const y of [-65, 0, 65]) screw(lid, x, y, 3.2, 2.4)
  box(lid, m.white, 76, 83, 1, 0, 12, 4, 0.5)
  box(lid, m.mint, 76, 6, 0.4, 0, 47, 4.6)
  label(lid, 'SATA HDD', 11, 0, 30, 4.7, '#213040')
  label(lid, '3.5"  /  1 TB', 7, 0, 15, 4.7, '#314150')
  for (let i = 0; i < 29; i++) {
    box(lid, m.dark, i % 3 ? 0.7 : 1.5, 13, 0.3, i * 2 - 28, -10, 4.6)
  }
  box(drive, m.graphite, 90, 16, 2, 0, -1, 73, 1)
  label(drive, 'SATA HDD', 10, 0, -1, 74.2)
  mountingScrews(drive, [-39, 39].map(x => [x, -1, 74.8, 2.4]))
  const rear = group(drive, 'hdd-sata', 0, -6, -73)
  rear.rotation.y = Math.PI
  sataConnector(rear, -11, 15)
  sataConnector(rear, 11, 7)
}
