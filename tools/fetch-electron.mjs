// 从国内镜像下载与 node_modules/electron 版本匹配的 Electron 运行时 zip
// 用法: node tools/fetch-electron.mjs [--arch x64]
// 下载到工程根目录 electron-<version>-win32-<arch>.zip
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const pkgPath = path.join(root, 'node_modules', 'electron', 'package.json');
if (!fs.existsSync(pkgPath)) {
  console.error('找不到 node_modules/electron/package.json，请先执行 npm install');
  process.exit(2);
}
const version = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;

const archArgIdx = process.argv.indexOf('--arch');
const arch = archArgIdx >= 0 ? process.argv[archArgIdx + 1] : 'x64';
const fileName = `electron-v${version}-win32-${arch}.zip`;
const outPath = path.join(root, fileName);

const mirrors = [
  `https://cdn.npmmirror.com/binaries/electron/${version}/${fileName}`,
  `https://npmmirror.com/mirrors/electron/${version}/${fileName}`,
  `https://github.com/electron/electron/releases/download/v${version}/${fileName}`
];

if (fs.existsSync(outPath) && fs.statSync(outPath).size > 50 * 1024 * 1024) {
  console.log('已存在，跳过下载:', outPath);
  process.exit(0);
}

for (const url of mirrors) {
  try {
    console.log('尝试下载:', url);
    const res = await fetch(url);
    if (!res.ok) { console.log('  HTTP', res.status); continue; }
    const total = Number(res.headers.get('content-length') || 0);
    let got = 0;
    const f = fs.createWriteStream(outPath);
    const { Readable } = await import('node:stream');
    const { pipeline } = await import('node:stream/promises');
    const body = Readable.fromWeb(res.body);
    body.on('data', (c) => {
      got += c.length;
      if (total) process.stdout.write(`\r  ${(got / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB`);
    });
    await pipeline(body, f);
    process.stdout.write('\n');
    if (got < 50 * 1024 * 1024) { console.log('  文件太小，可能失败'); continue; }
    console.log('下载完成:', outPath);
    process.exit(0);
  } catch (e) {
    console.log('  失败:', e.message);
  }
}
console.error('所有镜像都失败');
process.exit(1);
