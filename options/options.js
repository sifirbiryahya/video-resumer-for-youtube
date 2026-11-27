// Ayarlar sayfası: her değişiklik hemen kaydedilir
// (DEFAULT_SETTINGS, getSettings, saveSettings storage.js'ten)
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

function setChecked(el, on) {
  el.setAttribute("aria-checked", String(on));
}

function buildSegment(containerId, key, options, labelKey, current) {
  const container = document.getElementById(containerId);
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
  container.replaceChildren(...buttons);
}

function bindSwitch(id, key, current) {
  const el = document.getElementById(id);
  setChecked(el, current);
  el.addEventListener("click", () => {
    const next = el.getAttribute("aria-checked") !== "true";
    setChecked(el, next);
    saveSettings({ [key]: next });
  });
}

// Geri: ayarlar sekmesini kapat
document.getElementById("back-btn").addEventListener("click", () => {
  chrome.tabs.getCurrent((tab) => {
    if (tab) chrome.tabs.remove(tab.id);
    else window.close();
  });
});

async function init() {
  applyI18n();
  const settings = await getSettings();
  SEGMENTS.forEach(([id, key, options, labelKey]) =>
    buildSegment(id, key, options, labelKey, settings[key])
  );
  SWITCHES.forEach(([id, key]) => bindSwitch(id, key, settings[key]));
}

init();
