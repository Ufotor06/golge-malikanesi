# Gölge Malikanesi | Aşama 1: Eşli kaçış

1894'te geçen, Türkçe, 1–4 kişilik tarayıcı oyunu. Sekiz odada 24 zorunlu adım ve isteğe bağlı Kayıp Mühür soruşturması bulunur. Oda çizimleri üzerinde nesnelere tıklanır. Bu sürüm serbest dolaşımlı 3B oyun değildir.

## Kurulum

Node.js 22 LTS ve npm önerilir. Arşivi açıp package.json bulunan dizinde:

```sh
npm ci
npm run build
npm start
```

Tarayıcıda localhost:8080 adresini açın. Sunucu hem React derlemesini hem de /ws bağlantılarını sunar. Geliştirme sırasında aynı sunucu çalışırken ikinci terminalde `npm run dev` kullanın. Vite, WebSocket trafiğini 8080'e iletir. PORT değişkeni üretim portunu belirler.

Çevrimiçi oyun için tüm oyuncular aynı Node.js sürecine bağlanmalıdır. Yalnızca statik sayfa barındırmak yeterli değildir. Yerel bağlantı varsayılan olarak 127.0.0.1 ile sınırlıdır; K_SERVICE tanımlı olduğunda sunucu tüm ağ arayüzlerini dinler. İnternete açarken HTTPS ve WebSocket yükseltmesini destekleyen bir ters vekil kullanın. Bu paket canlı sunucu içermez.

## Sunucuya yükleme

Arkadaşların linkten oynaması için oyunu Google Cloud Run'a yükleme adımları ve Antigravity'ye yapıştırılacak hazır mesaj: [SUNUCU-KURULUM.md](SUNUCU-KURULUM.md)

Yayındaki adresi 4 oyuncuyla denemek için: `npm run kontrol -- https://OYUN-ADRESI`

## Oynanış

1. Bir oyuncu **Oda Kur** seçer, takma ad ve süre belirler. Diğerleri **Odaya Katıl** ile altı karakterlik kodu girer. Herkes geldikten sonra kurucu başlatır.
2. İlk dört odadaki kanat kayıtlarına tıklayarak değerleri ortak deftere iğneleyin. İlgili kilit başka bir oyuncunun odasındadır. Aynı adlı kaydı bulup kilitteki kuralı uygulayın. Baştaki sıfırlar dahil dört hane girilir. Sohbet ve defter kullanılabilir; sesli konuşma zorunlu değildir.
3. Yeni kanatlar başlangıçtan itibaren açıktır. Kütüphane, Çalışma Odası, Laboratuvar ve Mahzen'deki ana zincirle paralel çalışın. Eşyaları havalandırmadan gönderin; hedef odadaki oyuncu gelen çekmeceden almalıdır. Yanlış odaya giden eşya tekrar gönderilebilir.
4. Ana zincir: kasa, parşömen, imbik, sandık, vanalar, kitaplık, saat ve çıkış. Buna dört yeni odadaki 16 bağımsız kilit eklenir. Kaçış için tüm kanat kilitleri, kapıdaki üç arma, gümüş kulp ve iki parçalı son kod gerekir. İpuçları üç kademelidir; son kademe cevabı değil yöntemi açıklar.
5. Kayıp Mühür bağımsız bir yan vakadır. İlk dört odadaki döner kutuları inceleyin, dört tanık ifadesini karşılaştırın ve beş şüpheliden mazereti olmayanı seçin. Vakayı tamamlamak istiyorsanız çıkıştan önce çözün.

## Oda dağılımı

| Oyuncu | Birinci | İkinci | Üçüncü | Dördüncü |
|---|---|---|---|---|
| 1 | Sekiz oda | | | |
| 2 | Kütüphane, Laboratuvar, Rasathane, Galeri | Çalışma Odası, Mahzen, Müzik Salonu, Atölye | | |
| 3 | Kütüphane, Laboratuvar, Rasathane | Çalışma Odası, Mahzen, Müzik Salonu | Galeri, Atölye | |
| 4 | Kütüphane, Rasathane | Çalışma Odası, Müzik Salonu | Laboratuvar, Galeri | Mahzen, Atölye |

