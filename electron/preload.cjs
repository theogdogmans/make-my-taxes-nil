/** Preload kept minimal — UI is 100% the Next.js app. */
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("nilDesktop", {
  isDesktop: true,
});
