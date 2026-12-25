# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** V2 tamamlandı

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, açılır yan cam, montaj vidaları, 6 hazır kamera açısı ve patlatılmış görünüm kuruldu.
- [x] `src/logic/assemblyEngine.js` 11 bileşenli bağımlılık kurallarını (termal macun ve 3,5 inç SATA HDD dahil), sökme sırasını ve POST arıza tanılarını yönetiyor.
- [x] Anakart üzerinde Kuzey/Güney Köprüsü, SOIC-8 BIOS/UEFI entegresi, CR2032 pil, 9 pinli F_PANEL ve 17 fiziksel arka I/O portu Türkçe bilgi kartlarıyla doğrulandı.
- [x] `100dvh` taşmasız Liquid Glass arayüzde 11 parçalı Bento rafı tüm masaüstü ve akıllı tahta çözünürlüklerinde kaydırma çubuksuz (`scrollHeight === clientHeight`) çalışıyor.
- [x] Soğutucu kontrolüne `Hava Soğutma / Sıvı Soğutma` seçici eklendi; montaj modlarında soğutucu takılıyken değiştirilmek istendiğinde Türkçe sökme yönlendirmesi gösteriliyor.
- [x] Ön panel modülüne `Güç / POST` yanına kalıcı `Reset` düğmesi ile `Power LED` ve depolamaya duyarlı `HDD LED` anlık durum göstergeleri eklendi.
- [x] Sistem çalışırken Güç tuşuna 2. basışta açılan Liquid Glass `Kapatma Onayı` (`İptal` / `Kapat`) penceresi ve yumuşak kapanış akışı tamamlandı.
- [x] Kamera çubuğuna `-` / `+` (`zoomOut` / `zoomIn`) ve `Sıfırla` (`resetCamera`), Keşif bilgi kartına `Yakınlaş` (`focusPart`), üst bara Türkçe `Sesi Kapat / Sesi Aç` (`toggleMute`) eklendi.
- [x] Web Audio prosedürel ses motoru, `prefers-reduced-motion: reduce`, 19 birim/sahne testi, üretim derlemesi ve `320×568`–`1920×1080` arası 7 çözünürlükte `>= 44×44px` dokunmatik hedefler doğrulandı.

## Kritik Kararlar ve Bilinen Sorunlar
- Rafta 11 adım bulunur; macun için CPU, HDD için anakart + PSU gerekir. Rehberli modda macunsuz soğutucu engellenir; serbest modda POST aşırı ısınma uyarısı verir.
- Keşif modunda Hava ve Sıvı (240 mm AIO) soğutma serbestçe incelenir; montaj modlarında soğutucu takılıyken tip değişimi önce sökme yönlendirmesi verir.
- `triggerPower()`, `state.shutdownPrompt`, `confirmShutdown(true/false)` ve `triggerReset()` ön panel güç döngüsünü; `reset()` ise montaj oturumunu sıfırlar.
- `HDD LED` yalnızca POST başarılıyken ve `M.2 SSD` veya `SATA HDD` takılıysa etkinlik üretir; depolamasız açılışta `Disk Yok` durumunda kalır.
- CSS geçişleri yalnızca GPU dostu `transform` ve `opacity` kullanır; hover olayları hızlı yoldan (`fast-path`) yalnızca sahne ipucunu günceller.
- Tek parça Three.js çıktısı nedeniyle Vite paket boyutu uyarısı bilgi amaçlıdır (gzip ~183 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. V3 kapsamı istenirse F_PANEL kablolarının pin bazlı tek tek bağlanması ve yanlış pin tanı senaryolarını `SPEC.md` içinde tanımla.
