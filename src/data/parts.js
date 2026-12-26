// Anahtarlar sahnedeki parça kimlikleriyle eşleşir. Bağımlılıklar doğrudan
// önce takılması gereken parçaları gösterir. Boş liste bağlantı olmadığını belirtir.
function bellek(sira) {
  return {
    ad: 'RAM ' + sira,
    gorev: 'Çalışan programların o anda kullandığı verileri geçici olarak tutar. Güç kesilince içerik silinir.',
    yuva: 'DDR5 bellek yuvası ' + sira + ' (DIMM)',
    arkaBaglantilar: [],
    montajIpucu: 'Alt kenardaki çentiği yuvadaki çıkıntıyla hizala. Mandallar kapanana kadar iki uca eşit bas.',
    bagimliliklar: ['motherboard'],
  }
}

export const coolers = {
  air: {
    ad: 'Kule Tipi Hava Soğutma',
    gorev: 'İşlemcinin ısısını metal kanatlara aktarır. Fan, kanatların arasından hava geçirerek ısıyı uzaklaştırır.',
    yuva: 'AM5 soğutucu bağlantı noktaları ve işlemci fanı girişi (CPU_FAN)',
    arkaBaglantilar: [],
    montajIpucu: 'Tabanı işlemcinin üzerine ortala. Bağlantıları çapraz sırayla sık ve fan kablosunu CPU_FAN girişine tak.',
    bagimliliklar: ['cpu'],
  },
  aio: {
    ad: 'Sıvı Soğutma (AIO 240mm)',
    gorev: 'Pompa, işlemcinin ısısını alan sıvıyı iki hortum üzerinden kapalı devrede dolaştırır. Radyatördeki iki fan ısıyı havaya aktarır.',
    yuva: 'AM5 pompa bloğu ve üst panelde 240 mm radyatör yuvası',
    arkaBaglantilar: [],
    montajIpucu: 'Radyatörü üste sabitle. Bloğu işlemciye oturt, hortumları kıvırma. Pompa ve fan kablolarını anakart kılavuzuna göre bağla.',
    bagimliliklar: ['cpu'],
  },
}

function port(ad, gorev, montajIpucu, detailOf = 'motherboard') {
  return {
    ad, gorev, montajIpucu, detailOf,
    yuva: detailOf === 'gpu' ? 'Ekran kartı arka braketi' : 'Anakart arka bağlantı paneli',
    arkaBaglantilar: [ad],
    bagimliliklar: [detailOf],
  }
}

function frontPort(ad, gorev, yuva, montajIpucu) {
  return { ad, gorev, yuva, montajIpucu, detailOf: 'chassis', arkaBaglantilar: [], bagimliliklar: [] }
}

export const frontPorts = {
  front_usb_a: frontPort('Ön USB-A',
    'Ön paneldeki iki USB-A portu, bellek ve fare gibi aygıtlara güç sağlar ve veri taşır.',
    'Kasa üst paneli · 2 × USB-A',
    'Ön USB kablosunu anakarttaki USB Header başlığına bağla. Kapalı deliği eksik pime hizala.'),
  front_usb_c: frontPort('Ön USB Type-C',
    'Çift yönlü takılabilen USB-C fişiyle veri ve güç aktarır. Hız ve şarj kapasitesi anakarta bağlıdır.',
    'Kasa üst paneli · USB-C',
    'Ön USB-C kablosunu anakarttaki uyumlu USB Header (Type-E) başlığına bağla.'),
  front_audio: frontPort('Ön ses jakı (3,5 mm)',
    'Kulaklığa analog ses iletir. Uyumlu kulaklık setinin mikrofon sinyalini de alabilir.',
    'Kasa üst paneli · 3,5 mm ses jakı',
    'Kasanın HD AUDIO kablosunu anakarttaki HD_AUDIO başlığına bağla. Eksik pimin yönünü kontrol et.'),
}

