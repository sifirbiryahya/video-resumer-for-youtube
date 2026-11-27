// Ortak sabitler ve storage yardımcıları (content, popup, options ve background kullanır)

// Test anahtarı: true iken kayıtlar 1 dakikada silinir, temizlik alarmı dakikada bir çalışır.
// Commit'te false kalmalı.
const DEBUG = false;

// true: "kaydedildi", "takip ediliyor" gibi normal log'lar görünür. Uyarı ve hatalar her zaman görünür.
const VERBOSE_LOGS = false;

const DAY_MS = 24 * 60 * 60 * 1000;
const DEBUG_EXPIRE_MS = 60 * 1000;
const DEFAULT_SETTINGS = {
  expireDays: 30, // otomatik silme süresi (gün)
  autoResume: true, // kayıtlı saniyeye kendisi atla
  minWatchSec: 30, // bu konumdan önce kaydetme
  deleteOnFinish: true // %95'i geçince kaydı sil
};
// Ayarlar sayfasındaki seçenekler
const EXPIRE_DAY_OPTIONS = [7, 30, 90];
const MIN_WATCH_OPTIONS = [15, 30, 60];

// Yedek dosyası biçimi
const BACKUP_APP = "video-resumer";
const BACKUP_VERSION = 1;
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const VR = {
  LOG_PREFIX: "[Video Resumer]",
  STORAGE_KEY: "videos",
  SETTINGS_KEY: "settings",

  log(...args) {
    if (VERBOSE_LOGS) console.log(VR.LOG_PREFIX, ...args);
  },
  warn(...args) {
    console.warn(VR.LOG_PREFIX, ...args);
  },
  error(...args) {
    console.error(VR.LOG_PREFIX, ...args);
  }
};

// Eklenti yeniden yüklenince eski content script'te chrome.* kullanılamaz
let vrContextWarned = false;
function storageAvailable() {
  try {
    if (chrome.runtime?.id) return true;
  } catch (_) {
    // bağlam geçersiz
  }
  if (!vrContextWarned) {
    vrContextWarned = true;
    VR.warn("eklenti bağlamı geçersiz, sayfayı yenileyin");
  }
  return false;
}

// Hata olursa fallback döndür
async function storageSafely(fn, fallback) {
  if (!storageAvailable()) return fallback;
  try {
    return await fn();
  } catch (err) {
    VR.error("storage hatası:", err?.message || err);
    return fallback;
  }
}

async function readVideos() {
  const data = await chrome.storage.local.get(VR.STORAGE_KEY);
  return data[VR.STORAGE_KEY] || {};
}

async function readSettings() {
  const data = await chrome.storage.local.get(VR.SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(data[VR.SETTINGS_KEY] || {}) };
}

// Yazmalar sırayla çalışır, aynı bağlamdaki kayıtlar birbirini ezmez
let vrWriteQueue = Promise.resolve();
function enqueueWrite(fn) {
  const run = vrWriteQueue.then(() => storageSafely(fn, false));
  vrWriteQueue = run.catch(() => {});
  return run;
}

// ---------- Kayıtlar ----------

// Tüm kayıtlar: { videoId: { title, channel, time, duration, updatedAt } }
function getAll() {
  return storageSafely(readVideos, {});
}

// Tek kayıt veya null
function getVideo(id) {
  return storageSafely(async () => (await readVideos())[id] || null, null);
}

// Kaydı yazar; başarılıysa true
function saveVideo(id, { title, channel, time, duration }) {
  return enqueueWrite(async () => {
    const videos = await readVideos();
    videos[id] = { title, channel, time, duration, updatedAt: Date.now() };
    await chrome.storage.local.set({ [VR.STORAGE_KEY]: videos });
    return true;
  });
}

// Videoya tekrar girildi: sadece updatedAt yenilenir, time korunur
function touchVideo(id) {
  return enqueueWrite(async () => {
    const videos = await readVideos();
    if (!videos[id]) return false;
    videos[id].updatedAt = Date.now();
    await chrome.storage.local.set({ [VR.STORAGE_KEY]: videos });
    return true;
  });
}

// Kayıt varsa siler; silindiyse true
function deleteVideo(id) {
  return enqueueWrite(async () => {
    const videos = await readVideos();
    if (!(id in videos)) return false;
    delete videos[id];
    await chrome.storage.local.set({ [VR.STORAGE_KEY]: videos });
    return true;
  });
}

// Tüm video kayıtlarını siler (diğer anahtarlara dokunmaz)
function deleteAll() {
  return enqueueWrite(async () => {
    await chrome.storage.local.remove(VR.STORAGE_KEY);
    return true;
  });
}