Normal eşli dağılımda yeni kilitlerin 16'sında da kaynak ile kilit farklı oyunculardadır. Her oyuncu en az dört yeni kilide erişir. Tek kişilik modda oda sekmelerinden tüm kayıtlara ve kilitlere geçilebilir.

**Süre:** Zor 90, Standart 150, Rahat 180 dakika. Süresiz modda geri sayım yoktur. 2–3 saat bir tasarım hedefidir; sayacın uzunluğu gerçek oynama süresini garanti etmez.

## Oturum ve oyun kuralları

- Kurallar, erişim, envanter, rastgele değerler ve yanıt kontrolü sunucudadır. Kayıt sadece kaynak odada, işlem kuralı sadece kilitte görünür. Deftere eklenen kayıtlar ve sohbet bilinçli olarak ekiple paylaşılır. Çözülmemiş vakanın suçlusu, kilit yanıtları ve birleşik final kodu durum paketinde yoktur.
- Her turda sıralar, kodlar, saat, tanıklar ve suçlu yeniden üretilir. Dört farklı rakam kullanıldığı için büyüklük sıralamaları tek anlamlıdır. Yeni kilitler birbirine bağlı değildir. Yeniden başlatma, tur ilerlemesini sıfırlar.
- Ağ kesilirse aynı sekme otomatik bağlanır. Sekme depolaması açıksa sayfa yenilendiğinde de oyuncu kendi oturumuna ve son seçili odasına döner. Bağlantı kopması ile **Çıkış** aynı şey değildir. Oyuncu kimliği tek başına geri dönüş için yeterli değildir. Süreli modda sayaç durmaz.
- Acil Oda Devri yalnız çevrimdışı oyuncuların odalarını paylaşır. Kurucu çevrimdışıysa ilk bağlı oyuncu devri yönetir. Dönen oyuncu kendi odalarını geri alır.
- Oturumlar bellektedir. Herkesin bağlantısı kesilirse en az iki saat saklanır; sunucu kapanırsa, yeniden başlarsa veya sekme bilgisi kaybolursa kalıcı geri yükleme yoktur. Firebase oyun kaydı için kullanılmaz.

## Doğrulama

```sh
npm test
npm run build
npx tsc --noEmit
```

tests/gameEngine.test.js temel kuralları ve sınırları denetler. tests/escape.test.js her oyuncu sayısında 32 tur çalıştırır. Ayrı bir çözücü oyunculara gösterilen kayıtlardan ilerler, odayı terk etmeden bağlantıyı kesip geri döner, eşyaları aktarır ve kaçışı doğrular. game/wing.js yeni mekanizmaları, game/puzzles.js ana zinciri, game/roomManager.js oturumları, server.js Express ve ws bağlantılarını yönetir.

## Opsiyonel Firebase Liderlik Tablosu Kurulumu

Oyun, hiçbir Firebase yapılandırması olmadan da tüm Co-op ve Solo özellikleriyle çalışır. Skor tablosunu kendi projenizde açmak isterseniz:

1. `firebase-applet-config.example.json` dosyasını `firebase-applet-config.json` olarak kopyalayıp kendi Firebase Web App değerlerinizi girin (`firebase-applet-config.json` dosyası `.gitignore` içindedir).
2. Firebase Authentication'da **Google Sign-In** sağlayıcısını etkinleştirin.
3. Cloud Firestore (adlandırılmış veritabanı veya `(default)`) oluşturup `firestore.rules` dosyasını yayınlayın. Önceki kuralları kullanan kurulumlarda süre ve ipucu sınırları için bu dosyayı güncelleyin.
