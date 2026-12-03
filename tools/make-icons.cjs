// icons/icon.svg から PNG アイコンを作る（Playwright が必要）
//   node tools/make-icons.cjs
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const svg = readFileSync(join(root, 'icons/icon.svg'), 'utf8');

// [ファイル名, サイズ, 絵の縮小率]（maskable は周囲が切り取られるので絵を小さめにする）
const targets = [
  ['icon-180.png', 180, 1],
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['icon-maskable-512.png', 512, 0.78],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, size, scale] of targets) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>html,body{margin:0;background:#FFD97A}svg{display:block;width:${size}px;height:${size}px;transform:scale(${scale})}</style>${svg}`
    );
    await page.screenshot({ path: join(root, 'icons', name) });
    console.log('wrote', name);
  }
  await browser.close();
})();
