/**
 * After `next build` with output: "standalone", stage a complete desktop
 * runtime folder. electron-builder often strips nested node_modules from
 * extraResources, so we also emit an explicit copy list.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");
const staged = path.join(root, "desktop-bundle");
const staticSrc = path.join(root, ".next", "static");
const publicSrc = path.join(root, "public");

function copyDir(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
}

if (!fs.existsSync(standalone)) {
  console.error("Missing .next/standalone — run `next build` first.");
  process.exit(1);
}
if (!fs.existsSync(path.join(standalone, "node_modules", "next"))) {
  console.error("standalone/node_modules/next missing — Next standalone build incomplete.");
  process.exit(1);
}
if (!fs.existsSync(staticSrc)) {
  console.error("Missing .next/static — run `next build` first.");
  process.exit(1);
}

// Refresh staging folder used by electron-builder extraResources
fs.rmSync(staged, { recursive: true, force: true });
copyDir(standalone, staged);
copyDir(staticSrc, path.join(staged, ".next", "static"));
if (fs.existsSync(publicSrc)) {
  copyDir(publicSrc, path.join(staged, "public"));
}

// Also keep assets inside .next/standalone for non-builder runs
copyDir(staticSrc, path.join(standalone, ".next", "static"));
if (fs.existsSync(publicSrc)) {
  copyDir(publicSrc, path.join(standalone, "public"));
}

const nextOk = fs.existsSync(path.join(staged, "node_modules", "next"));
if (!nextOk) {
  console.error("desktop-bundle is missing node_modules/next after staging.");
  process.exit(1);
}

console.log("Desktop bundle prepared at desktop-bundle/ (includes node_modules/next).");
