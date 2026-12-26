// Hedef merkez, yatay/dikey açı (derece) ve kadrajın en az kapsayacağı alan (mm).
export const views = {
  general: { title: 'Genel', target: [20, -18, 0], yaw: 38, pitch: 19, span: [645, 677] },
  board: { title: 'Anakart', target: [-77, 55, -40], yaw: 7, pitch: -8, span: [328, 365] },
  psu: { title: 'PSU', target: [-121, -170, 89], yaw: 11, pitch: 6, span: [225, 153] },
  gpu: { title: 'Ekran Kartı', target: [-55, -35, 24], yaw: 12, pitch: -24, span: [411, 224] },
  rear: { title: 'Arka Panel', target: [-215, -3, 0], yaw: -94, pitch: 3, span: [305, 508] },
  front: { title: 'Ön Panel', target: [174, 227, 0], yaw: 90, pitch: 62, span: [232, 158] },
  desk: { title: 'Masa', target: [-603, -34, 94], yaw: -10, pitch: 19, span: [1940, 910] },
  rearIO: { title: 'Arka I/O', target: [-216, 79, -13], yaw: -90, pitch: 0, span: [203, 292] },
}

// Ayrılan parçalar için kamera odak noktaları.
export const explodedViews = {
  general: { target: [-220, 0, 245], yaw: 31, pitch: 10, span: [1520, 710] },
  board: { target: [-324, 107, 270], yaw: 12, pitch: 7, span: [440, 402] },
  psu: { target: [-259, -156, 330], yaw: 18, pitch: 9, span: [302, 212] },
  gpu: { target: [-540, -120, 490], yaw: 14, pitch: -23, span: [434, 249] },
  rear: { target: [-335, 0, 373], yaw: -75, pitch: 8, span: [650, 760] },
  front: views.front,
}

// Dar ekranda aynı parça dizisini şasinin üstüne taşı.
export const portraitOffset = [545, 677, 0]
export const portraitViews = Object.fromEntries(Object.entries(explodedViews).map(([id, view]) =>
  [id, { ...view, target: view.target.map((value, i) => value + portraitOffset[i]) }],
))
portraitViews.general = { target: [-75, 345, 115], yaw: 31, pitch: 10, span: [1010, 1540] }
portraitViews.front = views.front
