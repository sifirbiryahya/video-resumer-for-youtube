// data-i18n özniteliklerini messages.json'dan doldur
function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = chrome.i18n.getMessage(el.dataset.i18n);
  });

  // [veri özniteliği, hedef öznitelik]
  const attrs = [
    ["data-i18n-title", "title"],
    ["data-i18n-placeholder", "placeholder"],
    ["data-i18n-aria-label", "aria-label"]
  ];
  for (const [dataAttr, attr] of attrs) {
    root.querySelectorAll(`[${dataAttr}]`).forEach((el) => {
      el.setAttribute(attr, chrome.i18n.getMessage(el.getAttribute(dataAttr)));
    });
  }
}

document.documentElement.lang = chrome.i18n.getUILanguage();
applyI18n();
VR.log("popup açıldı");
