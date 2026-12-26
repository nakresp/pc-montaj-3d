# 🖥️ PC Montaj 3D — Etkileşimli Bilgisayar Donanım Simülatörü

![Sürüm](https://img.shields.io/badge/sürüm-v3.0.0-blue)
![Three.js](https://img.shields.io/badge/Three.js-3D-black)
![Vite](https://img.shields.io/badge/Vite-Build-646CFF)
![Offline](https://img.shields.io/badge/Offline-Uyumlu-brightgreen)

**PC Montaj 3D**, **NMMTAL Bilişim Teknolojileri Alanı** tarafından Mesleki ve Teknik Anadolu Liseleri **10. sınıf Bilişim Teknolojileri Temelleri (BTT)** dersi için geliştirilmiş, tarayıcı tabanlı ve akıllı tahta uyumlu 3D bilgisayar montaj simülatörüdür.

Harici ses veya ağır 3D model dosyalarına bağımlı olmadan tamamen prosedürel olarak çalışır; 60 FPS akıcılıkta hem web üzerinden hem de internet bağlantısı olmayan sınıflarda kullanılabilir.

---

## ✨ Öne Çıkan Özellikler

### 🔧 Kasa İçi Montaj & Donanım Kuralları
- **Adım Adım ve Serbest Montaj:** Anakart, İşlemci (CPU), Termal Macun, Hava/Sıvı Soğutucu, RAM, M.2 SSD, SATA HDD, Ekran Kartı (GPU) ve Güç Kaynağı (PSU) montajı.
- **Gerçekçi Eğitim Kuralları:** Termal macun sürülmeden soğutucu takılmasına karşı uyarı, parça bağımlılık kontrolleri ve parça yuvaya oturduğunda otomatik beliren statik montaj vidaları.
- **Kasa İçi Kablolama:** 24-pin ATX, 8-pin EPS (CPU), 8-pin PCIe (GPU), SATA veri ve SATA güç kablolarının otomatik kasa içi yerleşimi.
- **Görünüm Modları:** Yan cam açma/kapama, patlatılmış görünüm (Exploded View) ve parçaya yakınlaşma/odaklanma.

### 🔍 Keşif Modu & Anakart Detayları
- Kuzey/Güney Köprüsü, BIOS/CMOS entegresi, CR2032 pil, `F_PANEL` pinleri, arka I/O portları ve kasa ön panel bağlantıları (USB-A, USB Type-C, 3.5 mm jak) için tıklanabilir Türkçe bilgi kartları ve yakınlaştırma.

### 🔌 Dış Çevre Birimleri & Canlı Monitör
- **6 Çevre Birimi:** Monitör, Klavye, Fare, Ethernet (RJ45), Hoparlör ve Yazıcı bağlantıları.
- **Port Doğrulama:** Harici ekran kartı takılıyken monitörün anakart yerine GPU görüntü portuna bağlanması zorunluluğu ve yanlış port uyarıları.
- **Güç Akışı:** AC güç kablosu ve PSU arka şalteri (`0 / I`) kontrolü olmadan sistemin açılmaması.
- **Canlı Monitör Ekranı:** Güç ve kablo durumuna göre *Bekleme*, *Sinyal Yok (No Signal)*, *BIOS/POST Özeti* ve bağlı çevre birimlerini listeleyen *Sistem Hazır* ekranı.

### 🔊 Sıfır Dosyalı Ses Motoru (Web Audio API)
- Harici MP3/WAV dosyası kullanmadan anlık sentezlenen mekanik montaj tıkları, uyarı tonları, fan uğultusu ve gerçekçi **BIOS POST arıza bip kodları** (RAM eksik, GPU eksik, POST başarılı).

### 🖐️ Akıllı Tahta Odaklı Arayüz
- Kaydırma çubuksuz (`100dvh`) Liquid Glass arayüz, en az `44px` dokunmatik buton hedefleri ve öğretmen sunumu için tek tıkla hızlı bağlantı/görünüm açıları.

---

## 🚀 Kurulum ve Çalıştırma

Projeyi yerel bilgisayarında çalıştırmak için **Node.js** kurulu olmalıdır.

```bash
# Depoyu klonla
git clone [https://github.com/nakresp/pc-montaj-3d.git](https://github.com/nakresp/pc-montaj-3d.git)
cd pc-montaj-3d

# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev
```

Üretim (production) derlemesi almak için:

```bash
npm run build
npm run preview
```

---

## 🛠️ Kullanılan Teknolojiler

- **3D Motoru:** [Three.js](https://threejs.org/)
- **Derleyici:** [Vite](https://vitejs.dev/)
- **Ses Sistemi:** Web Audio API (Prosedürel sentez)
- **Arayüz:** Vanilla JavaScript & Modern CSS (Liquid Glass, `100dvh`)

---

## 📌 Sürüm Geçmişi

- **`v1.0`** — Temel 3D kasa montajı, keşif modu, patlatılmış görünüm ve temel sahne kontrolleri.
- **`v2.0`** — Anakart iç detayları (BIOS/CMOS, CR2032, köprüler, `F_PANEL`), termal macun, hava/sıvı soğutma, SATA HDD, statik vidalar, zoom/odaklanma ve Web Audio API ses motoru.
- **`v3.0`** — Ön panel portları, kasa içi otomatik kablolar, PSU arka şalteri & AC güç kablosu, 6 dış çevre birimi, port eşleştirme kuralları ve canlı monitör ekranı.

---

## 🗺️ Yol Haritası

- [ ] **V4 — Arıza Teşhis (Troubleshooting) Modu:** Gerçekçi BTT arıza senaryoları (BIOS pili sıfırlama, RAM/GPU bip kodları, kapalı PSU şalteri, yanlış görüntü portu, macunsuz ısınma).
- [ ] **V5 — Müfredat & Görev Kartları:** 10. sınıf BTT kazanımlarına uygun etkileşimli görevler ve değerlendirme katmanı.

---

## 👨‍🏫 Geliştiren

**NMMTAL Bilişim Teknolojileri Alanı**

---

## 📄 Lisans

Bu proje eğitim amaçlı geliştirilmiştir.

