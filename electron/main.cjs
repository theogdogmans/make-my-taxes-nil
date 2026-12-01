/**
 * NIL desktop shell — loads the exact same Next.js UI in a native window.
 * No UI fork: whatever the web app renders is what the software shows.
 */
const { app, BrowserWindow, shell, dialog } = require("electron");
const path = require("path");
const http = require("http");
const fs = require("fs");
const { spawn } = require("child_process");

const PORT = 3847;
const DEV_URL = "http://127.0.0.1:3000";
const PROD_URL = `http://127.0.0.1:${PORT}`;

let mainWindow = null;
let serverProcess = null;

function isDev() {
  return !app.isPackaged;
}

function waitForUrl(url, attempts = 100) {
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
        setTimeout(() => tryOnce(left - 1), 300);
      });
    };
    tryOnce(attempts);
  });
}

function resolveStandaloneDir() {
  const candidates = [
    path.join(process.resourcesPath, "standalone"),
    path.join(process.resourcesPath, "desktop-bundle"),
    path.join(app.getAppPath(), "..", "standalone"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "server.js"))) return dir;
  }
  return path.join(process.resourcesPath, "standalone");
}

function startProductionServer() {
  const standaloneDir = resolveStandaloneDir();
  const serverJs = path.join(standaloneDir, "server.js");
  const nextModule = path.join(standaloneDir, "node_modules", "next");

  if (!fs.existsSync(serverJs)) {
    throw new Error(`Missing server.js at:\n${serverJs}`);
  }
  if (!fs.existsSync(nextModule)) {
    throw new Error(
      `Missing Next.js runtime at:\n${nextModule}\n\nRebuild with: npm run desktop:pack`,
    );
  }

  serverProcess = spawn(process.execPath, [serverJs], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(PORT),
      HOSTNAME: "127.0.0.1",
    },
    stdio: "pipe",
  });

  serverProcess.stderr?.on("data", (buf) => {
    console.error(String(buf));
  });
  serverProcess.stdout?.on("data", (buf) => {
    console.log(String(buf));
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

  try {
    if (!isDev()) {
      startProductionServer();
      await waitForUrl(url);
    } else {
      await waitForUrl(url);
    }
  } catch (err) {
    stopProductionServer();
    dialog.showErrorBox(
      "NIL failed to start",
      `${err && err.message ? err.message : String(err)}\n\nTry rebuilding:\nnpm run desktop:pack\n\nThen run Create Desktop Shortcut.bat again.`,
    );
    app.quit();
    return;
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
    dialog.showErrorBox("NIL failed to start", String(err));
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
