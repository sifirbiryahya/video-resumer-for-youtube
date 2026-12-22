// YouTube sayfasında çalışır; /watch sayfasındaki videonun konumunu kaydeder ve kaldığı yerden açar
(() => {
  // YouTube'a ait seçiciler (tek yer)
  const SELECTORS = {
    player: "#movie_player",
    video: "#movie_player video.html5-main-video",
    adClass: "ad-showing",
    watchFlexy: "ytd-watch-flexy", // video-id özniteliği taşır
    title: [
      "ytd-watch-metadata h1 yt-formatted-string",
      "h1.ytd-watch-metadata"
    ],
    channel: [
      "ytd-watch-metadata ytd-channel-name a",
      "#owner ytd-channel-name a"
    ]
  };

  const SAVE_INTERVAL_MS = 10000;
  const FINISHED_RATIO = 0.95;
  const FIND_RETRY_MS = 500;
  const FIND_MAX_TRIES = 20;
  const DELETED = -1;
  const RESUME_NEAR_SEC = 3; // oynatıcı kayda bu kadar yakınsa atlamaya gerek yok
  const GUARD_MS = 4000; // atladıktan sonra YouTube geri sararsa bu süre içinde tekrar atla
  const GUARD_TRIES = 2;
  const DURATION_TOLERANCE_SEC = 2; // kayıttaki süre ile oynatılan medya eşleşmeli
  const TOAST_MS = 5000;
  const AD_SETTLE_MS = 1500; // reklam bitince element bir süre reklam medyasında kalabilir
  const REARM_SEC = 10; // atlamadan sonra bu kadar izlenmeden reklam girerse yeniden atla

  // Ayarlar (minWatchSec, deleteOnFinish, autoResume); canlı güncellenir
  let settings = { ...DEFAULT_SETTINGS };
  const settingsReady = getSettings().then((s) => (settings = s));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[VR.SETTINGS_KEY]) {
      settings = { ...DEFAULT_SETTINGS, ...changes[VR.SETTINGS_KEY].newValue };
    }
  });

  // Takip edilen video; kayıt sırasında URL değil bu değerler kullanılır
  const state = {
    id: null,
    el: null,
    time: null,
    duration: null,
    meta: { title: "", channel: "" },
    lastSaveAt: 0,
    lastSavedTime: null,
    ready: false, // element bu videoyu yükledi mi
    loadedSinceNav: false, // son geçişten beri yeni kaynak yüklendi mi
    resume: null, // bekleyen atlama: { time, duration }
    resumed: null, // yapılan son atlama (reklam araya girerse tekrar kurulur)
    guard: null, // atlamadan sonraki kısa koruma: { time, until, tries }
    adAt: 0 // reklamın son görüldüğü an
  };
  let findTimer = null;
  let navigatedInside = false; // ilk açılıştan sonra YouTube içinde sayfa değişti mi

  const isAdShowing = () =>
    document.querySelector(SELECTORS.player)?.classList.contains(SELECTORS.adClass) ?? false;

  // Reklam yeni bitti, yeni kaynak da yüklenmedi: elementteki süre/konum hâlâ reklamın olabilir
  const adJustEnded = () => state.adAt > 0 && Date.now() - state.adAt < AD_SETTLE_MS;

  function firstText(selectors) {
    for (const sel of selectors) {
      const text = document.querySelector(sel)?.textContent.trim();
      if (text) return text;
    }
    return "";
  }

  // "(3) Başlık - YouTube" -> "Başlık"
  function titleFromDocument() {
    return document.title.replace(/^\(\d+\)\s*/, "").replace(/\s*-\s*YouTube$/, "").trim();
  }

  // Sayfa hâlâ eski videoyu gösteriyorsa okuma
  function readMeta() {
    const shownId = document.querySelector(SELECTORS.watchFlexy)?.getAttribute("video-id");
    if (shownId && shownId !== state.id) return;
    state.meta.title = firstText(SELECTORS.title) || state.meta.title;
    state.meta.channel = firstText(SELECTORS.channel) || state.meta.channel;
  }

  // ---------- Kaydetme ----------

  function persist() {
    const { id, time, duration } = state;
    if (!id || time == null || isAdShowing()) return;
    if (!Number.isFinite(duration) || duration <= 0) return; // canlı yayın vb.
    state.lastSaveAt = Date.now();

    // Bitmiş video: ayar açıksa kaydı sil
    if (settings.deleteOnFinish && time / duration >= FINISHED_RATIO) {
      if (state.lastSavedTime === DELETED) return;
      state.lastSavedTime = DELETED;
      deleteVideo(id).then((ok) => ok && VR.log("silindi:", id));
      return;
    }

    if (time < settings.minWatchSec) return;

    const seconds = Math.floor(time);
    if (seconds === state.lastSavedTime) return;
    state.lastSavedTime = seconds;

    saveVideo(id, {
      title: state.meta.title || titleFromDocument(),
      channel: state.meta.channel,
      time: seconds,
      duration: Math.floor(duration)
    }).then((ok) => ok && VR.log("kaydedildi:", id, seconds));
  }

  // ---------- Devam ettirme ----------

  // Kayıt varsa ve ayar açıksa atlamayı beklemeye al
  async function prepareResume(id, hasTimeParam) {
    await settingsReady;
    if (!settings.autoResume || hasTimeParam) return;
    const rec = await getVideo(id);
    if (state.id !== id || !rec || !(rec.time > 0)) return;
    if (rec.duration > 0 && rec.time / rec.duration >= FINISHED_RATIO) return;
    state.resume = { time: rec.time, duration: rec.duration };
    tryResume();
  }

  // Reklam yoksa ve doğru medya yüklendiyse kayıtlı saniyeye atla
  function tryResume() {
    const target = state.resume;
    if (!target || !state.ready || isAdShowing()) return;

    const el = state.el;
    if (el.readyState < 1 || !Number.isFinite(el.duration) || el.duration <= 0) return;
    // Süre tutmuyorsa henüz başka medya (reklam/eski video) oynuyor: bekle
    if (target.duration > 0 && Math.abs(el.duration - target.duration) > DURATION_TOLERANCE_SEC) return;

    state.resume = null;
    // YouTube kendi saniyesini (geçmiş linki, kendi devamı) uygulamış olabilir: kayıt kazanır
    if (Math.abs(el.currentTime - target.time) > RESUME_NEAR_SEC) el.currentTime = target.time;
    state.resumed = target;
    state.guard = { time: target.time, until: Date.now() + GUARD_MS, tries: GUARD_TRIES };
    VR.log("devam:", state.id, target.time);
    showToast(target.time);
  }

  // Reklam görüldü. Atlamadan hemen sonra geldiyse YouTube içeriği 0'dan açabilir: atlamayı yeniden kur
  function onAd() {
    state.adAt = Date.now();
    state.guard = null;
    const last = state.resumed;
    if (!last || state.resume || state.time > last.time + REARM_SEC) return;
    state.resume = last;
    hideToast(true);
    VR.log("reklam araya girdi, atlama bekliyor:", state.id);
  }

  // Atladıktan hemen sonra YouTube kendi başlangıç saniyesine sararsa kayda geri dön
  function holdResume() {
    const g = state.guard;
    if (!g) return;
    if (Date.now() > g.until || g.tries <= 0) {
      state.guard = null;
      return;
    }
    const t = state.el.currentTime;
    if (t >= g.time - RESUME_NEAR_SEC && t <= g.time + GUARD_MS / 1000 + RESUME_NEAR_SEC) return;
    g.tries--;
    state.el.currentTime = g.time;
    VR.log("YouTube geri sardı, tekrar atlandı:", state.id, g.time);
  }

  // Kullanıcı oynatıcıya dokunduysa (sarma, tuş) korumayı bırak
  const releaseGuard = () => (state.guard = null);

  // "Baştan başla": başa al ve kaydı sil
  function restart() {
    const { id, el } = state;
    hideToast();
    if (!id || !el) return;
    el.currentTime = 0;
    state.time = 0;
    state.lastSavedTime = null;
    state.resume = null;
    state.resumed = null;
    state.guard = null;
    deleteVideo(id).then((ok) => ok && VR.log("baştan başlandı, silindi:", id));
  }

  // ---------- Bildirim (design/screen-4-resume-toast) ----------

  let toast = null;
  let toastTimer = null;

  // Türkçe ayrılma eki: son okunan sayının son kelimesine göre mesaj anahtarı
  // (1 bir→'den, 3 üç→'ten, 6 altı→'dan, 40 kırk→'tan ...)
  const SUFFIX_BY_UNIT = ["", "Den", "Den", "Ten", "Ten", "Ten", "Dan", "Den", "Den", "Dan"];
  const SUFFIX_BY_TENS = ["", "Dan", "Den", "Dan", "Tan", "Den", "Tan", "Ten", "Den", "Dan"];

  function timeSuffix(totalSeconds) {
    const s = Math.floor(totalSeconds);
    const n = [s % 60, Math.floor(s / 60) % 60, Math.floor(s / 3600)].find((p) => p > 0) || 0;
    const key = n % 10 ? SUFFIX_BY_UNIT[n % 10] : SUFFIX_BY_TENS[Math.floor(n / 10) % 10];
    return key ? chrome.i18n.getMessage(`timeSuffix${key}`) : "";
  }

  function h(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // innerHTML yok (YouTube Trusted Types kullanıyor)
  function svg(viewBox, paths, size) {
    const NS = "http://www.w3.org/2000/svg";
    const root = document.createElementNS(NS, "svg");
    root.setAttribute("viewBox", viewBox);
    root.setAttribute("width", size);
    root.setAttribute("height", size);
    root.setAttribute("aria-hidden", "true");
    for (const [d, fill] of paths) {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      if (fill) path.setAttribute("fill", fill);
      root.appendChild(path);
    }
    return root;
  }

  function buildToast(seconds) {
    const root = h("div", "vr-toast");
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    // Tıklama ve tuşlar oynatıcıya ulaşmasın (oynat/duraklat yapmasın)
    ["click", "dblclick", "mousedown", "mouseup", "pointerdown", "pointerup", "keydown", "keyup"]
      .forEach((type) => root.addEventListener(type, (e) => e.stopPropagation()));

    const body = h("div", "vr-toast__body");

    const logo = h("div", "vr-toast__logo");
    logo.appendChild(svg("110 110 804 804", [
      ["M512 262C600 262 690 265 764 273C812 278 841 308 850 350C868 450 868 574 850 674C841 716 812 746 764 751C690 759 600 762 512 762C424 762 334 759 260 751C212 746 183 716 174 674C156 574 156 450 174 350C183 308 212 278 260 273C334 265 424 262 512 262Z", "#FF0000"],
      ["M438 403V621L627 512Z", "#FFFFFF"],
      ["M661 265Q718 268 772 274V413Q772 420 765 420L717 384L668 420Q661 420 661 413Z", "#FFFFFF"]
    ], 32));

    const text = h("div", "vr-toast__text");
    const time = formatTime(seconds);
    text.append(
      h("p", "vr-toast__title", chrome.i18n.getMessage("resumeTitle", [time, timeSuffix(seconds)])),
      h("p", "vr-toast__subtitle", chrome.i18n.getMessage("extName"))
    );

    const restartBtn = h("button", "vr-toast__restart", chrome.i18n.getMessage("restartButton"));
    restartBtn.type = "button";
    restartBtn.addEventListener("click", restart);

    const closeBtn = h("button", "vr-toast__close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", chrome.i18n.getMessage("closeToast"));
    closeBtn.title = chrome.i18n.getMessage("closeToast");
    closeBtn.appendChild(svg("0 -960 960 960", [
      ["m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z"]
    ], 18));
    closeBtn.addEventListener("click", () => hideToast());

    body.append(logo, text, restartBtn, closeBtn);

    const track = h("div", "vr-toast__track");
    const bar = h("div", "vr-toast__bar");
    bar.style.animationDuration = `${TOAST_MS}ms`;
    track.appendChild(bar);

    root.append(body, track);
    return root;
  }

  function showToast(seconds) {
    hideToast(true);
    const player = document.querySelector(SELECTORS.player);
    if (!player) return;
    toast = buildToast(seconds);
    player.appendChild(toast);
    requestAnimationFrame(() => toast?.classList.add("vr-toast--visible"));
    toastTimer = setTimeout(() => hideToast(), TOAST_MS);
  }

  function hideToast(immediate = false) {
    clearTimeout(toastTimer);
    const node = toast;
    toast = null;
    if (!node) return;
    if (immediate) {
      node.remove();
      return;
    }
    node.classList.remove("vr-toast--visible");
    setTimeout(() => node.remove(), 200);
  }

  // ---------- Video olayları ----------

  function onTimeUpdate() {
    if (!state.id || !state.ready) return;
    if (isAdShowing()) {
      onAd();
      return;
    }
    tryResume();
    if (adJustEnded()) return;
    holdResume();
    state.time = state.el.currentTime;
    state.duration = state.el.duration;
    readMeta();
    if (Date.now() - state.lastSaveAt >= SAVE_INTERVAL_MS) persist();
  }

  // Element yeni kaynak yükledi; artık gelen süre bu videoya ait
  function onLoad() {
    state.loadedSinceNav = true;
    if (state.id) state.ready = true;
    if (!isAdShowing()) state.adAt = 0; // reklamsız yeni kaynak: değerler artık içeriğin
    tryResume();
  }

  const MEDIA_EVENTS = [
    ["timeupdate", onTimeUpdate],
    ["pause", persist],
    ["loadstart", onLoad],
    ["loadedmetadata", onLoad],
    ["playing", tryResume]
  ];

  function bind(id, videoEl, hasTimeParam) {
    if (state.id === id && state.el === videoEl) return;

    const isNewElement = state.el !== videoEl;
    if (isNewElement) {
      MEDIA_EVENTS.forEach(([type, fn]) => state.el?.removeEventListener(type, fn));
      MEDIA_EVENTS.forEach(([type, fn]) => videoEl.addEventListener(type, fn));
    }

    Object.assign(state, {
      id,
      el: videoEl,
      time: null,
      duration: null,
      meta: { title: "", channel: "" },
      lastSaveAt: 0,
      lastSavedTime: null,
      resume: null,
      resumed: null,
      guard: null,
      adAt: 0,
      // Aynı element yeniden kullanılıyorsa yeni kaynak yüklenene kadar bekle
      ready: isNewElement || state.loadedSinceNav
    });
    VR.log("takip ediliyor:", id);

    prepareResume(id, hasTimeParam);

    // Kayıtlı videoya tekrar girildi: silinme sayacını sıfırla (time değişmez)
    touchVideo(id).then((ok) => ok && VR.log("yenilendi:", id));
  }

  function findVideo(id, hasTimeParam, tries) {
    const videoEl = document.querySelector(SELECTORS.video);
    if (videoEl) {
      bind(id, videoEl, hasTimeParam);
    } else if (tries < FIND_MAX_TRIES) {
      findTimer = setTimeout(() => findVideo(id, hasTimeParam, tries + 1), FIND_RETRY_MS);
    } else {
      VR.warn("video elementi bulunamadı");
    }
  }

  // Sayfa YouTube dışından mı açıldı (paylaşılan link, popup'tan yeni sekme)?
  // YouTube içi tıklama (geçmiş vb.), yenileme ve geri/ileri dışarıdan sayılmaz.
  function openedFromOutside() {
    if (navigatedInside) return false;
    const type = performance.getEntriesByType("navigation")[0]?.type;
    if (type === "reload" || type === "back_forward") return false;
    try {
      return !/(^|\.)youtube\.com$/.test(new URL(document.referrer).hostname);
    } catch (_) {
      return true; // referrer yok: adres elle girildi ya da yeni sekme
    }
  }

  // Video ID ve t= sadece burada, bağlanırken URL'den okunur.
  // t= yalnızca dışarıdan gelen linkte kazanır; YouTube'un geçmiş linkindeki t= yok sayılır.
  function attach() {
    clearTimeout(findTimer);
    if (location.pathname !== "/watch") return;
    const params = new URLSearchParams(location.search);
    const id = params.get("v");
    const hasTimeParam = (params.has("t") || /[#&]t=/.test(location.hash)) && openedFromOutside();
    if (id) findVideo(id, hasTimeParam, 0);
  }

  // Sayfa değişmeden önce eski videoyu kaydet ve takibi bırak
  function onNavigateStart() {
    clearTimeout(findTimer);
    persist();
    hideToast(true);
    Object.assign(state, {
      id: null,
      time: null,
      duration: null,
      ready: false,
      loadedSinceNav: false,
      resume: null,
      resumed: null,
      guard: null,
      adAt: 0
    });
    navigatedInside = true;
  }

  document.addEventListener("yt-navigate-start", onNavigateStart);
  document.addEventListener("yt-navigate-finish", attach);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persist();
  });
  window.addEventListener("pagehide", persist);
  document.addEventListener("pointerdown", releaseGuard, true);
  document.addEventListener("keydown", releaseGuard, true);

  attach();
})();
