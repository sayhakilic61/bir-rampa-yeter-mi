# Bir Rampa Yeter mi?

![CI](https://github.com/sayhakilic61/bir-rampa-yeter-mi/actions/workflows/ci.yml/badge.svg)
![Lisans](https://img.shields.io/badge/Lisans-T%C3%BCm%20Haklar%C4%B1%20Sakl%C4%B1-8A2BE2)

Bazen yetmez: bir sonraki köşede yine kaldırım vardır. Mahalleni çiz, yüksek kaldırımı, merdiveni, kaldırıma park edilen yeri işaretle. Araç, eldeki bütçeyle **hangi onarımlar birlikte yapılırsa** tekerlekli sandalyedeki birine en çok yolun açıldığını bulur ve belediyeye dilekçe taslağı yazar.

**Dene:** https://sayhakilic61.github.io/bir-rampa-yeter-mi/

> **EN:** One ramp is often useless: the next corner has a kerb too. Draw your neighbourhood, mark the barriers, and this tool finds the set of repairs that, done together within a budget, opens the most destinations to wheelchair users. It compares that with picking repairs one by one, orders the work, and drafts a petition (Turkish). Exact search, no dependencies, offline, nothing leaves the device.

![Örnek mahalle haritası ve birlikte seçilen onarımlar](docs/ekran.png)

## Neden "birlikte"?

Uydurma örnek mahallede 6 puanlık bütçeyle, yürüyen birinin gidebildiği her 100 yerden:

| | Gidilebilen |
|---|---|
| Elle sürülen sandalye, bugün | 22 |
| Aynı bütçe, onarımlar tek tek seçilirse | 50 |
| Aynı bütçe, onarımlar birlikte seçilirse | 94 |

Plandaki bazı onarımlar tek başına kimseye yol açmaz. Tek tek bakıldığında "gereksiz" görünürler; oysa yolun ortasındaki halka onlardır.

## Nasıl hesaplar?

- Ev, sağlık merkezi, eczane, market, durak, okul ve park arasında, seçilen mesafe içinde gidilebilen yer türleri sayılır. Her ev, yaşayan kişi kadar ağırlık taşır.
- Onarım kümesi dal-sınır aramasıyla seçilir. Arama sınırına takılırsa sonucun kesin olmadığı ekranda yazar.
- Yapım sırası, ara adımlarda da en çok kişiye yol açacak biçimde kurulur.
- **Testler:** 120 rastgele mahallede plan, bütün onarım kümelerini deneyen ve motordan bağımsız yazılmış bir hesapla aynı erişimi ve aynı bedeli verir.

## Sınırlar

- Harita 7×7 köşelik bir taslaktır; gerçek sokakları, eğimi ya da kaldırım genişliğini ölçmez.
- Puanlar belediye fiyatı değildir, onarımların birbirine göre zorluğunu anlatır. Kendi bildiğinle değiştir.
- Yerinde ölçümün, erişilebilirlik uzmanının ya da engelli mahallelinin sözünün yerine geçmez. Tekerlekli sandalye kullanıcılarıyla denenmedi.
- Dilekçe bir taslaktır, hukuki danışmanlık değildir. Dayanak: [5378 sayılı Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5378.htm). Göndermeden önce güncel metne bak.
- Harita yalnızca bu tarayıcıda durur. Tarayıcı verisi silinirse gider: dosyaya kaydet.

## Güvenlik

Ağ bağlantısı CSP ile kapalıdır (`connect-src 'none'`). Açılan dosya alan alan süzülür, metinler `textContent` ile basılır. Örnekteki sokaklar ve kişi sayıları uydurmadır.

## Çalıştırma

`index.html` dosyasını aç. Testler: `node --test tests/*.test.js` (Node.js 20+).

## Lisans

**Tüm Hakları Saklıdır.** Kod yalnızca görüntüleme ve inceleme içindir; yazılı izin olmadan kopyalanamaz, değiştirilemez, dağıtılamaz veya başka projelerde kullanılamaz. Ayrıntılar ve FSEK uyarısı: [LICENSE](LICENSE). Canlı sayfayı kullanmak serbesttir.