export const rearPorts = {
  usb_a: port('USB-A', 'Klavye, fare ve bellek gibi çevre birimlerine güç sağlar ve veri taşır.',
    'Dikdörtgen fişi yuvadaki plastik dilin yönüne göre tak.'),
  usb_c: port('USB-C', 'Veri ve güç taşır. Görüntü aktarımı ve şarj gücü bağlantının desteklediği özelliklere bağlıdır.',
    'Simetrik fişi iki yönde de takabilirsin.'),
  rj45: port('RJ-45 (Ethernet)', 'Bilgisayarı kablo üzerinden yerel ağa bağlar.',
    'Ağ kablosunu mandal yerine oturana kadar it. Çıkarmak için mandala bas.'),
  audio_out: port('Ses çıkışı (yeşil)', 'Bilgisayarın analog sesini kulaklığa veya aktif hoparlöre gönderir.',
    'Kulaklık ya da hoparlör fişini yeşil 3,5 mm jaka tak.'),
  audio_mic: port('Mikrofon girişi (pembe)', 'Mikrofondan gelen düşük seviyeli ses sinyalini alır.',
    'Mikrofon fişini pembe 3,5 mm jaka tak.'),
  audio_in: port('Hat girişi (mavi)', 'Harici bir ses kaynağından hat seviyesinde analog ses alır.',
    'Ses cihazının hat çıkışını mavi 3,5 mm jaka bağla.'),
  motherboard_hdmi: port('Anakart HDMI', 'Dahili grafik biriminin dijital görüntü ve sesini monitöre veya televizyona iletir.',
    'Bu çıkış için işlemcinin dahili grafik desteğini kontrol et.'),
  motherboard_dp: port('Anakart DisplayPort (DP)', 'Dahili grafik biriminden monitöre dijital görüntü ve ses taşır.',
    'Dahili grafik desteğini kontrol et. Fişin kesik köşesini yuvayla hizala.'),
  gpu_hdmi: port('Ekran kartı HDMI', 'Harici ekran kartının ürettiği görüntüyü ve dijital sesi ekrana iletir.',
    'HDMI kablosunu ekran kartının arka braketine tak.', 'gpu'),
  gpu_dp: port('Ekran kartı DisplayPort (DP)', 'Harici ekran kartından monitöre dijital ses ve görüntü aktarır. Uyumlu ekranlarda yüksek yenileme hızlarını destekler.',
    'Kesik köşeyi hizala. Kilitli fişi çıkarırken mandala bas.', 'gpu'),
}

function peripheral(ad, gorev, yuva, montajIpucu) {
  return { ad, gorev, yuva, montajIpucu, detailOf: 'desk', arkaBaglantilar: [], bagimliliklar: [] }
}

export const peripherals = {
  monitor: peripheral('Monitör', 'Bilgisayarın ürettiği görüntüyü gösteren bir çıkış birimidir.',
    'HDMI veya DisplayPort', 'Harici ekran kartı varsa onun çıkışını kullan. Yoksa dahili grafik destekli işlemciyle anakart çıkışını kullanabilirsin.'),
  keyboard: peripheral('Klavye', 'Tuşlara basarak metin ve komut girmeni sağlar.',
    'USB-A', 'Klavye fişini ön veya arka paneldeki boş bir USB-A portuna tak.'),
  mouse: peripheral('Fare', 'El hareketini işaretçi hareketine çevirir. Tıklayarak seçim yapmanı sağlar.',
    'USB-A', 'Ön veya arka panelde boş bir USB-A portu seç.'),
  ethernet_cable: peripheral('Ethernet kablosu', 'Bilgisayar ile ağ anahtarı veya yönlendirici arasında veri taşır.',
    'RJ-45 (LAN)', 'Şeffaf fişin mandalını arka paneldeki ağ yuvasının çentiğiyle hizala.'),
  speaker: peripheral('Hoparlör', 'Bilgisayardan gelen elektrik sinyalini duyulabilir sese dönüştürür.',
    '3,5 mm ses çıkışı', 'Yeşil fişi arkadaki yeşil ses çıkışına veya ön ses jakına tak. Pembe jak mikrofon girişidir.'),
  printer: peripheral('Yazıcı', 'Metin ve görüntüleri kâğıda aktaran bir çıkış birimidir.',
    'USB-A', 'Veri kablosunun dikdörtgen ucunu öndeki veya arkadaki boş bir USB-A portuna tak.'),
}

const modernChipset = 'Modern sistemlerde bu görevler işlemci (CPU) ve platform denetleyicisinde (PCH) birleşir.'

