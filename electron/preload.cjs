/**
 * Preload for the NIL desktop window.
 *
 * Exposes a tiny, safe API to the web UI so the app header can draw its own
 * minimize / maximize / close buttons (the Windows title bar is hidden).
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("nilDesktop", {
  isDesktop: true,
  windowControl: (action) => ipcRenderer.send("nil-window-control", action),
});

// Mark the page so desktop-only styling (hidden scrollbar, draggable header) applies.
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("nil-desktop");
});
