// Ortak sabitler ve storage yardımcıları (content, popup ve background kullanır)

// Test anahtarı: true iken kayıtlar 1 dakikada silinir, temizlik alarmı dakikada bir çalışır.
// Commit'te false kalmalı.
const DEBUG = false;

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

const VR = {
  LOG_PREFIX: "[Video Resumer]",
  STORAGE_KEY: "videos",
  SETTINGS_KEY: "settings",

  log(...args) {
    console.log(VR.LOG_PREFIX, ...args);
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
    VR.log("eklenti bağlamı geçersiz, sayfayı yenileyin");
  }
  return false;
}

// Hata olursa fallback döndür
async function storageSafely(fn, fallback) {
  if (!storageAvailable()) return fallback;
  try {
    return await fn();
  } catch (err) {
    VR.log("storage hatası:", err?.message || err);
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

// 125 -> "02:05", 3725 -> "1:02:05"
function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// Bir kaydın dokunulmadan kalabileceği süre (ms)
function getExpireMs(settings) {
  return DEBUG ? DEBUG_EXPIRE_MS : settings.expireDays * DAY_MS;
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

// Tüm video kayıtlarını siler (diğer anahtarlara dokunmaz)
function deleteAll() {
  return enqueueWrite(async () => {
    await chrome.storage.local.remove(VR.STORAGE_KEY);
    return true;
  });
}
