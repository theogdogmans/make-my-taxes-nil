/**
 * After `next build` with output: "standalone", copy static assets into the
 * standalone folder so the desktop shell can run the same app offline.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");
const staticSrc = path.join(root, ".next", "static");
const staticDest = path.join(standalone, ".next", "static");
const publicSrc = path.join(root, "public");
const publicDest = path.join(standalone, "public");

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

if (!fs.existsSync(standalone)) {
  console.error("Missing .next/standalone — run `next build` first.");
  process.exit(1);
}

if (!fs.existsSync(staticSrc)) {
  console.error("Missing .next/static — run `next build` first.");
  process.exit(1);
}

copyDir(staticSrc, staticDest);
if (fs.existsSync(publicSrc)) {
  copyDir(publicSrc, publicDest);
}

console.log("Standalone desktop assets prepared.");
