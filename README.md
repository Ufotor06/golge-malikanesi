# Gölge Malikanesi — Co-op Kaçış Odası

1894 Viktoryen gotik malikane temalı, **1–4 oyunculu** gerçek zamanlı eşli (Co-op) ve tek kişilik (Solo) Türkçe **2D Point-and-Click Kaçış Odası**.

Oyuncular malikanenin farklı odalarında kilitli başlar: bir odanın duvarındaki semboller diğer odadaki kasanın şifresidir. Bulunan eşyaları pirinç havalandırma boşluğundan göndererek, ipuçlarını ortak not defterine iğneleyerek ve sembollü sohbeti kullanarak süre bitmeden kaçmaya çalışırsınız.

## Öne Çıkan Özellikler

- **4 Özel İllüstrasyonlu Oda:** Kütüphane, Çalışma Odası, Laboratuvar ve Mahzen (`1344×756` PNG yağlı boya sahneler).
- **2–4 Oyunculu Asimetrik Co-op + Solo Modu:**
  - **1 Oyuncu (Solo):** 4 oda arasında serbest geçiş.
  - **2 Oyuncu:** Kanat A (*Kütüphane + Laboratuvar*) ↔ Kanat B (*Çalışma Odası + Mahzen*).
  - **3 Oyuncu:** *Kütüphane* / *Çalışma Odası* / *Laboratuvar + Mahzen*.
  - **4 Oyuncu:** Her oyuncu tek bir odada kilitli başlar.
- **Pirinç Havalandırma Hattı:** Bulunan eşyaları (Kırmızı Mercek, Asit Çözücü, Saat Anahtarı, Armalar, Gümüş Kulp) odalar arasında gerçek zamanlı gönderme ve teslim alma.
- **Ortak İpucu Not Defteri & Canlı Sohbet:** Tek tıkla ipucu iğneleme ve sohbette 8 özel SVG simya sembolünü paylaşma.
- **5 Adımlı Görselli Kaşif Rehberi:** İsteğe bağlı, her an **Rehberi Geç** ile atlanabilen başlangıç rehberi (lobiden veya oyun içinden tekrar açılabilir).
- **3 Kademeli İpucu Sistemi & Web Audio Sesler:** Hafif ipucundan tam çözüme uzanan ipucu defteri ve harici ses dosyasına ihtiyaç duymayan sentezlenmiş efektler.
- **Oyun İçi Çıkış ve Host Devri:** Onay penceresiyle temiz çıkış, bağlantı kopmasında otomatik geri bağlanma ve Acil Oda Devri.
- **Opsiyonel Liderlik Tablosu:** İstenirse Firebase Auth (Google Girişi) ve Cloud Firestore ile kaçış rekorlarını kaydetme (oyunun kendisi girişsiz çalışır).

## Yerelde Çalıştırma

Gereksinimler: **Node.js 22+**

```bash
npm install
npm run build
npm start
```

Uygulama `http://localhost:8080` adresinde açılır.

### Geliştirme & Test

```bash
# Birim testleri (bulmaca zinciri, oda dağılımı, asimetrik ipuçları, temiz çıkış)
npm test

# Güvenlik kuralları lint kontrolü
npm run lint:rules
```

## Opsiyonel Firebase Liderlik Tablosu Kurulumu

Oyun, hiçbir Firebase yapılandırması olmadan da tüm Co-op ve Solo özellikleriyle çalışır. Skor tablosunu kendi projenizde açmak isterseniz:

1. `firebase-applet-config.example.json` dosyasını `firebase-applet-config.json` olarak kopyalayıp kendi Firebase Web App değerlerinizi girin (`firebase-applet-config.json` dosyası `.gitignore` içindedir).
2. Firebase Authentication'da **Google Sign-In** sağlayıcısını etkinleştirin.
3. Cloud Firestore (adlandırılmış veritabanı veya `(default)`) oluşturup `firestore.rules` dosyasını yayınlayın.

## Proje Yapısı

- `server.js` — Express + WebSocket (`ws`) sunucusu (`/api/health`, `/ws`, `/images`)
- `game/puzzles.js` — Rastgele bulmaca üretimi, doğrulama ve 3 kademeli ipucu motoru
- `game/roomManager.js` — Oda oturumları, asimetrik durum projeksiyonu, havalandırma ve temiz çıkış yönetimi
- `src/` — React + TypeScript + Vanilla CSS arayüzü, Web Audio sentezleyici ve oyun bileşenleri
- `public/images/` — 4 oda ve 2 rehber illüstrasyonu
- `tests/gameEngine.test.js` — Otomatik oyun motoru birim testleri
- `firestore.rules` & `firebase-blueprint.json` — Opsiyonel liderlik tablosu şema ve güvenlik kuralları
