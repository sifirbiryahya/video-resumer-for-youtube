// Ortak sabitler ve storage yardımcıları (content, popup ve background kullanır)
const VR = {
  LOG_PREFIX: "[Video Resumer]",
  STORAGE_KEY: "videos",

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

// Tüm video kayıtlarını siler (diğer anahtarlara dokunmaz)
function deleteAll() {
  return enqueueWrite(async () => {
    await chrome.storage.local.remove(VR.STORAGE_KEY);
    return true;
  });
}