function bridge(ad, gorev, yuva) {
  return {
    ad, gorev: gorev + ' ' + modernChipset, yuva,
    arkaBaglantilar: [],
    montajIpucu: 'Bu blok eski mimariyi gösterir. Anakartla birlikte gelir ve ayrı takılmaz.',
    bagimliliklar: ['motherboard'],
    detailOf: 'motherboard',
  }
}

export const parts = {
  ...peripherals,
  ...frontPorts,
  ...rearPorts,
  northbridge: bridge('Kuzey Köprüsü (Northbridge)',
    'Eski anakartlarda işlemci, RAM ve ekran kartı arasındaki hızlı veri trafiğini yönetirdi.',
    'Anakart · CPU ve RAM hattı'),
  southbridge: bridge('Güney Köprüsü (Southbridge)',
    'Eski anakartlarda SATA diskler, USB ve ses gibi giriş/çıkış bağlantılarını yönetirdi.',
    'Anakart · SATA ve giriş/çıkış bölgesi'),
  cmos_battery: {
    ad: 'BIOS / CMOS Pili (CR2032)',
    gorev: 'Bu 3 V lityum pil, bilgisayar kapalıyken gerçek zamanlı saati ve CMOS belleği besler. Böylece tarih, saat ve CMOS’ta tutulan BIOS ayarları korunur.',
    yuva: 'Anakart · CR2032 düğme pil yuvası',
    arkaBaglantilar: [],
    montajIpucu: 'Harici güç kesikken pil çıkarılırsa tarih, saat ve BIOS ayarları sıfırlanabilir. Bu yuvada pilin artı (+) yüzü dışarı bakar.',
    bagimliliklar: ['motherboard'],
    detailOf: 'motherboard',
  },
  bios_chip: {
    ad: 'BIOS / UEFI Entegresi',
    gorev: 'Flash ROM, BIOS/UEFI yazılımını saklar. Bu yazılım açılışta donanımı test eder (POST) ve işletim sisteminin yükleyicisini başlatır. Ayarlar klasik sistemlerde pille beslenen CMOS bellekte, modern sistemlerde ise genellikle kalıcı bellekte saklanır.',
    yuva: 'Anakart · 8 bacaklı SOIC Flash ROM',
    arkaBaglantilar: [],
    montajIpucu: 'Entegre anakarta lehimlidir. Köşedeki nokta ilk bacağı gösterir. CMOS pilini çıkarmak Flash ROM’daki yazılımı silmez.',
    bagimliliklar: ['motherboard'],
    detailOf: 'motherboard',
  },
  f_panel: {
    ad: 'Ön Panel Pinleri (F_PANEL)',
    gorev: 'Kasanın ön yüzündeki Güç tuşu, Reset düğmesi, güç ışığı (Power LED) ve disk etkinlik ışığı (HDD LED) kabloları bu pin grubuna bağlanır.',
    yuva: 'Anakartın sağ alt köşesi · 9 pin',
    arkaBaglantilar: [],
    montajIpucu: 'Anakart kılavuzundaki şemayı izle. Güç ve Reset anahtarlarında yön fark etmez. LED uçlarında artı (+) ve eksi (−) işaretlerini eşleştir.',
    bagimliliklar: ['motherboard'],
    detailOf: 'motherboard',
  },
  psu: {
    ad: 'Güç kaynağı (PSU)',
    gorev: 'Prizden gelen alternatif akımı bilgisayar parçalarının kullandığı doğru akıma dönüştürür.',
    yuva: 'Kasanın altındaki ATX güç kaynağı bölmesi',
    arkaBaglantilar: ['IEC C14 güç girişi (C13 fiş)', 'Açma (I) ve kapatma (O) anahtarı'],
    montajIpucu: 'Güç girişi arkaya bakacak şekilde monte et. Montaj bitince Arka Panel’de girişe dokunarak C13 fişi tak ve şalteri I konumuna getir.',
    bagimliliklar: [],
  },
  motherboard: {
    ad: 'Anakart',
    gorev: 'İşlemci, bellek ve diğer parçaları birbirine bağlar. Aralarında veri iletimini sağlar.',
    yuva: 'Kasa tepsisindeki ATX yükseltme vidaları',
    arkaBaglantilar: [
      'USB-A (mavi ve siyah)', 'USB-C', 'RJ-45 ağ girişi', 'HDMI', 'DisplayPort',
      'Ses çıkışı (yeşil)', 'Mikrofon girişi (pembe)', 'Ses girişi (mavi)',
    ],
    montajIpucu: 'Arka bağlantıları kasa açıklığıyla, vida deliklerini de yükseltme vidalarıyla hizala.',
    bagimliliklar: [],
  },
  cpu: {
    ad: 'İşlemci (CPU)',
    gorev: 'Programların komutlarını işler, hesaplama yapar ve diğer parçaların çalışmasını yönetir.',
    yuva: 'AM5 işlemci soketi',
    arkaBaglantilar: [],
    montajIpucu: 'Köşedeki üçgeni soketin yön işaretiyle eşleştir. İşlemciyi bastırmadan yerine bırak.',
    bagimliliklar: ['motherboard'],
  },
  thermal_paste: {
    ad: 'Termal Macun',
    gorev: 'İşlemci kapağı ile soğutucu tabanı arasındaki mikroskobik boşlukları doldurur. Isının soğutucuya geçişini kolaylaştırır.',
    yuva: 'İşlemcinin metal ısı dağıtıcı yüzeyi',
    arkaBaglantilar: [],
    montajIpucu: 'Soğutucuda hazır macun varsa yenisini ekleme. Aksi hâlde üreticinin önerdiği miktarı temiz yüzeye uygula.',
    bagimliliklar: ['cpu'],
  },
  cooler: coolers.air,
  ram1: bellek(1),
  ram2: bellek(2),
  ssd: {
    ad: 'M.2 SSD',
    gorev: 'İşletim sistemini, programları ve dosyaları saklar. Güç kesildiğinde de verileri korur.',
    yuva: 'M.2 2280 yuvası (PCIe, NVMe)',
    arkaBaglantilar: [],
    montajIpucu: 'Çentikli ucu yuvaya hafif eğik yerleştir. Diğer ucu aşağı indirip vidayla sabitle.',
    bagimliliklar: ['motherboard'],
  },
  sata_hdd: {
    ad: '3,5 inç SATA HDD',
    gorev: 'Dosyaları dönen manyetik plakalar üzerinde kalıcı olarak saklar. Okuma ve yazma kafaları plakalara erişir.',
    yuva: 'Alt ön disk yuvası · 3,5 inç',
    arkaBaglantilar: [],
    montajIpucu: 'Diski kızaklara sabitle. Dar SATA veri ucunu anakarta, geniş SATA güç ucunu güç kaynağına bağla.',
    bagimliliklar: ['motherboard', 'psu'],
  },
  gpu: {
    ad: 'Ekran kartı (GPU)',
    gorev: 'Grafik işlemlerini yapar ve oluşturduğu görüntüyü monitöre gönderir.',
    yuva: 'PCIe x16 genişleme yuvası',
    arkaBaglantilar: ['HDMI', '3 adet DisplayPort'],
    montajIpucu: 'Görüntü çıkışlarını kasa arkasına yönelt. Kartı uzun PCIe yuvasına düz indir ve arka braketi sabitle.',
    bagimliliklar: ['motherboard'],
  },
  power: {
    ad: 'Güç bağlantısı',
    gorev: 'Güç kaynağından anakarta 24 pinli, işlemciye ise 8 pinli bağlantı üzerinden enerji taşır.',
    yuva: '24 pinli ATX anakart girişi ve 8 pinli EPS işlemci girişi',
    arkaBaglantilar: [],
    montajIpucu: 'Fişlerin mandallarını yuvalarla hizala. İşlemci için CPU veya EPS yazan kabloyu kullan.',
    bagimliliklar: ['psu', 'motherboard'],
  },
}

// Keşif ayrıntılarını bağımsız montaj adımı veya POST gereksinimi olarak sayma.
export const assemblyIds = Object.keys(parts).filter(id => !parts[id].detailOf)

export function partData(id, coolerType = 'air') {
  return id === 'cooler' ? coolers[coolerType] : parts[id] ?? null
}

export function isMounted(id, installed) {
  return Object.hasOwn(peripherals, id) || Object.hasOwn(frontPorts, id) || installed.includes(parts[id]?.detailOf ?? id)
}
