# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** Adım 2 tamamlandı

## Tamamlananlar
- [x] Adım 1 kapsamında Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, sekiz bileşen ve güç soketleri hazırlandı.
- [x] Füme cam, ön ızgara ve fanlar, PSU örtüsü, üst ve arka bağlantılar, stüdyo yansımaları ve Arka Panel dahil beş kamera açısı eklendi.
- [x] Adım 2 için `src/data/parts.js` içinde sekiz parça ve güç bağlantısının Türkçe görev, yuva, arka bağlantı, montaj ipucu ve bağımlılık verileri hazırlandı.
- [x] Işınla seçim, işaretçi vurgusu, dokunma ve seçim olayları eklendi. Sürükleme seçimi değiştirmiyor.
- [x] Patlatılmış Görünüm tek anahtarla açılıp toplanıyor. Test çubuğu seçili parçanın adını gösteriyor.
- [x] Chrome’da dokuz kayıt, iki güç ucu, boş alanda seçimi kaldırma, hareketi yarıda tersine çevirme ve azaltılmış hareket doğrulandı.
- [x] 320×568 ile 1920×1080 arasında altı ekran boyutu kontrol edildi. İki yerleşimde ayrılan parçaların çakışma ve başlangıç konumuna dönüş testleri geçti.
- [x] Chrome / Apple M1 Pro / 1440×900 testinde açılma ve toplanma sırasında 60 FPS ölçüldü. `npm run build` başarılı.

## Kritik Kararlar ve Bilinen Sorunlar
- Montaj konumları `src/data/layout.js` içinde mm cinsinden korunuyor. +Y yukarı, +Z yan cama, +X kasa önüne bakıyor.
- `src/logic/exploration.js` içindeki `exploration.state` güncel durumu verir. `selectionchange`, `hoverchange` ve `explodedchange` olayları bu durumu `event.detail` ile yayınlar.
- 24 ve 8 pinli uçlar birlikte `power` olarak seçilir. RAM modülleri bağımsızdır. Veri anahtarları sahne kimlikleriyle eşleşir.
- Cam ve çıkış yolundaki kapaklar geçişte gizlenir. Ön panel fanlarla birlikte öne kayar. Toplanınca camın önceki konumu korunur.
- Vite, Three.js içeren JS paketinin 500 kB eşiğini aştığını bildiriyor. Sıkıştırılmış boyut yaklaşık 163 kB.

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. Adım 3'te `bagimliliklar` verisini kullanarak montaj kural motorunu kur. Yuva vurgulama, yerine oturtma ve güç/POST teşhislerini SPEC.md kurallarına göre ekle.
