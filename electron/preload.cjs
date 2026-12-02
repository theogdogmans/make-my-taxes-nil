/**
 * Preload for the NIL desktop window.
 *
 * Exposes a tiny, safe API to the web UI so the app header can draw its own
 * minimize / maximize / close buttons (the Windows title bar is hidden).
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("nilDesktop", {
  isDesktop: true,
  platform: process.platform,
  windowControl: (action) => ipcRenderer.send("nil-window-control", action),
  // Tax tables: NIL-Tax-Logic.xlsx in the user's data folder (see electron/main.cjs).
  taxWorkbook: {
    read: () => ipcRenderer.invoke("nil-tax-read"),
    open: () => ipcRenderer.invoke("nil-tax-open"),
    onChange: (callback) => {
      const listener = () => callback();
      ipcRenderer.on("nil-tax-changed", listener);
      return () => ipcRenderer.removeListener("nil-tax-changed", listener);
    },
  },
});

// Mark the page so desktop-only styling applies (hidden scrollbar, draggable header).
// On macOS the class also reserves room for the native window buttons.
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("nil-desktop");
  if (process.platform === "darwin") {
    document.documentElement.classList.add("nil-mac");
  }
});