// ---------- Ayarlar ve süre ----------

// Ayarlar (varsayılanlarla birleşik)
function getSettings() {
  return storageSafely(readSettings, { ...DEFAULT_SETTINGS });
}

// Ayarların bir kısmını değiştirir; başarılıysa true
function saveSettings(partial) {
  return enqueueWrite(async () => {
    const settings = { ...(await readSettings()), ...partial };
    await chrome.storage.local.set({ [VR.SETTINGS_KEY]: settings });
    return true;
  });
}

// Bir kaydın dokunulmadan kalabileceği süre (ms)
function getExpireMs(settings) {
  return DEBUG ? DEBUG_EXPIRE_MS : settings.expireDays * DAY_MS;
}

// Süresi geçen kayıtları siler; silinen sayısını döndürür
function cleanup() {
  return enqueueWrite(async () => {
    const [videos, settings] = await Promise.all([readVideos(), readSettings()]);
    const expireMs = getExpireMs(settings);
    const now = Date.now();
    let removed = 0;

    for (const [id, video] of Object.entries(videos)) {
      if (now - (video.updatedAt || 0) > expireMs) {
        delete videos[id];
        removed++;
      }
    }

    if (removed > 0) {
      await chrome.storage.local.set({ [VR.STORAGE_KEY]: videos });
      VR.log("temizlik:", removed, "kayıt silindi");
    }
    return removed;
  }).then((n) => n || 0);
}

// 125 -> "02:05", 3725 -> "1:02:05"
function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// ---------- Yedekleme ----------

// Dışa aktarılacak obje
async function exportData() {
  const [videos, settings] = await Promise.all([getAll(), getSettings()]);
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    videos
  };
}

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isNonNegative = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;

function isValidVideo(v) {
  return isPlainObject(v)
    && typeof v.title === "string"
    && typeof v.channel === "string"
    && isNonNegative(v.time)
    && isNonNegative(v.duration)
    && isNonNegative(v.updatedAt) && v.updatedAt > 0;
}

// Bilinen ayar alanları geçerli mi (bilinmeyen alanlar yok sayılır)
function isValidSettings(s) {
  if (!isPlainObject(s)) return false;
  const checks = {
    expireDays: (v) => EXPIRE_DAY_OPTIONS.includes(v),
    minWatchSec: (v) => MIN_WATCH_OPTIONS.includes(v),
    autoResume: (v) => typeof v === "boolean",
    deleteOnFinish: (v) => typeof v === "boolean"
  };
  return Object.entries(checks).every(([key, ok]) => !(key in s) || ok(s[key]));
}

// Dosya metnini doğrular; geçersizse null (hiçbir şey yazmaz)
function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (_) {
    return null;
  }
  if (!isPlainObject(data) || data.app !== BACKUP_APP || data.version !== BACKUP_VERSION) return null;
  if (!isPlainObject(data.videos)) return null;

  // Tek bir kayıt bile bozuksa tüm dosya reddedilir
  for (const [id, video] of Object.entries(data.videos)) {
    if (!VIDEO_ID_RE.test(id) || !isValidVideo(video)) return null;
  }
  if ("settings" in data && !isValidSettings(data.settings)) return null;

  const videos = {};
  for (const [id, v] of Object.entries(data.videos)) {
    videos[id] = { title: v.title, channel: v.channel, time: v.time, duration: v.duration, updatedAt: v.updatedAt };
  }
  const settings = data.settings ? pickSettings(data.settings) : null;
  return { videos, settings };
}

function pickSettings(s) {
  const out = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (key in s) out[key] = s[key];
  }
  return out;
}

// Birleştirir: yeni video eklenir, iki tarafta da varsa updatedAt'i yeni olan kalır.
// Sonuç: { added, updated, settingsRestored } veya hata olursa false
function importBackup({ videos: incoming, settings }) {
  return enqueueWrite(async () => {
    const videos = await readVideos();
    let added = 0;
    let updated = 0;

    for (const [id, video] of Object.entries(incoming)) {
      if (!videos[id]) {
        added++;
      } else if (video.updatedAt > (videos[id].updatedAt || 0)) {
        updated++;
      } else {
        continue;
      }
      videos[id] = video;
    }

    const changes = { [VR.STORAGE_KEY]: videos };
    const settingsRestored = !!settings && Object.keys(settings).length > 0;
    if (settingsRestored) changes[VR.SETTINGS_KEY] = { ...(await readSettings()), ...settings };

    await chrome.storage.local.set(changes);
    return { added, updated, settingsRestored };
  });
}
