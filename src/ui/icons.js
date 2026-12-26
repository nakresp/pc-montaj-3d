// Tek tip 1.5px çizgi kalınlığında donanım şema ikonları.
const usbIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <rect x="4" y="7.5" width="16" height="9" rx="2" />
  <rect x="6.5" y="10" width="11" height="2.5" rx="0.6" />
  <path d="M8.5 14.5h1.5M14 14.5h1.5" />
</svg>`

const usbCIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <rect x="3.5" y="8.5" width="17" height="7" rx="3.5" />
  <line x1="7.5" y1="12" x2="16.5" y2="12" />
</svg>`

const audioIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="8" />
  <circle cx="12" cy="12" r="3.2" />
  <circle cx="12" cy="12" r="0.8" />
</svg>`

const videoPortIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M3.5 8h17v5.2l-2.6 2.8H6.1L3.5 13.2V8Z" />
  <line x1="7" y1="11.5" x2="17" y2="11.5" />
</svg>`

export const partIcons = {
  monitor: deviceIcon('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/>'),
  keyboard: deviceIcon('<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8"/>'),
  mouse: deviceIcon('<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M5 10h14M12 2v8"/>'),
  ethernet_cable: deviceIcon('<path d="M5 3h14v11h-4v4H9v-4H5zM12 18v4M9 3v5m3-5v5m3-5v5"/>'),
  speaker: deviceIcon('<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="6" r="1"/>'),
  printer: deviceIcon('<path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h2"/>'),
  northbridge: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4.5" y="5.5" width="15" height="13" rx="2" />
    <path d="M8 5.5v13M12 5.5v13M16 5.5v13M4.5 3.5v2M19.5 3.5v2M4.5 18.5v2M19.5 18.5v2" />
  </svg>`,
  southbridge: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="5" y="5" width="14" height="14" rx="2" />
    <rect x="8.5" y="8.5" width="7" height="7" rx="1" />
    <path d="M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2" />
  </svg>`,
  cmos_battery: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="7"/>
    <path d="M9 12h6m-3-3v6"/>
  </svg>`,
  bios_chip: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <path d="M6 4h4a2 2 0 0 0 4 0h4v16H6zM3 6h3M3 10h3M3 14h3M3 18h3M18 6h3M18 10h3M18 14h3M18 18h3"/>
    <circle cx="9" cy="9" r=".6"/>
  </svg>`,
  f_panel: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2.5" y="6.5" width="19" height="11" rx="2" />
    <circle cx="6" cy="10" r="1" /><circle cx="9.5" cy="10" r="1" /><circle cx="13" cy="10" r="1" /><circle cx="16.5" cy="10" r="1" />
    <circle cx="6" cy="14" r="1" /><circle cx="9.5" cy="14" r="1" /><circle cx="13" cy="14" r="1" /><circle cx="16.5" cy="14" r="1" /><circle cx="19" cy="14" r="0.8" />
  </svg>`,
  front_usb_a: usbIcon,
  front_usb_c: usbCIcon,
  front_audio: audioIcon,
  usb_a: usbIcon,
  usb_c: usbCIcon,
  rj45: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <path d="M7 8.5h10v6H14.5v2h-5v-2H7v-6Z" />
    <path d="M9 8.5v2.5M12 8.5v2.5M15 8.5v2.5" />
  </svg>`,
  audio_out: audioIcon,
  audio_mic: audioIcon,
  audio_in: audioIcon,
  motherboard_hdmi: videoPortIcon,
  motherboard_dp: videoPortIcon,
  gpu_hdmi: videoPortIcon,
  gpu_dp: videoPortIcon,
  thermal_paste: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13ZM8 15a4 4 0 0 0 4 4"/>
  </svg>`,
  sata_hdd: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
    <rect x="4" y="2" width="16" height="20" rx="2"/>
    <circle cx="12" cy="10" r="5"/><circle cx="12" cy="10" r="1"/>
    <path d="M7 18h6m2 0h2"/>
  </svg>`,
  psu: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2.5" y="5" width="19" height="14" rx="2" />
    <circle cx="9.5" cy="12" r="4" />
    <circle cx="9.5" cy="12" r="1.2" />
    <path d="M16.5 9h2.5v3h-2.5zM16.5 14.5h2.5" />
  </svg>`,
  motherboard: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="2.5" width="17" height="19" rx="2" />
    <rect x="7" y="6" width="5.5" height="5.5" rx="0.8" />
    <line x1="15.5" y1="5.5" x2="15.5" y2="12" />
    <line x1="17.5" y1="5.5" x2="17.5" y2="12" />
    <line x1="6.5" y1="15.5" x2="16.5" y2="15.5" />
    <line x1="6.5" y1="18" x2="13" y2="18" />
  </svg>`,
  cpu: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="1.8" />
    <rect x="9" y="9" width="6" height="6" rx="0.8" />
    <path d="M9 3.5V6M12 3.5V6M15 3.5V6M9 18v2.5M12 18v2.5M15 18v2.5M3.5 9H6M3.5 12H6M3.5 15H6M18 9h2.5M18 12h2.5M18 15h2.5" />
  </svg>`,
  cooler: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <circle cx="12" cy="12" r="5.5" />
    <circle cx="12" cy="12" r="1.6" />
    <path d="M12 6.5c1.5 1.4 1.8 2.7 1 3.9M17.5 12c-1.4 1.5-2.7 1.8-3.9 1M12 17.5c-1.5-1.4-1.8-2.7-1-3.9M6.5 12c1.4-1.5 2.7-1.8 3.9-1" />
  </svg>`,
  cooler_aio: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3.5" width="18" height="6.5" rx="1.5" />
    <circle cx="8" cy="6.75" r="1.8" /><circle cx="16" cy="6.75" r="1.8" />
    <circle cx="9" cy="17" r="3.5" />
    <path d="M11.5 15c2.5-1 4.5-2.5 5-5M12.5 17.5c3-.5 5.5-2.5 6-7.5" />
  </svg>`,
  ram1: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2.5" y="7.5" width="19" height="8" rx="1.4" />
    <path d="M6 10.5v2.5M10 10.5v2.5M14 10.5v2.5M18 10.5v2.5M5 15.5v2h5.5v-2M13.5 15.5v2H19v-2" />
  </svg>`,
  ram2: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2.5" y="7.5" width="19" height="8" rx="1.4" />
    <path d="M6 10.5v2.5M10 10.5v2.5M14 10.5v2.5M18 10.5v2.5M5 15.5v2h5.5v-2M13.5 15.5v2H19v-2" />
  </svg>`,
  ssd: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 8.5h16.5a1.5 1.5 0 0 1 1.5 1.5v1a1.5 1.5 0 0 0 0 2v1a1.5 1.5 0 0 1-1.5 1.5H3V8.5Z" />
    <rect x="6.5" y="10.5" width="3.5" height="3" rx="0.5" />
    <rect x="12" y="10.5" width="3.5" height="3" rx="0.5" />
    <line x1="3" y1="10.5" x2="4.5" y2="10.5" />
    <line x1="3" y1="13.5" x2="4.5" y2="13.5" />
  </svg>`,
  gpu: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 6v12M3 8h17a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 20 17H3" />
    <circle cx="9" cy="12.5" r="2.6" />
    <circle cx="16" cy="12.5" r="2.6" />
    <path d="M7 17v1.8h6.5V17" />
  </svg>`,
  power: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="6" width="9.5" height="7" rx="1.2" />
    <rect x="14.5" y="11" width="6" height="6.5" rx="1.2" />
    <path d="M6.5 6V4M10 6V4M16.5 11V9M18.8 11V9M8.2 13v3a2.5 2.5 0 0 0 2.5 2.5h3.8" />
  </svg>`,
}

