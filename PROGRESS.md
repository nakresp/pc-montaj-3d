# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** Adım 3 tamamlandı

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, sekiz bileşen, güç uçları, açılır cam ve beş kamera açısı kuruldu.
- [x] Türkçe parça verileri, ışınla seçim, vurgu ve geri alınabilir patlatılmış görünüm hazırlandı.
- [x] `src/logic/assemblyEngine.js` bağımlılıkları, yanlış sıra gerekçelerini, çalışma modlarını ve POST sonuçlarını yönetiyor.
- [x] Rehberli modda yuva parıltısı, iki montaj modunda kamera odağı, yerine oturma hareketi ve PSU örtüsünün geçici saydamlığı eklendi.
- [x] 3D güç tuşu ve test düğmesi aynı POST işlemini çağırıyor. Tam kurulumda yedi fan, halka ışıkları ve anakart LED'i doğrulandı.
- [x] `node --test test/*.test.js` ve `npm run build` geçti. Chrome'da dokuz raf öğesi yuvalarından takıldı, mod değişimi ve montaj ortasında sıfırlama sınandı.
- [x] 320×568 ile 1920×1080 arasında yedi ekran boyutu kontrol edildi. Chrome / Apple M1 Pro / 1440×900 tam kurulumda fanlar dönerken 60 FPS ölçüldü.

## Kritik Kararlar ve Bilinen Sorunlar
- Keşif tam kasa gösterir. Rehberli ve Serbest aynı oturumdaki montajı paylaşır. Sıfırlama ve mod geçişi yarım kalan takma işlemini iptal eder.
- POST için PSU, anakart, CPU, soğutucu, en az bir RAM ve tek işlemde bağlanan 24/8 pinli `power` gerekir. GPU ve SSD eksiklikleri uyarıdır.
- Test çubuğu ilk engelleyici hatayı gösterir. API tüm hataları ve uyarıları verir. Vite paket boyutu uyarısı sürüyor (gzip yaklaşık 167 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. `agy` ile Adım 4'e geç. `frontend-design` kullanarak geçici test çubuğunu tek ekran Bento parça rafı ve Liquid Glass bilgi/POST kartlarıyla değiştir. Son UX cilasını `impeccable` ile yap.
2. `src/main.js` içindeki `testPanel(runtime.api)` yerine yeni arayüzü aynı controller ile başlat. Canvas, sahne ölçümü ve kare döngüsünü koru. İkinci bir sahne oluşturma.
3. `controller.subscribe(fn)` anında durum verir ve aboneliği sonlandıran işlev döndürür. `controller.state` alanları arasında mode, phase, installed, installing, selectedId, selectedPart, hoveredId, camera, doorOpen, exploded, feedback ve post var.
4. `setMode('explore' | 'guided' | 'free')`, `reset()`, montajda `reset({ assembled: true })`, `canInstall(id)`, `selectPart(id)` ve `await install(id)` kullan. Raf verileri `src/data/parts.js` içindedir. Yerleşme tamamlanana kadar yeni montaj başlatma.
5. `setExploded(bool)` Keşif modunda çalışır. `toggleDoor()` ve `setCamera(id)` hazır. Kamera kimlikleri general, board, psu, gpu, rear.
6. `runPost()` sonucu ok, status, message, errors ve warnings alanlarını içerir. 3D güç tuşu için de abonelikten gelen `state.post` değerini göster. `powerOff()` kurulumu korur.
