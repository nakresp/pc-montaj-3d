# SPEC: 10. Sınıf 3D Bilgisayar Kasa Montaj Simülatörü (V1)

## 1. Amaç
10. sınıf Bilişim Teknolojileri donanım dersi için öğrencilerin bilgisayar bileşenlerini tanımasını, doğru montaj sırasını kavramasını ve güç/POST arıza mantığını tarayıcıda deneyimlemesini sağlayan etkileşimli 3D laboratuvar uygulaması.

## 2. Teknoloji Yığını
- Vite + Vanilla JavaScript (ES Modules) + Three.js (`OrbitControls`)
- Saf CSS3 (Bento Grid, Liquid Glass, `tabular-nums`, tam ekran duyarlı yerleşim)
- Harici backend veya veritabanı yok; ilerleme yalnızca oturum içi tutulur.

## 3. Kapsam (V1 - 8 Çekirdek Parça + Güç Bağlantısı)
1. **Kasa (ATX):** Yan kapağı açılabilir, anakart yükseltme vidaları ve yuva referansları görünür ana gövde.
2. **Güç Kaynağı (PSU):** Alt bölme montajı.
3. **Anakart (ATX):** CPU soketi, 2x RAM slotu, M.2 yuvası, PCIe x16 yuvası, 24-pin ve 8-pin güç girişleri belirgin.
4. **İşlemci (CPU):** Soket yön işaretiyle hizalanır.
5. **İşlemci Soğutucu:** Fanı POST testinde döner.
6. **RAM (2 Modül):** Çift slot yerleşimi.
7. **M.2 SSD:** Anakart üzeri yatay slot.
8. **Ekran Kartı (GPU):** PCIe x16 yuvasına dikey oturur, fanları POST'ta döner.
9. **Güç Bağlantısı (Basitleştirilmiş V1):** Son adımda tek tıkla 24-Pin Anakart + 8-Pin CPU güç soketleri oturur.

### Kapsam Dışı (V2'ye Bırakılanlar)
- Fizik tabanlı bükülen kablolar, termal macun sürme, vida sıkma animasyonu, kullanıcı girişi/skor tablosu.

## 4. Uygulama Modları
1. **Keşif & Patlatılmış Görünüm:** Tek tuşla tüm parçalar eksenleri boyunca dışarı açılır. Tıklanan parçanın adı, görevi, soket tipi ve montaj ipucu Liquid Glass bilgi kartında görünür.
2. **Rehberli Montaj:** Parça rafından seçilen bileşenin doğru yuvası kasa içinde vurgulanır; tıklanınca yumuşak animasyonla yerine oturur. Yanlış sırada takılmaya çalışılırsa kısa teknik gerekçeyle uyarır.
3. **Serbest Montaj + Güç / POST Testi:** Yönlendirme ipuçları kapanır. Kasa üzerindeki Güç Tuşuna basıldığında:
   - Tüm kritik parçalar ve güç bağlantıları tamamsa fanlar döner, LED'ler yanar, **"POST Başarılı"** ekranı açılır.
   - Eksik parça varsa (ör. RAM yok, soğutucu eksik, 24-pin bağlı değil) gerçek donanım mantığıyla kısa arıza teşhisi gösterir.

## 5. Montaj Bağımlılık Kuralları
- **CPU, RAM, M.2 SSD, GPU:** Önce `Anakart` takılı olmalı.
- **İşlemci Soğutucu:** Önce `CPU` takılı olmalı.
- **Güç Bağlantısı (24-Pin / 8-Pin):** Önce `PSU` ve `Anakart` takılı olmalı.
- **POST Başarısı İçin Zorunlu:** PSU + Anakart + CPU + Soğutucu + en az 1 RAM + Güç Bağlantısı (M.2 SSD veya GPU eksikse uyarı verir / görüntüsüz açılış teşhisi gösterir).

## 6. Adım Planı
1. **Adım 1 (İskelet & 3D Sahne):** Vite + Three.js kurulumu, 3 noktalı ışık, kamera açıları ve prosedürel ATX kasa + 8 bileşenin sahnede konumlandırılması.
2. **Adım 2 (Patlatılmış Görünüm & Parça Seçimi):** Raycasting ile parça seçimi, patlatılmış görünüm (*exploded view*) geçiş animasyonu ve parça bilgi verileri.
3. **Adım 3 (Montaj Motoru & POST Mantığı):** Bağımlılık kural motoru, yuva vurgulama (*highlight*), snap animasyonları ve Güç/POST arıza teşhis sistemi.
4. **Adım 4 (Modern Arayüz & Modlar):** Tek ekran laboratuvar arayüzü, Bento parça rafı, Liquid Glass bilgi/POST kartları, `tabular-nums` sayaçlar ve 3 mod geçişi (`frontend-design`).
5. **Adım 5 (UX Cilası & Doğrulama):** Akıllı tahta/dokunmatik test, `prefers-reduced-motion`, mobil kırılım ve görsel son cila (`impeccable`).

## V2 Adım 1 — Donanım keşfi
- Anakartta kuzey ve güney köprüleri tarihsel görevlerini göstermek için modellenir. Kartlar modern CPU/PCH mimarisini de açıklar.
- Arka Panel kamerasında USB-A/C, RJ-45, üç ses jakı ve anakart ile GPU üzerindeki HDMI/DisplayPort çıkışları ayrı incelenir.
- Termal macun CPU yüzeyinde, 3,5 inç SATA HDD alt ön yuvadadır. Keşifte iki parça da patlatılmış görünümde ayrılır.
- `controller.setCooler('air' | 'aio')` aynı `cooler` kimliğinde kule tipi veya 240 mm sıvı soğutmayı seçer. `controller.state.coolerType` seçimi bildirir. Başarılı POST seçili soğutmanın fanlarını döndürür.
- V1'in dokuz montaj adımı ve POST koşulları korunur. Bu adımda macun sürme ve HDD montajı ayrı kullanıcı işlemleri değildir.

## V2 Adım 2 — Montaj ve ön panel
- Raf 11 adıma çıkar. Termal macun için CPU gerekir. Rehberli modda her iki soğutucu için de macun zorunludur. Serbest modda macunsuz soğutucu POST sırasında aşırı ısınma uyarısı verir.
- SATA HDD için anakart ve PSU gerekir. M.2 SSD veya SATA HDD depolama koşulunu karşılar. İkisi de yoksa POST önyükleme uyarısı verir.
- Anakarttaki dokuz pinli F_PANEL keşif ayrıntısıdır. Üst panelde Güç, Reset, sabit güç ışığı ve depolama etkinlik ışığı bulunur.
- `triggerPower()` kapalıyken POST başlatır, açıkken `state.shutdownPrompt` üzerinden onay ister. `confirmShutdown(true)` yumuşak kapanışı başlatır, `confirmShutdown(false)` iptal eder.
- `triggerReset()` yalnızca çalışan sistemi kısa güç kesintisiyle yeniden başlatır. Montaj korunur. `reset()` montaj oturumunu sıfırlar.