function deviceIcon(shape) {
  return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + shape + '</svg>'
}

export const partSpecs = {
  northbridge: 'Kuzey Köprüsü · NB',
  southbridge: 'Güney Köprüsü · SB',
  f_panel: 'F_PANEL · 9 Pin',
  cmos_battery: 'CR2032 · 3 V Pil',
  bios_chip: 'BIOS / UEFI · SOIC-8',
  front_usb_a: 'Ön Panel · USB-A',
  front_usb_c: 'Ön Panel · USB-C',
  front_audio: 'Ön Panel · Ses',
  usb_a: 'Arka Panel · USB-A',
  usb_c: 'Arka Panel · USB-C',
  rj45: 'Arka Panel · Ağ',
  audio_out: 'Arka Panel · Ses Çıkışı',
  audio_mic: 'Arka Panel · Mikrofon',
  audio_in: 'Arka Panel · Hat Girişi',
  motherboard_hdmi: 'Anakart · Görüntü',
  motherboard_dp: 'Anakart · Görüntü',
  gpu_hdmi: 'Ekran Kartı · Görüntü',
  gpu_dp: 'Ekran Kartı · Görüntü',
  thermal_paste: 'Isı İletimi',
  sata_hdd: 'SATA · 1 TB',
  psu: 'ATX · 650 W',
  motherboard: 'ATX · AM5',
  cpu: 'AM5 Soket',
  cooler: 'Hava · Kule Fan',
  ram1: 'DDR5 · Yuva 1',
  ram2: 'DDR5 · Yuva 2',
  ssd: 'M.2 2280 · NVMe',
  gpu: 'PCIe x16',
  power: '24 Pin ATX + 8 Pin CPU',
}
