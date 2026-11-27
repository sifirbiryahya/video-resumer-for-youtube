# Gizlilik / Privacy — Video Resumer for YouTube

*Son güncelleme / Last updated: 2026-11-27*

## Türkçe

**YouTube için Video Devam Ettirici** kişisel verilerinizi toplamaz, satmaz ve hiçbir sunucuya göndermez.

**Ne saklanır?** YouTube'da izlediğiniz videolar için yalnızca şunlar:

- video kimliği (URL'deki `v=` değeri), başlık ve kanal adı
- videoda kaldığınız saniye ve videonun süresi
- kaydın son güncellendiği zaman
- eklenti ayarlarınız (silme süresi, otomatik devam vb.)

**Nerede saklanır?** Sadece kendi bilgisayarınızda, Chrome'un eklenti deposunda (`chrome.storage.local`). Veriler hesabınızla senkronize edilmez ve hiçbir yere gönderilmez. Eklentide analiz, reklam veya izleme kodu yoktur.

**Ağ istekleri:** Eklentinin kendi sunucusu yoktur. Popup'taki küçük resimler tarayıcınız tarafından doğrudan YouTube'dan (`i.ytimg.com`) yüklenir. YouTube'u kullanırken de aynı istekler yapılır.

**İzinler:**

- `storage`: kayıtları ve ayarları bilgisayarınızda saklamak için
- `alarms`: süresi dolan kayıtları günde bir kez silmek için
- `https://www.youtube.com/*`: izlediğiniz videonun konumunu okumak ve kaldığınız yere atlamak için

**Yedekleme:** "Dışa aktar" ile oluşturulan dosya yalnızca sizin seçtiğiniz yere indirilir. Eklenti bu dosyayı hiçbir yere göndermez.

**Silme:** Kayıtlar dokunulmadığında ayarladığınız süre sonunda (7, 30 veya 90 gün) otomatik silinir. Hepsini istediğiniz an popup'taki "Hepsini sil" ile silebilirsiniz. Eklentiyi kaldırınca tüm veriler de silinir.

## English

**Video Resumer for YouTube** does not collect or sell your personal data, and it does not send anything to any server.

**What is stored?** Only the following, for videos you watch on YouTube:

- the video ID (the `v=` value in the URL), title and channel name
- the second where you stopped and the video's length
- when the entry was last updated
- your extension settings (auto-delete period, auto-resume, etc.)

**Where is it stored?** Only on your own computer, in Chrome's extension storage (`chrome.storage.local`). It is not synced to your account and is never sent anywhere. The extension contains no analytics, ads or tracking code.

**Network requests:** The extension has no server of its own. Thumbnails in the popup are loaded by your browser directly from YouTube (`i.ytimg.com`), the same requests YouTube itself makes.

**Permissions:**

- `storage`: to keep your entries and settings on your computer
- `alarms`: to delete expired entries once a day
- `https://www.youtube.com/*`: to read the position of the video you're watching and jump back to where you left off

**Backup:** A file created with "Export" is downloaded only to the location you choose. The extension never uploads it.

**Deletion:** Entries you don't touch are deleted automatically after the period you choose (7, 30 or 90 days). You can delete everything at any time with "Delete all" in the popup. Uninstalling the extension removes all of its data.
