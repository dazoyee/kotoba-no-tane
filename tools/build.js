// 公開するファイルを dist/ に集め、中身から Service Worker（sw.js）を作る
//   npm run build
// sw.js の名前は変えない。インストール済みの端末が、この名前で更新を確かめているため。
import { cp, rm } from 'node:fs/promises';
import { generateSW } from 'workbox-build';

await rm('dist', { recursive: true, force: true });
for (const path of ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'img']) {
  await cp(path, `dist/${path}`, { recursive: true });
}

const { count, size, warnings } = await generateSW({
  globDirectory: 'dist',
  globPatterns: ['**/*.{html,css,js,svg,png,webmanifest}'],
  swDest: 'dist/sw.js',
  navigateFallback: 'index.html',
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  inlineWorkboxRuntime: true,
  sourcemap: false,
});
if (warnings.length > 0) throw new Error(warnings.join('\n'));
console.log(`dist/sw.js: ${count} ファイル（${Math.round(size / 1024)} KB）を保存対象にしました`);
