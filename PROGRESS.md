# Proje İlerleme Durumu

**Son Güncelleme:** 2026-12-25
**Mevcut Aşama:** V1 tamamlandı (Adım 1–5)

## Tamamlananlar
- [x] Vite, Vanilla JS ve Three.js ile prosedürel ATX kasa, sekiz bileşen, güç uçları, açılır cam ve beş kamera açısı kuruldu.
- [x] Türkçe parça verileri, ışınla seçim, vurgu ve geri alınabilir patlatılmış görünüm hazırlandı.
- [x] `src/logic/assemblyEngine.js` bağımlılıkları, yanlış sıra gerekçelerini, çalışma modlarını ve POST tanı sonuçlarını yönetiyor.
- [x] Rehberli modda yuva parıltısı, kamera odağı, yerine oturma hareketi, PSU örtüsü saydamlığı ve 3D güç tuşu POST entegrasyonu tamamlandı.
- [x] `100dvh` taşmasız donanım laboratuvarı arayüzü, antrasit stüdyo paleti (mint ana vurgu + kehribar destek rengi), 3 mod geçişi, `tabular-nums` sayaçlar, modüler Bento parça rafı ve Liquid Glass bilgi/uyarı/POST kartları kuruldu.
- [x] Adım 5 UX cilası tamamlandı: 4px/8px boşluk ölçeği, 5 adımlı tipografi, WCAG AA kontrast (`>= 5.4:1`), tüm çözünürlüklerde `>= 44×44px` dokunmatik hedefler, `Escape` klavye/odak dönüşü, `Yeniden Başlat` ve başlangıç `skeleton`/boş durumları doğrulandı.
- [x] `node --test test/*.test.js`, `npm run build`, `prefers-reduced-motion: reduce`, 60 FPS fan dönüş testi ve `320×568`–`1920×1080` arası 7 çözünürlükte 3D sahneyi kapatmayan yerleşim doğrulandı.

## Kritik Kararlar ve Bilinen Sorunlar
- `<= 1120px` tablet/mobil ekranlarda bilgi, uyarı ve POST kartları 3D sahnenin üzerine binmek yerine kendi satırına (`grid-area: cards`) yerleşir; `ResizeObserver` 3D kasayı üst sahnede tam görünür tutar.
- CSS geçişleri yalnızca `transform` ve `opacity` kullanır; işaretçi hover olayları hızlı yoldan (`fast-path`) yalnızca sahne ipucunu güncelleyerek 60 FPS akıcılığını korur.
- Tek parça Three.js çıktısı nedeniyle Vite paket boyutu uyarısı bilgi amaçlı sürüyor (gzip ~171 kB).

## Sıradaki Adım (Sonraki Oturum Başlangıcı)
1. V1 kapsamı tamamlandı ve sınıf/akıllı tahta kullanımına hazır (`npm run dev` veya `npm run preview`).
2. İsteğe bağlı V2 geliştirmeleri gündeme gelirse önce `SPEC.md` kapsamını güncelle (ör. etkileşimli kablo yönlendirme, termal macun/vida adımları veya değerlendirme raporu çıktısı).
