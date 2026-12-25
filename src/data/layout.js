// Kasa merkezine göre konumlar (mm). Anakartın ön yüzü z = -70.
export const mounts = {
  motherboard: [-77, 53.5, -70],
  cpu: [-93, 125, -62],
  thermal_paste: [-93, 125, -59],
  cooler: [-93, 125, -58.6],
  sata_hdd: [93, -170, 17],
  ram1: [-17, 121, -64],
  ram2: [0, 121, -64],
  ssd: [-84, 34, -64],
  gpu: [-55, -15, -65],
  psu: [-126, -171, 19],
}

export const posts = [-192, -75, 37].flatMap(x => [199, 4, -91].map(y => [x, y]))
