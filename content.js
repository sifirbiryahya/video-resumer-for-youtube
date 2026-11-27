// YouTube sayfasında çalışır; /watch sayfasındaki videonun konumunu kaydeder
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
  const MIN_WATCH_SEC = 30;
  const FINISHED_RATIO = 0.95;
  const FIND_RETRY_MS = 500;
  const FIND_MAX_TRIES = 20;
  const DELETED = -1;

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
    loadedSinceNav: false // son geçişten beri yeni kaynak yüklendi mi
  };
  let findTimer = null;

  const isAdShowing = () =>
    document.querySelector(SELECTORS.player)?.classList.contains(SELECTORS.adClass) ?? false;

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

  function persist() {
    const { id, time, duration } = state;
    if (!id || time == null || isAdShowing()) return;
    if (!Number.isFinite(duration) || duration <= 0) return; // canlı yayın vb.
    state.lastSaveAt = Date.now();

    // Bitmiş video: kaydı sil
    if (time / duration >= FINISHED_RATIO) {
      if (state.lastSavedTime === DELETED) return;
      state.lastSavedTime = DELETED;
      deleteVideo(id).then((ok) => ok && VR.log("silindi:", id));
      return;
    }

    if (time < MIN_WATCH_SEC) return;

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

  function onTimeUpdate() {
    if (!state.id || !state.ready || isAdShowing()) return;
    state.time = state.el.currentTime;
    state.duration = state.el.duration;
    readMeta();
    if (Date.now() - state.lastSaveAt >= SAVE_INTERVAL_MS) persist();
  }

  // Element yeni kaynak yükledi; artık gelen süre bu videoya ait
  function onLoad() {
    state.loadedSinceNav = true;
    if (state.id) state.ready = true;
  }

  const MEDIA_EVENTS = [
    ["timeupdate", onTimeUpdate],
    ["pause", persist],
    ["loadstart", onLoad],
    ["loadedmetadata", onLoad]
  ];

  function bind(id, el) {
    if (state.id === id && state.el === el) return;

    const isNewElement = state.el !== el;
    if (isNewElement) {
      MEDIA_EVENTS.forEach(([type, fn]) => state.el?.removeEventListener(type, fn));
      MEDIA_EVENTS.forEach(([type, fn]) => el.addEventListener(type, fn));
    }

    Object.assign(state, {
      id,
      el,
      time: null,
      duration: null,
      meta: { title: "", channel: "" },
      lastSaveAt: 0,
      lastSavedTime: null,
      // Aynı element yeniden kullanılıyorsa yeni kaynak yüklenene kadar bekle
      ready: isNewElement || state.loadedSinceNav
    });
    VR.log("takip ediliyor:", id);

    // Kayıtlı videoya tekrar girildi: silinme sayacını sıfırla (time değişmez)
    touchVideo(id).then((ok) => ok && VR.log("yenilendi:", id));
  }

  function findVideo(id, tries) {
    const el = document.querySelector(SELECTORS.video);
    if (el) {
      bind(id, el);
    } else if (tries < FIND_MAX_TRIES) {
      findTimer = setTimeout(() => findVideo(id, tries + 1), FIND_RETRY_MS);
    } else {
      VR.log("video elementi bulunamadı");
    }
  }

  // Video ID sadece burada URL'den okunur
  function attach() {
    clearTimeout(findTimer);
    if (location.pathname !== "/watch") return;
    const id = new URLSearchParams(location.search).get("v");
    if (id) findVideo(id, 0);
  }

  // Sayfa değişmeden önce eski videoyu kaydet ve takibi bırak
  function onNavigateStart() {
    clearTimeout(findTimer);
    persist();
    Object.assign(state, {
      id: null,
      time: null,
      duration: null,
      ready: false,
      loadedSinceNav: false
    });
  }

  document.addEventListener("yt-navigate-start", onNavigateStart);
  document.addEventListener("yt-navigate-finish", attach);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persist();
  });
  window.addEventListener("pagehide", persist);

  attach();
})();
