// Ortak sabitler ve storage yardımcıları (content, popup ve background kullanır)
const VR = {
  LOG_PREFIX: "[Video Resumer]",
  STORAGE_KEY: "videos",

  log(...args) {
    console.log(VR.LOG_PREFIX, ...args);
  }
};
