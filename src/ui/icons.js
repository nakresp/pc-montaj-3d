// Tek tip 1.5px çizgi kalınlığında donanım şema ikonları.
export const partIcons = {
  cmos_battery: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="7"/>
    <path d="M9 12h6m-3-3v6"/>
  </svg>`,
  bios_chip: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <path d="M6 4h4a2 2 0 0 0 4 0h4v16H6zM3 6h3M3 10h3M3 14h3M3 18h3M18 6h3M18 10h3M18 14h3M18 18h3"/>
    <circle cx="9" cy="9" r=".6"/>
  </svg>`,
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

export const partSpecs = {
  f_panel: 'F_PANEL · 9 pin',
  cmos_battery: 'CR2032 · 3 V',
  bios_chip: 'Flash ROM · SOIC-8',
  thermal_paste: 'Isı iletimi',
  sata_hdd: 'SATA · 1 TB',
  psu: 'ATX · 650 W',
  motherboard: 'ATX · AM5',
  cpu: 'AM5 Soket',
  cooler: 'Kule Fan · CPU_FAN',
  ram1: 'DDR5 · Yuva 1',
  ram2: 'DDR5 · Yuva 2',
  ssd: 'M.2 2280 · NVMe',
  gpu: 'PCIe x16',
  power: '24 Pinli ATX + 8 Pinli CPU',
}
