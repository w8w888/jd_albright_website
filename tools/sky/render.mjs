// Renders sky.html to a Y4M clip (or one PNG still with --still <phase>).
// usage: node render.mjs --out sky.y4m [--seconds 30 --fps 24 --w 848 --h 480] | --still 0.25 --out still.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') && a.push([v.slice(2), all[i + 1]]), a), []));
const W = +(args.w ?? 848), H = +(args.h ?? 480), fps = +(args.fps ?? 24), seconds = +(args.seconds ?? 30);
const here = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`file://${here}/sky.html?w=${W}&h=${H}`);
await page.waitForFunction(() => window.ready);

if (args.still != null) {
  await page.evaluate((p) => window.renderFrame(p), +args.still);
  await page.locator('canvas').screenshot({ path: args.out });
} else {
  const n = Math.round(fps * seconds);
  const fd = fs.openSync(args.out, 'w');
  fs.writeSync(fd, `YUV4MPEG2 W${W} H${H} F${fps}:1 Ip A1:1 C420jpeg\n`);
  for (let i = 0; i < n; i++) {
    const b64 = await page.evaluate((p) => { window.renderFrame(p); return window.frameI420(); }, i / n);
    fs.writeSync(fd, 'FRAME\n');
    fs.writeSync(fd, Buffer.from(b64, 'base64'));
    if (i % 48 === 0) console.log(`frame ${i}/${n}`);
  }
  fs.closeSync(fd);
}
await browser.close();
