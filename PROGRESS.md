# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** V2 Adım 1.5 tamamlandı

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, sekiz bileşen, güç uçları, açılır cam ve beş kamera açısı kuruldu.
- [x] Türkçe parça verileri, ışınla seçim, vurgu ve geri alınabilir patlatılmış görünüm hazırlandı.
- [x] `src/logic/assemblyEngine.js` bağımlılıkları, yanlış sıra gerekçelerini, çalışma modlarını ve POST tanı sonuçlarını yönetiyor.
- [x] Rehberli modda yuva parıltısı, kamera odağı, yerine oturma hareketi, PSU örtüsü saydamlığı ve 3D güç tuşu POST entegrasyonu tamamlandı.
- [x] `100dvh` taşmasız donanım laboratuvarı arayüzü, antrasit stüdyo paleti (mint ana vurgu + kehribar destek rengi), 3 mod geçişi, `tabular-nums` sayaçlar, modüler Bento parça rafı ve Liquid Glass bilgi/uyarı/POST kartları kuruldu.
- [x] Adım 5 UX cilası tamamlandı: 4px/8px boşluk ölçeği, 5 adımlı tipografi, WCAG AA kontrast (`>= 5.4:1`), tüm çözünürlüklerde `>= 44×44px` dokunmatik hedefler, `Escape` klavye/odak dönüşü, `Yeniden Başlat` ve başlangıç `skeleton`/boş durumları doğrulandı.
- [x] `node --test test/*.test.js`, `npm run build`, `prefers-reduced-motion: reduce`, 60 FPS fan dönüş testi ve `320×568`–`1920×1080` arası 7 çözünürlükte 3D sahneyi kapatmayan yerleşim doğrulandı.
- [x] V2 keşfinde NB/SB blokları, modern CPU/PCH açıklamaları ve Arka Panel kamerasında 17 fiziksel portun Türkçe bilgi kartları eklendi.
- [x] CPU yüzeyine ince termal macun, alt ön kızağa kapaklı, etiketli ve SATA uçlu 3,5 inç HDD eklendi. İkisi de patlatılmış görünümde ayrılıyor.
- [x] Kule tipi ve çift fanlı 240 mm AIO arasında bilgi kartından veya `controller.setCooler('air' | 'aio')` ile geçiş yapılabiliyor. POST seçili soğutmanın fanlarını çalıştırıyor.
- [x] Adım 1.5 ile metal tırnaklı CR2032 pili (`cmos_battery`) ve çentikli SOIC-8 Flash ROM (`bios_chip`) eklendi. Keşifte ayrı ayrı seçilip vurgulanıyor ve patlatılmış görünümde anakartla hareket ediyorlar.
- [x] 8 Node testi ve üretim derlemesi geçti. Chrome'da portlar, pil ve BIOS seçimi, AIO ile rehberli montaj ve iki soğutma tipinde POST sırasında yaklaşık 60 FPS doğrulandı (M1 Pro, 1440×900).

## Kritik Kararlar ve Bilinen Sorunlar
- V1'in dokuz adımı ve POST koşulları korunuyor. Köprüler anakarta bağlı, macun CPU ile yerleşiyor. HDD bu aşamada yalnızca Keşif modunda bulunuyor.
- Varsayılan tip `air`. `controller.state.coolerType` modlar arasında korunuyor. İki model de aynı `cooler` kimliğini kullanıyor.
- `<= 1120px` tablet/mobil ekranlarda bilgi, uyarı ve POST kartları 3D sahnenin üzerine binmek yerine kendi satırına (`grid-area: cards`) yerleşir; `ResizeObserver` 3D kasayı üst sahnede tam görünür tutar.
- CSS geçişleri yalnızca `transform` ve `opacity` kullanır; işaretçi hover olayları hızlı yoldan (`fast-path`) yalnızca sahne ipucunu güncelleyerek 60 FPS akıcılığını korur.
- Tek parça Three.js çıktısı nedeniyle Vite paket boyutu uyarısı bilgi amaçlı sürüyor (gzip ~177 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. V2 Adım 2 için termal macun uygulaması ve SATA HDD montajının bağımlılıklarını ve POST etkilerini `SPEC.md` içinde netleştir.
