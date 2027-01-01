# Bir Rampa Yeter mi?

![CI](https://github.com/sayhakilic61/bir-rampa-yeter-mi/actions/workflows/ci.yml/badge.svg)
![Lisans](https://img.shields.io/badge/Lisans-T%C3%BCm%20Haklar%C4%B1%20Sakl%C4%B1-8A2BE2)

Bazen yetmez: bir sonraki köşede yine kaldırım vardır. Mahalleni çiz, yüksek kaldırımı, merdiveni, kaldırıma park edilen yeri işaretle. Araç, eldeki bütçeyle **hangi onarımlar birlikte yapılırsa** tekerlekli sandalyedeki birine en çok yolun açıldığını bulur ve belediyeye dilekçe taslağı yazar.

**Dene:** https://sayhakilic61.github.io/bir-rampa-yeter-mi/

🌍 **[Read this page in English](#english)**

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

---

## English

**Is one ramp enough?**

Often it is not: the next corner has a kerb too. Draw your neighbourhood and mark the high kerbs, the steps and the pavements that cars block. The tool finds **which repairs, done together** within a budget, open the most places to somebody in a wheelchair, and drafts a petition to the municipality. The page and the petition are in Turkish.

### Why "together"?

In the invented sample neighbourhood, with a budget of 6 points, out of every 100 places that a walking person can reach:

| | Reachable |
|---|---|
| Manual wheelchair, today | 22 |
| Same budget, repairs picked one by one | 50 |
| Same budget, repairs picked together | 94 |

Some repairs in the plan open nothing on their own. Looked at one by one they seem useless, yet they are the link in the middle of the route.

### How it works

- It counts the kinds of places within reach of each home: health centre, pharmacy, market, bus stop, school, park. A home weighs as much as the people who live there.
- A branch-and-bound search picks the repairs. If it hits its step limit, the page says that the result may not be the best.
- The order of the work is chosen so that the steps in between help as many people as possible, too.
- **Tests:** in 120 random neighbourhoods the plan has the same reach and the same cost as a separate calculation that tries every set of repairs.

### Limits

- The map is a 7×7 sketch. It does not measure real streets, slopes or widths.
- Points are not prices; they say how hard repairs are compared with each other.
- It does not replace measuring on site, an accessibility expert or the word of disabled neighbours. It has not been tested with wheelchair users.
- The petition is a draft and not legal advice. It refers to Turkish law.

### Privacy and running it

Network access is switched off by CSP and the map stays in your browser. Open `index.html`; run the tests with `node --test tests/*.test.js` (Node.js 20+).

### Licence

**All rights reserved.** The code is here to be read and reviewed. It may not be copied, changed, distributed or used in other projects without written permission; see [LICENSE](LICENSE). Anyone may use the live page for free.
