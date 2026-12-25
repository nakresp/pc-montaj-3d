# Proje Kuralları ve Tasarım Standartları (pc-montaj-3d)

## 1. İş Akışı, Araç Rolleri ve Oturum Hafızası
- Her yeni oturumda ilk olarak `AGENTS.md`, `SPEC.md` ve `PROGRESS.md` dosyalarını oku; doğrudan `PROGRESS.md` içindeki "Sıradaki Adım" maddesinden devam et.
- **Görev Ayrımı:** 3D sahne, prosedürel bileşen geometrileri, montaj kural motoru (*state machine*) ve POST mantığı `codex` ile; arayüz yerleşimi, Liquid Glass/Bento bileşenleri ve son UX cilası `agy` (`frontend-design` -> `impeccable`) ile yürütülür.
- Değişiklikleri küçük, doğrulanabilir adımlarla yap; kapsam dışı dosyalara dokunma.
- **Kök-Neden Hata Ayıklama:** Hata çıktığında tahminle yama yapma; hatayı gözlemle, kök nedeni izole et, en küçük düzeltmeyi uygula. Aynı hata 2 denemede çözülmezse dur ve kısa teşhis sun.
- **Oturum Sonu Güncellemesi:** Kullanıcı "PROGRESS.md'yi güncelle" dediğinde yalnızca tamamlananları, değişen kritik kararları/bilinen sorunları ve bir sonraki net adımı güncelle. `PROGRESS.md` dosyasını 40 satırın altında tut.

## 2. Modern Arayüz Standartları (Öğrenci ve Akıllı Tahta Odaklı)
- **Zemin ve Renk:** Saf beyaz (`#FFFFFF`) ve saf siyah (`#000000`) zemin kullanma. Göz yormayan yumuşak nötr veya derin stüdyo tonları seç; tüm arayüzü 1 ana vurgu + 1 destek rengi etrafında kur.
- **Tek Ekran Disiplini:** Taşmasız tek ekran (*viewport-locked*) yerleşim kullan; gereksiz iç içe scrollbar oluşturma. Dokunmatik/akıllı tahta kullanımına uygun yeterli tıklama alanları bırak.
- **Yerleşim ve Derinlik:** Modüler Bento parça kartları ve 4px/8px boşluk ölçeği kullan. Kalın gölgeler yerine `1px` düşük opaklıklı kenarlıklar ve yalnızca odak/bilgi panellerinde ölçülü `backdrop-blur` (Liquid Glass) uygula.
- **Tipografi:** Süre, adım sayısı, montaj yüzdesi ve teknik değerlerde mutlaka `font-variant-numeric: tabular-nums` kullan.
- **Durumlar:** Yükleme (`skeleton`), boş durum, yanlış montaj uyarısı ve mobil/tablet kırılımını varsayılan olarak tasarla.

## 3. 3D Sahne ve Etkileşim Kuralları
- **Tek Odak:** Tüm sahne tek bir 3D ATX bilgisayar kasası etrafında döner; harici ağır `.glb` dosyası yerine temiz, okunabilir prosedürel Three.js geometrileri kullan.
- **Kamera Kontrolü:** `OrbitControls` içinde `enableDamping = true` açık, `enableZoom = false` (scroll kilitleme yasak) olsun; yakınlaşma/odaklanma için hazır kamera açıları (Genel, Anakart, PSU, Ekran Kartı) ve yumuşak kamera geçişi kullan.
- **Işık ve Performans:** 3 noktalı yumuşak stüdyo ışığı kur. CSS geçişlerinde yalnızca GPU dostu `transform` ve `opacity` (60 FPS) kullan; `prefers-reduced-motion: reduce` aktifse animasyonları sadeleştir.

## 4. Kesin Yasaklar
- Varsayılan yapay zeka şablonu (beyaz zemin + mor gradyan + klişe kartlar) üretme.
- İstenmeden ağır fizik motoru veya gereksiz UI kütüphaneleri ekleme.
- Mobilde veya akıllı tahtada taşan sabit genişlikler (`fixed px`) bırakma.

## Çıktı ve Token Tasarrufu Kuralı
- Uzun giriş, teorik açıklama ve satır satır kod anlatımı yapma.
- Görev bitince yalnızca değişen dosya adlarını ve en fazla 4 maddelik kısa özet yaz.
- Kodu kısaltma veya özellik atlama; yalnızca sohbet çıktısını kısa tut.
