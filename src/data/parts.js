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

export const parts = {
  psu: {
    ad: 'Güç kaynağı (PSU)',
    gorev: 'Prizden gelen alternatif akımı bilgisayar parçalarının kullandığı doğru akıma dönüştürür.',
    yuva: 'Kasanın altındaki ATX güç kaynağı bölmesi',
    arkaBaglantilar: ['Üç uçlu AC güç girişi', 'Açma (I) ve kapatma (O) anahtarı'],
    montajIpucu: 'Güç kablosu takılı değilken güç girişini kasanın arkasına çevir ve vida deliklerini hizala.',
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
  cooler: {
    ad: 'İşlemci soğutucusu',
    gorev: 'İşlemcinin ısısını metal kanatlara aktarır. Fan, kanatların arasından hava geçirerek ısıyı uzaklaştırır.',
    yuva: 'AM5 soğutucu bağlantı noktaları ve işlemci fanı girişi (CPU_FAN)',
    arkaBaglantilar: [],
    montajIpucu: 'Tabanı işlemcinin üzerine ortala. Bağlantıları çapraz sırayla sık ve fan kablosunu CPU_FAN girişine tak.',
    bagimliliklar: ['cpu'],
  },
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
