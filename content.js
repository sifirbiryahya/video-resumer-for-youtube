// YouTube sayfasında çalışır; yalnızca /watch adreslerinde iş yapar
(() => {
  const isWatchPage = () => location.pathname === "/watch";

  if (isWatchPage()) {
    VR.log("watch sayfası algılandı");
  }
})();
