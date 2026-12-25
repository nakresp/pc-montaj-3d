# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** V2 yakınlaştırma, ses ve montaj vidaları tamamlandı

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, güç uçları, açılır cam ve altı kamera açısı kuruldu.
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
- [x] V2 Adım 2 ile macun uygulaması ve SATA HDD montajı bağımsız raf adımları oldu. Rehberli mod macunsuz soğutucuyu engelliyor, serbest modda POST aşırı ısınma uyarısı veriyor.
- [x] Anakartta seçilebilir 9 pinli F_PANEL, Ön Panel kamerası, fiziksel Reset düğmesi, sabit güç LED’i ve depolamaya bağlı etkinlik LED’i eklendi.
- [x] Güç düğmesi kapanış onayı istiyor. Onayla fanlar ve LED’ler yavaşça kapanıyor. Reset montajı koruyarak 450 ms sonra POST’u tekrarlıyor.
- [x] `zoomIn()`, `zoomOut()`, `focusPart(id)` ve `resetCamera()` eklendi. Keşifte anakart ayrıntısına veya arka porta çift tıklamak o parçayı merkezler. Klavyede +/− ve Home kullanılabilir.
- [x] Web Audio ilk etkileşimde başlar. Montaj, macun, sökme, seçim, uyarılar, cam ve patlatma sesleri, POST bipleri ve kapanışta veya Reset sırasında azalan fan uğultusu harici dosya kullanmaz.
- [x] Anakart, PSU, GPU, M.2 ve HDD vidaları tam yerleşmede görünür, patlatmada parçayla taşınır ve `uninstall(id)` ile gizlenir. Bağımlı parçalar önce sökülür.
- [x] 19 Node testi ve üretim derlemesi geçti. Chrome’da 1000 Hz başarı bipi, arıza kodları ve sessiz mod doğrulandı. Ses açıkken hava ve AIO soğutmada yaklaşık 60 FPS ölçüldü (M1 Pro, 1440×900).

## Kritik Kararlar ve Bilinen Sorunlar
- Rafta 11 adım var. Macun için CPU, HDD için anakart ve PSU gerekir. SSD veya HDD yeterlidir. İkisi de yoksa POST önyükleme uyarısı verir.
- `triggerPower()`, `state.shutdownPrompt`, `confirmShutdown(true/false)` ve `triggerReset()` kasa düğmelerini yönetir. `reset()` montajı sıfırlar.
- `toggleMute()` (M), `setMuted(bool)` ve `isMuted()` tüm sesleri yönetir. GPU eksikliği bir uzun ve üç kısa bip verir, tek başına açılışı engellemez.
- Kaydırma tekerleği serbesttir. Kamera kasa sınırına ulaştığında yakınlaştırma mercekle devam eder.
- Varsayılan tip `air`. `controller.state.coolerType` modlar arasında korunuyor. İki model de aynı `cooler` kimliğini kullanıyor.
- `<= 1120px` tablet/mobil ekranlarda bilgi, uyarı ve POST kartları 3D sahnenin üzerine binmek yerine kendi satırına (`grid-area: cards`) yerleşir; `ResizeObserver` 3D kasayı üst sahnede tam görünür tutar.
- CSS geçişleri yalnızca `transform` ve `opacity` kullanır; işaretçi hover olayları hızlı yoldan (`fast-path`) yalnızca sahne ipucunu güncelleyerek 60 FPS akıcılığını korur.
- Tek parça Three.js çıktısı nedeniyle Vite paket boyutu uyarısı bilgi amaçlı sürüyor (gzip ~181 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. V2 Adım 3 için F_PANEL kablolarının tek tek bağlanması ve yanlış pin tanılarının kapsamını `SPEC.md` içinde netleştir.
