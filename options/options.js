// Ayarlar sayfası: her değişiklik hemen kaydedilir; yedekleme
// (getSettings, saveSettings, exportData, parseBackup, importBackup storage.js'ten)
const msg = (key, subs) => chrome.i18n.getMessage(key, subs);

// Segment kontrol: [kapsayıcı id, ayar adı, seçenekler, etiket anahtarı]
const SEGMENTS = [
  ["expire-options", "expireDays", EXPIRE_DAY_OPTIONS, "dayOption"],
  ["min-watch-options", "minWatchSec", MIN_WATCH_OPTIONS, "secOption"]
];

// Anahtar: [buton id, ayar adı]
const SWITCHES = [
  ["auto-resume", "autoResume"],
  ["delete-on-finish", "deleteOnFinish"]
];

const els = {
  exportBtn: document.getElementById("export-btn"),
  importBtn: document.getElementById("import-btn"),
  importFile: document.getElementById("import-file"),
  status: document.getElementById("backup-status")
};

function setChecked(el, on) {
  el.setAttribute("aria-checked", String(on));
}

function buildSegment(containerId, key, options, labelKey, current) {
  const buttons = options.map((value) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "segmented__btn";
    btn.setAttribute("role", "radio");
    btn.textContent = msg(labelKey, [String(value)]);
    setChecked(btn, value === current);
    btn.addEventListener("click", () => {
      buttons.forEach((b) => setChecked(b, b === btn));
      saveSettings({ [key]: value });
    });
    return btn;
  });
  document.getElementById(containerId).replaceChildren(...buttons);
}

// Ekranı ayarlara göre çiz (açılışta ve içe aktarmadan sonra)
function renderSettings(settings) {
  SEGMENTS.forEach(([id, key, options, labelKey]) =>
    buildSegment(id, key, options, labelKey, settings[key])
  );
  SWITCHES.forEach(([id, key]) => setChecked(document.getElementById(id), settings[key]));
}

// Anahtar dinleyicileri bir kez bağlanır
SWITCHES.forEach(([id, key]) => {
  const el = document.getElementById(id);
  el.addEventListener("click", () => {
    const next = el.getAttribute("aria-checked") !== "true";
    setChecked(el, next);
    saveSettings({ [key]: next });
  });
});

// Geri: ayarlar sekmesini kapat
document.getElementById("back-btn").addEventListener("click", () => {
  chrome.tabs.getCurrent((tab) => {
    if (tab) chrome.tabs.remove(tab.id);
    else window.close();
  });
});

// ---------- Yedekleme ----------

function showStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("backup-status--error", isError);
}

// "2026-11-27" (yerel tarih)
function dateStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Dışa aktar: tarihli .json indir (izin gerekmez)
els.exportBtn.addEventListener("click", async () => {
  const data = await exportData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${msg("backupFilePrefix")}-${dateStamp()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus(msg("exportDone", [String(Object.keys(data.videos).length)]));
});

// İçe aktar: önce doğrula, geçersizse hiçbir şeye dokunma
els.importBtn.addEventListener("click", () => els.importFile.click());

els.importFile.addEventListener("change", async () => {
  const file = els.importFile.files[0];
  els.importFile.value = ""; // aynı dosya tekrar seçilebilsin
  if (!file) return;

  const backup = parseBackup(await file.text());
  if (!backup) {
    showStatus(msg("importError"), true);
    return;
  }

  const result = await importBackup(backup);
  if (!result) {
    showStatus(msg("importError"), true);
    return;
  }

  let text = msg("importResult", [String(result.added), String(result.updated)]);
  if (result.settingsRestored) {
    text += ` ${msg("importSettingsRestored")}`;
    renderSettings(await getSettings());
  }
  showStatus(text);
});

async function init() {
  applyI18n();
  renderSettings(await getSettings());
}

init();
