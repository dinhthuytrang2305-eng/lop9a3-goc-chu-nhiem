// Dựng lại img/tohe/*.webp từ các hình trong js/modules/to-he.js.
// Cách chạy: python3 -m http.server 5500 (ở thư mục gốc), rồi: node tools/nan-anh.cjs   (cần Playwright và Chromium)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const out = path.join(__dirname, '../img/tohe'); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  await p.goto('http://127.0.0.1:5500/tools/nan-anh.html'); await p.waitForFunction(() => window.ANH, null, { timeout: 90000 }); fs.mkdirSync(out, { recursive: true }); let size = 0;
  for (const [k, u] of Object.entries(await p.evaluate(() => window.ANH))) { const f = Buffer.from(u.split(',')[1], 'base64'); size += f.length; fs.writeFileSync(path.join(out, `${k}.webp`), f); }
  if (process.argv[2]) await p.screenshot({ path: process.argv[2], fullPage: true }); console.log(`Đã dựng xong, tổng ${Math.round(size / 1024)} KB`); await b.close();
})();
