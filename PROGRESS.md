# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** Adım 4 tamamlandı

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, sekiz bileşen, güç uçları, açılır cam ve beş kamera açısı kuruldu.
- [x] Türkçe parça verileri, ışınla seçim, vurgu ve geri alınabilir patlatılmış görünüm hazırlandı.
- [x] `src/logic/assemblyEngine.js` bağımlılıkları, yanlış sıra gerekçelerini, çalışma modlarını ve POST sonuçlarını yönetiyor.
- [x] Rehberli modda yuva parıltısı, kamera odağı, yerine oturma hareketi, PSU örtüsü saydamlığı ve 3D güç tuşu POST entegrasyonu tamamlandı.
- [x] Geçici test arayüzü (`test.js`, `test.css`) kaldırıldı; `index.html`, `src/ui/lab.css`, `src/ui/lab.js` ve `src/ui/icons.js` ile `100dvh` taşmasız donanım laboratuvarı arayüzü kuruldu.
- [x] Saf beyaz/siyah içermeyen antrasit stüdyo paleti (mint ana vurgu + kehribar destek rengi), `tabular-nums` adım/yüzde/süre sayaçları, 3 mod geçişi, modüler Bento parça rafı, 5 kamera açısı, Yan Cam/Patlatılmış Görünüm anahtarları ve Liquid Glass bilgi/uyarı/POST kartları bağlandı.
- [x] `node --test test/*.test.js`, `npm run build` ve `320×568`–`1920×1080` arası 7 çözünürlükte taşmasız görsel doğrulama geçti.

## Kritik Kararlar ve Bilinen Sorunlar
- Keşif tam kasa gösterir; Rehberli ve Serbest modlar aynı oturumdaki montajı ve montaj süresini paylaşır, `POST Başarılı` olduğunda süre sayacı kilitlenir.
- `backdrop-filter` (Liquid Glass) yalnızca sahne üzeri odak/bilgi, yanlış montaj uyarısı ve POST tanı kartlarında uygulanır; CSS geçişleri yalnızca `transform` ve `opacity` kullanır.
- Dar ekranlarda (`< 960px`) Bento parça rafı sayfa taşması oluşturmadan tek satır yatay modüler şeride dönüşür. Vite paket boyutu uyarısı sürüyor (gzip ~171 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. `agy` ve `impeccable` skill'ini kullanarak Adım 5'e (UX Cilası & Doğrulama) geç.
2. Akıllı tahta/dokunmatik tıklama ergonomisini, klavye ile tam gezinmeyi (`focus-visible`, sekme sırası, `Escape` ile kart kapatma), `prefers-reduced-motion: reduce` davranışını ve kontrast/erişilebilirlik detaylarını denetleyip son görsel cilayı tamamla.
