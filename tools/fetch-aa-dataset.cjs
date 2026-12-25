// 下载 AA 数据集分卷（MLT収集所 v32.x，AAHub 分发）
// 用法: node tools/fetch-aa-dataset.cjs [输出目录]
const fs = require('fs');
const path = require('path');

const outDir = process.argv[2] || path.join(__dirname, '..', 'aa-dataset');
fs.mkdirSync(outDir, { recursive: true });

const parts = [0, 1, 2].map((i) => 'https://dataset.aahub.org/datasets/mlt_v32_' + i + '.zip');

async function head(url) {
  const res = await fetch(url, { method: 'HEAD' });
  return { ok: res.ok, size: parseInt(res.headers.get('content-length') || '0', 10) };
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ' -> HTTP ' + res.status);
  const total = parseInt(res.headers.get('content-length') || '0', 10);
  const fh = fs.openSync(dest, 'w');
  let got = 0;
  let lastPct = -1;
  try {
    for await (const chunk of res.body) {
      fs.writeSync(fh, chunk);
      got += chunk.length;
      if (total) {
        const pct = Math.floor((got / total) * 100);
        if (pct !== lastPct && pct % 5 === 0) { process.stdout.write('  ' + pct + '%\n'); lastPct = pct; }
      }
    }
  } finally {
    fs.closeSync(fh);
  }
  return got;
}

(async () => {
  for (let i = 0; i < parts.length; i++) {
    const url = parts[i];
    const dest = path.join(outDir, 'mlt_v32_' + i + '.zip');
    try {
      const h = await head(url);
      if (!h.ok) { console.log('跳过（不存在）:', url); continue; }
      const existing = fs.existsSync(dest) ? fs.statSync(dest).size : 0;
      if (existing === h.size && h.size > 0) { console.log('已存在且完整:', dest); continue; }
      console.log('下载', url, '->', dest, '(' + (h.size / 1048576).toFixed(0) + ' MB)');
      const got = await download(url, dest);
      console.log('完成', dest, (got / 1048576).toFixed(0) + ' MB');
    } catch (e) {
      console.log('失败', url, e.message);
    }
  }
  console.log('全部完成，下一步: python tools/extract-aa-dataset.py');
})();
