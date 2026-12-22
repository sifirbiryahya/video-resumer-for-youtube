# Video Resumer for YouTube — YouTube için Video Devam Ettirici

YouTube videolarında kalınan yeri hatırlayıp sonraki açılışta oradan devam ettiren Chrome eklentisi.

## Teknik kurallar

- Manifest V3, düz HTML/CSS/JavaScript. Framework, npm, build adımı yok.
- Sadece `https://www.youtube.com/watch` sayfalarında çalışır.
  - YouTube tek sayfalı uygulama olduğu için content script `https://www.youtube.com/*` üzerine yüklenir,
    ama yalnızca adres `/watch` olduğunda iş yapar (`yt-navigate-finish` ile sayfa geçişleri izlenir).
- İzinler sadece: `storage`, `alarms` ve `host_permissions: ["https://www.youtube.com/*"]`. Başka izin ekleme.
- Konsol log'ları `[Video Resumer]` ön ekiyle yazılır.
  - `VR.log` normal log'dur, varsayılan kapalı; `storage.js` → `VERBOSE_LOGS = true` ile açılır.
  - `VR.warn` / `VR.error` her zaman görünür (bağlam geçersiz, video bulunamadı, storage hatası).
  - Commit'te `DEBUG = false` ve `VERBOSE_LOGS = false` kalır.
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
- Ayarlar ayrı `settings` anahtarında (varsayılanlar `storage.js` → `DEFAULT_SETTINGS`):
  `{ "expireDays": 30, "autoResume": true, "minWatchSec": 30, "deleteOnFinish": true }`.
  Seçenekler: `expireDays` 7/30/90, `minWatchSec` 15/30/60. Ayarlar sayfası `options/`.
  content.js ayarları `chrome.storage.onChanged` ile canlı okur; kodda sabit 30 sn / gün yazılmaz.
- Storage erişimi `storage.js` üzerinden yapılır (content script, popup ve background ortak kullanır).

## Otomatik silme

- Kural tek yerde, `storage.js` → `cleanup()`: `şimdi − updatedAt > expireDays × 24 saat` ise kayıt silinir.
- Çalıştığı yerler: günlük `cleanup` alarmı (background), `runtime.onStartup`, kurulum ve popup'ın her açılışı.
- Kayıtlı videoya tekrar girilince `touchVideo()` sadece `updatedAt`'i yeniler; `time` değişmez.
- Popup'taki "X gün sonra silinir" ve alt bilgi aynı `expireDays` değerini kullanır, 30 sabit yazılmaz.
- `storage.js` başındaki `DEBUG` true iken süre 1 dakika, alarm dakikada bir. **Commit'te `DEBUG = false` kalır.**

## Yedekleme

- Ayarlar sayfasında "Dışa aktar" / "İçe aktar". Biçim:
  `{ "app": "video-resumer", "version": 1, "exportedAt": "<ISO>", "settings": {...}, "videos": {...} }`.
- `parseBackup()` dosyayı yan etkisiz doğrular. Tek bir kayıt ya da ayar bozuksa tüm dosya reddedilir, hiçbir şey yazılmaz.
- `importBackup()` birleştirir: yeni video eklenir, iki tarafta varsa `updatedAt`'i yeni olan kalır.
  Geçerli ayarlar da geri yüklenir.

## Devam ettirme

- Kayıtlı video açılınca (`autoResume` açıksa) kayıtlı saniyeye atlanır ve oynatıcının sol altında 5 sn'lik bildirim çıkar.
- Kayıt, YouTube'un kendi konumuna (geçmiş linkindeki `t=`, yenilemede YouTube'un devamı) üstün gelir.
  Tek istisna: YouTube dışından açılan `t=`'li link (paylaşılan zaman damgası; referrer youtube değil,
  yenileme/geri-ileri değil, SPA geçişi değil). Oynatıcı zaten kayda ±3 sn yakınsa sarılmaz, sadece bildirim çıkar.
- Atladıktan sonraki 4 sn içinde YouTube geri sararsa tekrar atlanır; kullanıcı tıklar/tuşa basarsa bu koruma bırakılır.
- Reklam bitene kadar beklenir. Atlamadan sonra 10 sn izlenmeden reklam girerse atlama reklamdan sonra tekrarlanır.
  Reklam bittikten sonra yeni kaynak yüklenene kadar (en çok 1,5 sn) elementin değerleriyle kayıt/silme yapılmaz.
  Oynatılan medyanın süresi kayıttaki süreyle (±2 sn) eşleşmeden atlanmaz; böylece reklam veya eski video sarılmaz.
