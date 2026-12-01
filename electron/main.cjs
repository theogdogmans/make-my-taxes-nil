/**
 * NIL desktop shell — loads the exact same Next.js UI in a native window.
 * No UI fork: whatever the web app renders is what the software shows.
 */
const { app, BrowserWindow, shell } = require("electron");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const PORT = 3847;
const DEV_URL = "http://127.0.0.1:3000";
const PROD_URL = `http://127.0.0.1:${PORT}`;

let mainWindow = null;
let serverProcess = null;

function isDev() {
  return !app.isPackaged;
}

function waitForUrl(url, attempts = 80) {
  return new Promise((resolve, reject) => {
    const tryOnce = (left) => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (left <= 0) {
          reject(new Error(`Timed out waiting for ${url}`));
          return;
        }
        setTimeout(() => tryOnce(left - 1), 400);
      });
    };
    tryOnce(attempts);
  });
}

function startProductionServer() {
  const standaloneDir = path.join(process.resourcesPath, "standalone");
  const serverJs = path.join(standaloneDir, "server.js");

  serverProcess = spawn(process.execPath, [serverJs], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(PORT),
      HOSTNAME: "127.0.0.1",
    },
    stdio: "inherit",
  });

  serverProcess.on("exit", (code) => {
    if (code && code !== 0) {
      console.error("NIL server exited with code", code);
    }
  });
}

function stopProductionServer() {
  if (!serverProcess) return;
  try {
    serverProcess.kill();
  } catch {
    /* ignore */
  }
  serverProcess = null;
}

async function createWindow() {
  const url = isDev() ? DEV_URL : PROD_URL;

  if (!isDev()) {
    startProductionServer();
    await waitForUrl(url);
  } else {
    await waitForUrl(url);
  }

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
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  await mainWindow.loadURL(url);

  mainWindow.webContents.setWindowOpenHandler(({ url: openUrl }) => {
    shell.openExternal(openUrl);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow().catch((err) => {
    console.error(err);
    app.quit();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow().catch(console.error);
    }
  });
});

app.on("window-all-closed", () => {
  stopProductionServer();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  stopProductionServer();
});
