// Service worker: günlük temizlik alarmı
importScripts("storage.js");

const CLEANUP_ALARM = "cleanup";
const CLEANUP_PERIOD_MIN = DEBUG ? 1 : 24 * 60;

// Alarm yoksa veya periyodu değiştiyse (DEBUG aç/kapa) yeniden kur
async function ensureAlarm() {
  const alarm = await chrome.alarms.get(CLEANUP_ALARM);
  if (alarm && alarm.periodInMinutes === CLEANUP_PERIOD_MIN) return;
  await chrome.alarms.create(CLEANUP_ALARM, {
    delayInMinutes: CLEANUP_PERIOD_MIN,
    periodInMinutes: CLEANUP_PERIOD_MIN
  });
  VR.log("temizlik alarmı kuruldu:", CLEANUP_PERIOD_MIN, "dk");
}

chrome.runtime.onInstalled.addListener((details) => {
  VR.log("yüklendi:", details.reason);
  ensureAlarm();
  cleanup();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  cleanup();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === CLEANUP_ALARM) cleanup();
});
