# Sunucuya yükleme

Oyunu Google Cloud Run'a yükleme rehberi. Arkadaşlar hiçbir şey kurmadan linke girip oda koduyla oynar.

## Antigravity'ye yapıştırılacak mesaj

Projeyi Antigravity'de aç ve şunu gönder:

> SUNUCU-KURULUM.md dosyasını oku ve oyunu Google Cloud Run'a yükle. Önce `gcloud run services list` ile daha önce yüklenmiş `golge-malikanesi` servisi var mı bak. Varsa aynı projeye ve aynı bölgeye güncelle, yeni servis açma. Yoksa proje ve bölgeyi bana sor. Dosyadaki ayarları değiştirme. Ücret çıkarabilecek bir şey açman, yeni proje oluşturman veya bir şey silmen gerekirse önce bana sor. Bitince `npm run kontrol -- <adres>` komutunu çalıştır ve sonucu göster.

## Elle yükleme

Gerekenler: Node.js 22+, [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) ve faturalandırması açık bir Google Cloud projesi.

1. Giriş yap ve projeni seç:

   ```bash
   gcloud auth login
   gcloud config set project PROJE_ID
   ```

2. Eski servisin adına ve bölgesine bak:

   ```bash
   gcloud run services list
   ```

3. Testleri çalıştır:

   ```bash
   npm install
   npm test
   ```

4. Yükle. Bölge farklıysa `europe-west2` yerine onu yaz:

   ```bash
   gcloud run deploy golge-malikanesi --source . --region europe-west2 --max-instances 1 --timeout 3600 --allow-unauthenticated
   ```

5. Komutun verdiği adresi kontrol et:

   ```bash
   npm run kontrol -- https://OYUN-ADRESI
   ```

   Bütün satırlar `[TAMAM]` olmalı.

## Bu ayarlar neden önemli

| Ayar | Neden |
|---|---|
| `--max-instances 1` | Odalar sunucunun belleğinde durur. İkinci kopya açılırsa oyuncular birbirinin odasını bulamaz. |
| `--timeout 3600` | Cloud Run oyun bağlantısını bu süre dolunca keser. Varsayılan 5 dakika, en fazla 60 dakika. Kesilince oyun kendisi yeniden bağlanır. |
| `--allow-unauthenticated` | Arkadaşların Google hesabı olmadan girebilmesi için. Linki bilen herkes açabilir. |

## Bilinmesi gerekenler

- Sunucu yeniden başlarsa veya yeni sürüm yüklenirse süren oyunlar silinir. Oyun oynanırken yükleme yapma.
- Cloud Run'ın aylık ücretsiz kotası var, aşılırsa ücret çıkar. Oyun açık kaldığı sürece sunucu çalışıyor sayılır. Google Cloud'da bütçe uyarısı kurmak iyi olur.
- Skor tablosu isteğe bağlı. `firebase-applet-config.json` olmadan da oyun çalışır. O dosyayı GitHub'a yükleme.

## Başka bir sunucu kullanılacaksa

Render, Railway veya Fly.io gibi yerlerde:

- Derleme komutu: `npm install --include=dev && npm run build`
- Başlatma komutu: `npm start`
- Ortam değişkeni: `HOST=0.0.0.0`
- Sunucu kopyası sayısı: 1
- Sağlık kontrolü adresi: `/api/health`
