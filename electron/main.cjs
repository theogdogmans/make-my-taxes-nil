/**
 * NIL desktop app (Windows).
 *
 * The UI is compiled to static files in ./out during `npm run desktop:build`.
 * This process opens a native application window and serves those files through
 * an internal app:// protocol. There is no web server, no port, and no browser.
 */
const { app, BrowserWindow, protocol, net, dialog, session, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");

const APP_SCHEME = "app";
const APP_HOST = "nil";
const START_URL = `${APP_SCHEME}://${APP_HOST}/`;

// Must run before the app is ready.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
]);

let mainWindow = null;

function outDir() {
  return path.join(app.getAppPath(), "out");
}

function resolveAppFile(requestUrl) {
  const url = new URL(requestUrl);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "" || pathname === "/") pathname = "/index.html";

  const base = outDir();
  const direct = path.join(base, pathname);
  const candidates = [
    direct,
    `${direct}.html`,
    path.join(direct, "index.html"),
  ];

  for (const candidate of candidates) {
    if (candidate.startsWith(base) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return path.join(base, "404.html");
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, (request) => {
    const file = resolveAppFile(request.url);
    return net.fetch(pathToFileURL(file).toString());
  });
}

function setupDownloads() {
  // Excel exports open a normal Save As dialog, like any desktop program.
  session.defaultSession.on("will-download", (event, item) => {
    const defaultPath = path.join(app.getPath("documents"), item.getFilename());
    const savePath = dialog.showSaveDialogSync(mainWindow, { defaultPath });
    if (savePath) {
      item.setSavePath(savePath);
    } else {
      item.cancel();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#071018",
    title: "NIL - Make My Taxes NIL",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Keep every link inside the app window.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(`${APP_SCHEME}://${APP_HOST}/`)) event.preventDefault();
  });

  mainWindow.loadURL(START_URL);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    if (!fs.existsSync(path.join(outDir(), "index.html"))) {
      dialog.showErrorBox(
        "NIL could not start",
        "The app files are missing. Rebuild with: npm run desktop:pack",
      );
      app.quit();
      return;
    }
    Menu.setApplicationMenu(null);
    registerAppProtocol();
    setupDownloads();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