- "Baştan başla" videoyu 0'a alır ve kaydı siler.
- Popup'tan açılan link: `autoResume` açıksa `t=` eklenmez (atlama ve bildirim content.js'ten gelir),
  kapalıysa `&t=<saniye>s` ile açılır.
- Bildirim DOM'u `createElement`/`createElementNS` ile kurulur; YouTube Trusted Types kullandığı için `innerHTML` yok.
- Türkçe ayrılma eki ("12:34'ten") son okunan sayıya göre seçilir; ekler `timeSuffix*` mesajlarında durur.

## Dil desteği (i18n)

- İki dil: Türkçe ve İngilizce. Chrome `_locales` sistemi kullanılır:
  `_locales/tr/messages.json`, `_locales/en/messages.json`, `default_locale: "en"`.
- Extension adı, açıklaması ve arayüzdeki **tüm** yazılar `messages.json`'dan gelir.
  - Manifest'te `__MSG_anahtar__`.
  - JS'de `chrome.i18n.getMessage("anahtar")`.
  - HTML'de `data-i18n="anahtar"` (metin) ve `data-i18n-title`, `data-i18n-placeholder`, `data-i18n-aria-label` (öznitelik);
    `common/i18n.js` → `applyI18n()` bunları doldurur (popup ve ayarlar sayfası).
- Kodun içine sabit kullanıcı metni yazılmaz. Yeni metin = iki dosyaya da yeni anahtar.

## Tasarım

- Referans: `design/` klasörü (Stitch HTML çıktıları + `DESIGN.md`):
  - `screen-1-saved-videos` — kayıtlı videolar listesi
  - `screen-2-settings` — ayarlar
  - `screen-3-empty-state` — boş durum
  - `screen-4-resume-toast` — video sayfasındaki "devam et" bildirimi
- Tasarımda "Kaldığım Yer" yazan yerler yeni isimle (i18n'den gelen extension adı) değiştirilir.
- Vurgu rengi `#FF0000`, arka plan `#0F0F0F`, font Inter. Popup 380×600 px.
- Popup ve ayarlar sayfası `prefers-color-scheme`'e uyar: koyu tema tasarımdaki hal,
  açık tema `common/theme.css` içindeki `@media (prefers-color-scheme: light)` değişkenleri.
  Renkler hep CSS değişkenlerinden gelir. YouTube'daki bildirim (`content.css`) her zaman koyu kalır.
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
popup/popup.html, popup.css, popup.js
options/options.html, options.css, options.js  # ayarlar sayfası (options_ui, sekmede açılır)
common/theme.css     # popup ve ayarların ortak font, renk değişkenleri, reset
common/i18n.js       # applyI18n()
icons/icon16.png, icon48.png, icon128.png   # kullanıcı sağlar, Claude çizmez
fonts/InterVariable.woff2, LICENSE.txt      # Inter (OFL), paket içinden yüklenir
_locales/en/messages.json
_locales/tr/messages.json
design/              # sadece referans, pakete girmez
docs/                # README ekran görüntüleri + social-preview.png (sadece CC lisanslı Blender filmleriyle, README'de atıf var), pakete girmez
PRIVACY.md           # gizlilik açıklaması (tr + en), pakete girmez
README.md            # GitHub sayfası: özellikler + elle kurulum (tr + en), pakete girmez
LICENSE              # MIT, pakete girmez
pack.ps1             # mağaza ZIP'ini dist/ altına üretir, pakete girmez
dist/                # ZIP çıktısı (git dışı)
```

## Paketleme (Chrome Web Store)

- `powershell -ExecutionPolicy Bypass -File pack.ps1` → `dist/video-resumer-<version>.zip`.
- Script izin listesiyle çalışır: sadece eklenti dosyaları pakete girer. Yeni bir eklenti dosyası/klasörü
  eklenirse `pack.ps1` içindeki `$include` listesine de eklenmeli.
- Yollar `/` ile yazılır (`Compress-Archive` kullanılmaz). Sürüm `manifest.json`'dan okunur.
- `pack.ps1` UTF-8 BOM ile kaydedilir (Windows PowerShell 5.1 Türkçe karakterleri bozmasın diye).

## Çalışma şekli

- Her faz sonunda ne yapıldığı ve nasıl test edileceği madde madde yazılır.
- Test: `chrome://extensions` → Geliştirici modu → "Paketlenmemiş öğe yükle" → proje kökü.
- Git commit mesajları kısa ve Türkçe.
- Commit mesajlarına "Co-Authored-By: Claude", "Generated with Claude Code" gibi **hiçbir Claude imzası eklenmez**.
