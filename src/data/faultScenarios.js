// Parça ve kamera kimlikleri parts.js ve views.js ile ortaktır.
export const faultScenarios = [
  {
    id: 'ram-unseated', order: 1, title: 'Görüntü Yok / Bip Sesi',
    complaint: 'Fanlar dönüyor ama ekran açılmıyor. Kasadan üç kısa bip geliyor.',
    hints: ['Anakartta işlemcinin yanındaki bellek yuvalarına bak.', 'RAM 1’i çıkar ve iki mandal kapanana kadar yuvasına bastır.'],
    focusCamera: 'board',
    fault: { looseRam: 'ram1' },
    symptom: { beepPattern: 'three-short', monitorScreen: 'off', fansSpin: true, autoShutdownMs: 0 },
    solution: {
      actions: [{ partId: 'ram1', actionId: 'remove' }, { partId: 'ram1', actionId: 'install' }],
      explanation: 'RAM yuvaya tam oturunca bellek testi geçti ve görüntü geldi.',
    },
  },
  {
    id: 'psu-no-power', order: 2, title: 'Hiç Tepki Yok',
    complaint: 'Güç düğmesine basınca hiçbir şey olmuyor. Fanlar da dönmüyor.',
    hints: ['Kasanın arkasındaki güç girişini kontrol et.', 'PSU şalterini I konumuna getir.'],
    focusCamera: 'rear',
    fault: { psuSwitchOn: false },
    symptom: { beepPattern: 'none', monitorScreen: 'off', fansSpin: false, autoShutdownMs: 0 },
    solution: {
      actions: [{ partId: 'psu', actionId: 'switch-on' }],
      explanation: 'AC kablosu takılı olsa bile kapalı şalter güç kaynağına enerji gelmesini engeller.',
    },
  },
  {
    id: 'display-wrong-port', order: 3, title: 'Monitörde "No Signal"',
    complaint: 'Kasadan tek kısa bip geliyor. Monitörde “No Signal” yazıyor.',
    hints: ['Arka panelde görüntü kablosunun hangi sıraya takıldığına bak.', 'Monitör kablosunu anakarttan ekran kartının HDMI veya DisplayPort çıkışına taşı.'],
    focusCamera: 'rearIO',
    fault: { monitorPort: 'motherboard_hdmi' },
    symptom: { beepPattern: 'single-short', monitorScreen: 'no-signal', fansSpin: true, autoShutdownMs: 0 },
    solution: {
      actions: [{ partId: 'monitor', actionId: 'move-to-gpu' }],
      explanation: 'Bu sistemde görüntüyü harici ekran kartı üretir. Monitör onun çıkışına bağlanınca sinyal geldi.',
    },
  },
  {
    id: 'cmos-battery', order: 4, title: 'CMOS / Tarih Hatası',
    complaint: 'Bilgisayarın tarihi sıfırlanıyor. Açılışta “CMOS Checksum Error” yazıyor.',
    hints: ['Anakartta saat ve BIOS ayarlarını koruyan bölgeyi incele.', 'CR2032 pilini artı (+) yüzü dışarı bakacak şekilde tak.'],
    focusCamera: 'board',
    fault: { cmosBatteryInstalled: false },
    symptom: { beepPattern: 'single-short', monitorScreen: 'cmos-error', fansSpin: true, autoShutdownMs: 0 },
    solution: {
      actions: [{ partId: 'cmos_battery', actionId: 'install' }],
      explanation: 'CR2032 pili, şebeke gücü kesildiğinde saati ve CMOS belleğini besler.',
    },
  },
  {
    id: 'thermal-overheat', order: 5, title: 'Aşırı Isınma Kapanması',
    complaint: 'Bilgisayar açılınca fan sesi hızla yükseliyor. Yaklaşık beş saniye sonra kapanıyor.',
    hints: ['İşlemci ile soğutucunun temas ettiği yüzeyi kontrol et.', 'Soğutucuyu sök, işlemciye termal macun sür ve soğutucuyu geri tak.'],
    focusCamera: 'board',
    fault: { missingPart: 'thermal_paste' },
    symptom: { beepPattern: 'overheat-ramp', monitorScreen: 'off', fansSpin: true, autoShutdownMs: 5000 },
    solution: {
      actions: [
        { partId: 'cooler', actionId: 'remove' },
        { partId: 'thermal_paste', actionId: 'apply' },
        { partId: 'cooler', actionId: 'install' },
      ],
      explanation: 'Termal macun yüzeyler arasındaki boşlukları doldurur. Isı soğutucuya aktarılınca koruma amaçlı kapanma önlenir.',
    },
  },
  {
    id: 'sata-unplugged', order: 6, title: 'Disk Bulunamadı',
    complaint: 'Bilgisayar açılıyor ama işletim sistemi başlamıyor. Ekranda “No Bootable Device Found” yazıyor.',
    hints: ['Kasanın alt ön bölümündeki disk yuvasına bak.', 'SATA HDD’nin veri ve güç kablolarını bağla.'],
    focusCamera: 'general',
    fault: { missingPart: 'ssd', sataConnected: false },
    symptom: { beepPattern: 'single-short', monitorScreen: 'no-boot-device', fansSpin: true, autoShutdownMs: 0 },
    solution: {
      actions: [{ partId: 'sata_hdd', actionId: 'connect-sata' }],
      explanation: 'Tek disk olan SATA HDD, güç ve veri kabloları bağlanınca önyükleme için algılandı.',
    },
  },
]
