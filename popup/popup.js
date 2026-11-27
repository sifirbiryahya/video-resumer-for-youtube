// Kayıtlı videolar listesi, arama ve silme (DAY_MS, getExpireMs vb. storage.js'ten)
const THUMB_URL = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const WATCH_URL = (id, time) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${time}s`;

const msg = (key, subs) => chrome.i18n.getMessage(key, subs);
const lang = chrome.i18n.getUILanguage();

const els = {
  count: document.getElementById("saved-count"),
  listView: document.getElementById("list-view"),
  emptyView: document.getElementById("empty-view"),
  search: document.getElementById("search-input"),
  list: document.getElementById("video-list"),
  noResults: document.getElementById("no-results"),
  clearAll: document.getElementById("clear-all-btn"),
  template: document.getElementById("row-template"),
  dialog: document.getElementById("confirm-dialog"),
  confirmText: document.getElementById("confirm-text"),
  footerNote: document.getElementById("footer-note")
};

// Sıralı kayıtlar: [{ id, title, channel, time, duration, updatedAt }]
let entries = [];
// Ayarlardan gelen silinme süresi (ms)
let expireMs = getExpireMs(DEFAULT_SETTINGS);

// data-i18n özniteliklerini messages.json'dan doldur
function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = msg(el.dataset.i18n);
  });

  // [veri özniteliği, hedef öznitelik]
  const attrs = [
    ["data-i18n-title", "title"],
    ["data-i18n-placeholder", "placeholder"],
    ["data-i18n-aria-label", "aria-label"]
  ];
  for (const [dataAttr, attr] of attrs) {
    root.querySelectorAll(`[${dataAttr}]`).forEach((el) => {
      el.setAttribute(attr, msg(el.getAttribute(dataAttr)));
    });
  }
}

// 125 -> "02:05", 3725 -> "1:02:05"
function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// updatedAt + silinme süresine göre kalan gün yazısı
function expiresText(updatedAt) {
  const days = Math.max(0, Math.ceil((updatedAt + expireMs - Date.now()) / DAY_MS));
  if (days === 0) return msg("expiresToday");
  if (days === 1) return msg("expiresInOneDay");
  return msg("expiresInDays", [String(days)]);
}

function countText(n) {
  return msg(n === 1 ? "savedCountOne" : "savedCountOther", [String(n)]);
}

function buildRow(entry) {
  const row = els.template.content.firstElementChild.cloneNode(true);
  applyI18n(row);
  row.dataset.id = entry.id;

  const img = row.querySelector(".thumb__img");
  img.src = THUMB_URL(entry.id);
  img.alt = entry.title;
  img.addEventListener("error", () => (img.hidden = true), { once: true });

  const ratio = entry.duration > 0 ? Math.min(1, entry.time / entry.duration) : 0;
  row.querySelector(".thumb__duration").textContent = formatTime(entry.duration);
  row.querySelector(".thumb__progress").style.width = `${(ratio * 100).toFixed(1)}%`;

  row.querySelector(".video-row__title").textContent = entry.title;
  row.querySelector(".video-row__channel").textContent = entry.channel;
  row.querySelector(".video-row__progress").textContent = msg("rowProgress", [
    formatTime(entry.time),
    formatTime(entry.duration)
  ]);
  row.querySelector(".video-row__expires").textContent = expiresText(entry.updatedAt);
  return row;
}

// Arama metnine göre listeyi çiz
function renderList() {
  const query = els.search.value.trim().toLocaleLowerCase(lang);
  const visible = query
    ? entries.filter((e) => `${e.title} ${e.channel}`.toLocaleLowerCase(lang).includes(query))
    : entries;

  els.list.replaceChildren(...visible.map(buildRow));
  els.noResults.hidden = visible.length > 0;
}

// Önce süresi geçenleri sil, sonra storage'dan oku, ekranı seç ve çiz
async function render() {
  await cleanup();
  const [videos, settings] = await Promise.all([getAll(), getSettings()]);
  expireMs = getExpireMs(settings);
  els.footerNote.textContent = msg("footerNote", [String(settings.expireDays)]);

  entries = Object.entries(videos)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  els.count.textContent = countText(entries.length);
  const isEmpty = entries.length === 0;
  els.emptyView.hidden = !isEmpty;
  els.listView.hidden = isEmpty;
  if (!isEmpty) renderList();
}

function openVideo(id) {
  const entry = entries.find((e) => e.id === id);
  if (entry) chrome.tabs.create({ url: WATCH_URL(entry.id, entry.time) });
}

// Satır tıklama ve sil butonu
els.list.addEventListener("click", async (e) => {
  const row = e.target.closest(".video-row");
  if (!row) return;
  if (e.target.closest(".btn-row-delete")) {
    await deleteVideo(row.dataset.id);
    await render();
    return;
  }
  openVideo(row.dataset.id);
});

// Klavye ile satırı açma
els.list.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("video-row")) {
    e.preventDefault();
    openVideo(e.target.dataset.id);
  }
});

els.search.addEventListener("input", renderList);
els.search.form.addEventListener("submit", (e) => e.preventDefault());

// Hepsini sil: önce popup içindeki onay kutusu
els.clearAll.addEventListener("click", () => {
  els.confirmText.textContent = msg("confirmText", [String(entries.length)]);
  els.dialog.returnValue = "";
  els.dialog.showModal();
});

// Kutunun dışına tıklayınca vazgeç
els.dialog.addEventListener("click", (e) => {
  if (e.target === els.dialog) els.dialog.close("cancel");
});

els.dialog.addEventListener("close", async () => {
  if (els.dialog.returnValue !== "confirm") return;
  await deleteAll();
  els.search.value = "";
  await render();
});

document.documentElement.lang = lang;
applyI18n();
render();
