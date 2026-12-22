<p align="center">
  <img src="icons/icon128.png" width="112" height="112" alt="Video Resumer for YouTube logo">
</p>

<h1 align="center">Video Resumer for YouTube</h1>

<p align="center">
  YouTube'da kaldığın yerden devam et.<br>
  Resume YouTube videos where you left off.
</p>

<p align="center">
  <b><a href="#türkçe">Türkçe</a> · <a href="#english">English</a> · <a href="../../releases/latest">İndir / Download</a></b>
</p>

---

## Türkçe

YouTube videolarında kaldığınız yeri hatırlayan ve videoyu tekrar açtığınızda oradan devam ettiren Chrome eklentisi.

> **Not:** Bu eklenti YouTube'un veya Google'ın resmî ürünü değildir. Bağımsız bir projedir; YouTube ya da Google ile bağlantısı yoktur, onlar tarafından desteklenmez veya onaylanmaz. YouTube, Google LLC'nin ticari markasıdır.

<p>
  <a href="../../releases/latest"><img src="docs/download-tr.png" height="52" alt="Son sürümü indir"></a>
</p>

<p align="center">
  <img src="docs/toast-tr.webp" width="780" alt="Oynatıcıda Big Buck Bunny üzerinde 01:24'ten devam ediliyor bildirimi">
</p>
<p align="center">
  <img src="docs/popup-tr.webp" width="382" alt="Kayıtlı videolar listesi">
  <img src="docs/settings-tr.png" width="382" alt="Ayarlar sayfası">
</p>

<sub>Ekran görüntüleri YouTube'daki gerçek videolarla alındı: [Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ), [Sintel](https://www.youtube.com/watch?v=eRsGyueVLvQ) (© Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), [Spring](https://www.youtube.com/watch?v=WhWc3b3KhnY), [Sprite Fright](https://www.youtube.com/watch?v=_cMxraX_5RE) (© Blender Studio, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Blender'ın bu projeyle bağlantısı yoktur.</sub>

### Özellikler

- İzlediğiniz videonun konumunu otomatik kaydeder ve tekrar açtığınızda oraya atlar.
- Oynatıcının köşesinde kısa bir bildirim gösterir. **Baştan başla** ile videoyu en başa alabilirsiniz.
- Eklenti simgesinden kayıtlı videoların listesine ulaşırsınız. Listede arama yapabilir, tek tek ya da hepsini birden silebilirsiniz.
- Dokunulmayan kayıtlar 7, 30 veya 90 gün sonra kendiliğinden silinir.
- Ayarlar: otomatik devam, en az kaç saniye izlenince kaydedileceği, video bitince kaydın silinmesi.
- Kayıtlar dışa ve içe aktarılabilir, böylece başka bir bilgisayara taşınabilir.
- Türkçe ve İngilizce arayüz, açık ve koyu tema.
- Hiçbir veri bilgisayarınızdan çıkmaz. Ayrıntılar [PRIVACY.md](PRIVACY.md) dosyasında.

### Kurulum

Eklenti Chrome Web Store'da değil, aşağıdaki adımlarla elle kurulur:

1. [Releases](../../releases/latest) sayfasından `video-resumer-x.y.z.zip` dosyasını indirin.
   Releases boşsa yeşil **Code** düğmesinden **Download ZIP** ile de indirebilirsiniz.
2. ZIP'i bir klasöre çıkarın, örneğin `Belgeler\video-resumer`.
3. Chrome'da adres çubuğuna `chrome://extensions` yazın.
4. Sağ üstten **Geliştirici modu**'nu açın.
5. **Paketlenmemiş öğe yükle** düğmesine basın ve `manifest.json` dosyasının bulunduğu klasörü seçin.

Bu kadar. Kurulumdan sonra klasörü silmeyin ve taşımayın, çünkü Chrome eklentiyi o klasörden çalıştırır.
Edge, Brave gibi Chromium tabanlı tarayıcılarda da aynı adımlar geçerlidir (Edge'de adres `edge://extensions`).

### Güncelleme

Yeni sürümü indirip aynı klasörün üzerine çıkarın. Sonra `chrome://extensions` sayfasında eklentinin ↻ (yenile) düğmesine basın. Kayıtlarınız silinmez.

---

## English

A Chrome extension that remembers where you stopped watching a YouTube video and resumes from there next time.

> **Note:** This extension is not an official YouTube or Google product. It is an independent project and is not affiliated with, sponsored by or endorsed by YouTube or Google. YouTube is a trademark of Google LLC.

<p>
  <a href="../../releases/latest"><img src="docs/download-en.png" height="52" alt="Download the latest version"></a>
</p>

<p align="center">
  <img src="docs/toast-en.webp" width="780" alt="Resuming from 01:24 notice on Big Buck Bunny">
</p>
<p align="center">
  <img src="docs/popup-en.webp" width="382" alt="List of saved videos">
  <img src="docs/settings-en.png" width="382" alt="Settings page">
</p>

<sub>Screenshots were taken with real videos on YouTube: [Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ), [Sintel](https://www.youtube.com/watch?v=eRsGyueVLvQ) (© Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), [Spring](https://www.youtube.com/watch?v=WhWc3b3KhnY), [Sprite Fright](https://www.youtube.com/watch?v=_cMxraX_5RE) (© Blender Studio, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Blender is not affiliated with this project.</sub>

### Features

- Saves your position automatically and jumps back to it when you reopen the video.
- Shows a short notice on the player. **Start over** takes the video back to the beginning.
- The toolbar popup lists your saved videos. You can search them and delete one or all of them.
- Entries you don't touch are deleted automatically after 7, 30 or 90 days.
- Settings: auto-resume, minimum watch time before saving, delete when the video ends.
- Export and import your entries to move them to another computer.
- English and Turkish interface, light and dark theme.
- No data ever leaves your computer. See [PRIVACY.md](PRIVACY.md).

### Installation

The extension is not on the Chrome Web Store. Install it manually:

1. Download `video-resumer-x.y.z.zip` from the [Releases](../../releases/latest) page.
   If there is no release yet, use the green **Code** button → **Download ZIP**.
2. Extract the ZIP into a folder, e.g. `Documents\video-resumer`.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the folder that contains `manifest.json`.

Don't delete or move the folder afterwards, because Chrome runs the extension from it.
The same steps work in other Chromium browsers such as Edge and Brave (`edge://extensions` in Edge).

### Updating

Download the new version and extract it over the same folder. Then click the ↻ (reload) button on the extension's card in `chrome://extensions`. Your entries are kept.

---

License: [MIT](LICENSE). Inter font: SIL Open Font License 1.1.
