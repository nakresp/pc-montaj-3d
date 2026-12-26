# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-26
**Mevcut Aşama:** V3 tamamlandı

## Tamamlananlar
- [x] Prosedürel ATX kasa, açılır yan cam, montaj vidaları, kasa içi güç/veri kabloları, 8 kamera açısı ve patlatılmış görünüm kuruldu.
- [x] 11 bileşenli bağımlılık motoru, Hava / 240 mm Sıvı soğutma seçici, sökme kuralları, ön panel Güç / Reset / LED ve yumuşak kapanış akışı tamamlandı.
- [x] Kuzey/Güney Köprüsü, BIOS/UEFI entegresi, CR2032 pil, F_PANEL, 17 arka port ve 4 fiziksel ön panel portu (`front_usb_a`, `front_usb_c`, `front_audio`) Türkçe kartlar ve `Yakınlaş` odağıyla doğrulandı.
- [x] `100dvh` taşmasız Liquid Glass arayüze `Bileşen Rafı` / `Dış Bağlantılar` sekmeleri, 6 çevre birimi port bağlama/sökme kontrolleri ve öğretmen sunumu için `Tümünü Bağla` eklendi.
- [x] Ön panel güç modülüne `AC Güç Kablosu (Tak / Çıkar)` ve `PSU Şalteri (0 Kapalı / I Açık)` göstergeleri eklendi; enerjisiz açılış ve yanlış görüntü portu (GPU varken anakarta monitör takma) Liquid Glass uyarıları doğrulandı.
- [x] Kamera çubuğuna `Arka I/O` ve `Masa Görünümü` hızlı açıları eklendi; canlı CanvasTexture monitör ekranı BIOS/POST ve `SİSTEM HAZIR` aşamalarını gösteriyor.
- [x] Web Audio ses motoru, `prefers-reduced-motion: reduce`, 29 birim/sahne testi, üretim derlemesi ve `320×568`–`1920×1080` arası 8 çözünürlükte kaydırma çubuksuz düzen ile `>= 44×44px` dokunmatik hedefler doğrulandı.

## Kritik Kararlar ve Bilinen Sorunlar
- `Bileşen Rafı` (11 parça) ve `Dış Bağlantılar` (6 çevre birimi) sekmeleri `state.deskMode` ile senkron çalışır; Keşif ve montaj oturumları çevre birimi ile AC/şalter durumlarını ayrı tutar.
- `connectPeripheral(id, portId)`, `disconnectPeripheral(id)` ve `connectAllPeripherals()` hem 3D sahnedeki 21 fiziksel porttan hem de Liquid Glass kart ve hızlı eylem çubuğundan yönetilir.
- Harici GPU takılıyken anakart görüntü çıkışları engellenir ve mevcut anakart monitör bağlantısı sinyal kaybeder (`no-signal`).
- `connectPowerCable()`, `disconnectPowerCable()` ve `togglePsuSwitch()` enerji zincirini denetler; güç kesildiğinde fanlar, LED’ler, bekleyen Reset ve kapatma onayı anında durur.
- CSS geçişleri yalnızca GPU dostu `transform` ve `opacity` kullanır; hover olayları hızlı yoldan yalnızca sahne ipucunu günceller.
- Tek parça Three.js çıktısı nedeniyle Vite paket boyutu uyarısı bilgi amaçlıdır (gzip ~193 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. Yeni sürüm (V4) istenirse `F_PANEL` ön panel kablolarının pin bazlı tek tek bağlanması ve yanlış pin tanı senaryolarını `SPEC.md` içinde tanımla.
