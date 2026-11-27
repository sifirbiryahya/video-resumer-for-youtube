# Video Resumer for YouTube — YouTube için Video Devam Ettirici

YouTube videolarında kalınan yeri hatırlayıp sonraki açılışta oradan devam ettiren Chrome eklentisi.

## Teknik kurallar

- Manifest V3, düz HTML/CSS/JavaScript. Framework, npm, build adımı yok.
- Sadece `https://www.youtube.com/watch` sayfalarında çalışır.
  - YouTube tek sayfalı uygulama olduğu için content script `https://www.youtube.com/*` üzerine yüklenir,
    ama yalnızca adres `/watch` olduğunda iş yapar (`yt-navigate-finish` ile sayfa geçişleri izlenir).
- İzinler sadece: `storage`, `alarms` ve `host_permissions: ["https://www.youtube.com/*"]`. Başka izin ekleme.
- Konsol log'ları `[Video Resumer]` ön ekiyle yazılır.
- Kod yorumları kısa ve Türkçe.

## Veri

- Tüm veri `chrome.storage.local` içinde, `videos` anahtarlı tek bir objede tutulur.
- Obje video ID'si ile anahtarlanır:

```json
{
  "videos": {
    "dQw4w9WgXcQ": {
      "title": "Video başlığı",
      "channel": "Kanal adı",
      "time": 125,
      "duration": 212,
      "updatedAt": 1764250000000
    }
  }
}
```

- `time` ve `duration` saniye, `updatedAt` milisaniye (`Date.now()`).
- Ayarlar ayrı `settings` anahtarında: `{ "expireDays": 30 }` (varsayılanlar `storage.js` → `DEFAULT_SETTINGS`).
- Storage erişimi `storage.js` üzerinden yapılır (content script, popup ve background ortak kullanır).

## Otomatik silme

- Kural tek yerde, `storage.js` → `cleanup()`: `şimdi − updatedAt > expireDays × 24 saat` ise kayıt silinir.
- Çalıştığı yerler: günlük `cleanup` alarmı (background), `runtime.onStartup`, kurulum ve popup'ın her açılışı.
- Kayıtlı videoya tekrar girilince `touchVideo()` sadece `updatedAt`'i yeniler; `time` değişmez.
- Popup'taki "X gün sonra silinir" ve alt bilgi aynı `expireDays` değerini kullanır, 30 sabit yazılmaz.
- `storage.js` başındaki `DEBUG` true iken süre 1 dakika, alarm dakikada bir. **Commit'te `DEBUG = false` kalır.**

## Dil desteği (i18n)

- İki dil: Türkçe ve İngilizce. Chrome `_locales` sistemi kullanılır:
  `_locales/tr/messages.json`, `_locales/en/messages.json`, `default_locale: "en"`.
- Extension adı, açıklaması ve arayüzdeki **tüm** yazılar `messages.json`'dan gelir.
  - Manifest'te `__MSG_anahtar__`.
  - JS'de `chrome.i18n.getMessage("anahtar")`.
  - HTML'de `data-i18n="anahtar"` (metin) ve `data-i18n-title`, `data-i18n-placeholder`, `data-i18n-aria-label` (öznitelik);
    popup.js açılışta bunları doldurur.
- Kodun içine sabit kullanıcı metni yazılmaz. Yeni metin = iki dosyaya da yeni anahtar.

## Tasarım

- Referans: `design/` klasörü (Stitch HTML çıktıları + `DESIGN.md`):
  - `screen-1-saved-videos` — kayıtlı videolar listesi
  - `screen-2-settings` — ayarlar
  - `screen-3-empty-state` — boş durum
  - `screen-4-resume-toast` — video sayfasındaki "devam et" bildirimi
- Tasarımda "Kaldığım Yer" yazan yerler yeni isimle (i18n'den gelen extension adı) değiştirilir.
- Vurgu rengi `#FF0000`, arka plan `#0F0F0F`, font Inter. Popup 380×600 px.
- Gradient, gölge, blur ve emoji yok (DESIGN.md'ye bakın).
- Dışarıdan hiçbir şey yüklenmez: Tailwind CDN, Google Fonts, Material Symbols yok.
  Stitch HTML'i düz CSS'e çevrilir, renkler CSS değişkenlerinde; Inter `fonts/` içinden,
  ikonlar inline SVG (Material Symbols path'leri).
- `design/` klasörü sadece referanstır: değiştirilmez ve eklenti paketine girmez.

## Dosya yapısı

```
manifest.json
background.js        # service worker (alarms, temizlik işleri)
content.js           # youtube.com/watch üzerinde çalışan script
content.css          # sayfaya eklenen toast vb. stiller
storage.js           # chrome.storage.local yardımcıları
popup/popup.html
popup/popup.css
popup/popup.js
icons/icon16.png, icon48.png, icon128.png   # kullanıcı sağlar, Claude çizmez
fonts/InterVariable.woff2, LICENSE.txt      # Inter (OFL), paket içinden yüklenir
_locales/en/messages.json
_locales/tr/messages.json
design/              # sadece referans, pakete girmez
```

## Çalışma şekli

- Her faz sonunda ne yapıldığı ve nasıl test edileceği madde madde yazılır.
- Test: `chrome://extensions` → Geliştirici modu → "Paketlenmemiş öğe yükle" → proje kökü.
- Git commit mesajları kısa ve Türkçe.
- Commit mesajlarına "Co-Authored-By: Claude", "Generated with Claude Code" gibi **hiçbir Claude imzası eklenmez**.
