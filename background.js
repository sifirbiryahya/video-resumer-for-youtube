// Service worker
importScripts("storage.js");

chrome.runtime.onInstalled.addListener((details) => {
  VR.log("yüklendi:", details.reason);
});
