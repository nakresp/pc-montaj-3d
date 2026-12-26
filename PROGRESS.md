# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-26
**Mevcut Aşama:** V3 Adım 1 tamamlandı

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, açılır yan cam, montaj vidaları, 6 hazır kamera açısı ve patlatılmış görünüm kuruldu.
- [x] `src/logic/assemblyEngine.js` 11 bileşenli bağımlılık kurallarını (termal macun ve 3,5 inç SATA HDD dahil), sökme sırasını ve POST arıza tanılarını yönetiyor.
- [x] Anakart üzerinde Kuzey/Güney Köprüsü, SOIC-8 BIOS/UEFI entegresi, CR2032 pil, 9 pinli F_PANEL ve 17 fiziksel arka I/O portu Türkçe bilgi kartlarıyla doğrulandı.
- [x] `100dvh` taşmasız Liquid Glass arayüzde 11 parçalı Bento rafı tüm masaüstü ve akıllı tahta çözünürlüklerinde kaydırma çubuksuz (`scrollHeight === clientHeight`) çalışıyor.
- [x] Soğutucu kontrolüne `Hava Soğutma / Sıvı Soğutma` seçici eklendi; montaj modlarında soğutucu takılıyken değiştirilmek istendiğinde Türkçe sökme yönlendirmesi gösteriliyor.
- [x] Ön panel modülüne `Güç / POST` yanına kalıcı `Reset` düğmesi ile `Power LED` ve depolamaya duyarlı `HDD LED` anlık durum göstergeleri eklendi.
- [x] Sistem çalışırken Güç tuşuna 2. basışta açılan Liquid Glass `Kapatma Onayı` (`İptal` / `Kapat`) penceresi ve yumuşak kapanış akışı tamamlandı.
- [x] Kamera çubuğuna `-` / `+` (`zoomOut` / `zoomIn`) ve `Sıfırla` (`resetCamera`), Keşif bilgi kartına `Yakınlaş` (`focusPart`), üst bara Türkçe `Sesi Kapat / Sesi Aç` (`toggleMute`) eklendi.
- [x] V2'de Web Audio, azaltılmış hareket ve 7 çözünürlükte arayüz kontrolleri doğrulandı.
- [x] Keşifte iki USB-A, USB-C ve 3,5 mm ön ses jakı seçilebiliyor. Vurgulama, üstten odak ve Türkçe USB Header / HD_AUDIO açıklamaları eklendi.
- [x] ATX, EPS, PCIe, SATA veri ve SATA güç kabloları iki uç takılınca görünür. Sökme ve patlatma sırasında gizlenir. Mevcut 11 adım korundu.
- [x] Arka panelde IEC C13 fiş, C14 girişi ve I/O şalteri etkileşimli. Enerji yokken ön düğme yalnızca tık sesi ve Türkçe uyarı verir. Güç kesilince fanlar, LED’ler ve bekleyen yeniden başlatma durur.
- [x] V3'te 25 test ve üretim derlemesi geçti. Chrome, Apple M1 Pro, 1440×900 ölçümünde cam açıkken, kapalıyken ve başarılı POST sonrasında 60 FPS görüldü.

## Kritik Kararlar ve Bilinen Sorunlar
- `state.ac_power_cable` ve `state.psuSwitchOn` başlangıçta false. Keşif ayrı, Rehberli ve Serbest ortak durum kullanır. Sıfırlama ve PSU sökümü ikisini de temizler.
- API'de `connectPowerCable()`, `disconnectPowerCable()`, `togglePsuSwitch()`, `isPowerCableConnected()` ve `isPsuSwitchOn()` var. ATX/EPS fişlerinin takılması için raftaki güç bağlantısı adımı hâlâ gerekli.
- Rafta 11 adım bulunur; macun için CPU, HDD için anakart + PSU gerekir. Rehberli modda macunsuz soğutucu engellenir; serbest modda POST aşırı ısınma uyarısı verir.
- Keşif modunda Hava ve Sıvı (240 mm AIO) soğutma serbestçe incelenir; montaj modlarında soğutucu takılıyken tip değişimi önce sökme yönlendirmesi verir.
- `triggerPower()`, `state.shutdownPrompt`, `confirmShutdown(true/false)` ve `triggerReset()` ön panel güç döngüsünü; `reset()` ise montaj oturumunu sıfırlar.
- `HDD LED` yalnızca POST başarılıyken ve `M.2 SSD` veya `SATA HDD` takılıysa etkinlik üretir; depolamasız açılışta `Disk Yok` durumunda kalır.
- CSS geçişleri yalnızca GPU dostu `transform` ve `opacity` kullanır; hover olayları hızlı yoldan (`fast-path`) yalnızca sahne ipucunu günceller.
- Tek parça Three.js çıktısı nedeniyle Vite paket boyutu uyarısı sürüyor (gzip ~185 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. V3 Adım 2 için F_PANEL kablolarının tek tek bağlanmasını ve yanlış pin tanı senaryolarını `SPEC.md` içinde tanımla.
