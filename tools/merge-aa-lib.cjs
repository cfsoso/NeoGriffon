// 合并分片构建结果
const fs = require('fs');
const path = require('path');
const outRoot = process.argv[2] || path.join(__dirname, '..', 'aa-lib');

function readJson(p, fallback) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return fallback; }
}

const groups = [];
const seen = new Set();
let sigArrays = [];
let mltFiles = 0;
let pieces = 0;
let sigs = 0;

for (const name of fs.readdirSync(outRoot)) {
  const m = name.match(/^index-shard(\d+)\.json$/);
  if (m) {
    const idx = readJson(path.join(outRoot, name), { groups: [] });
    for (const g of idx.groups || []) {
      if (!g || !g.id || seen.has(g.id)) continue;
      seen.add(g.id);
      groups.push(g);
    }
    const st = readJson(path.join(outRoot, 'stats-shard' + m[1] + '.json'), {});
    mltFiles += st.mltFiles || 0;
  }
  const sm = name.match(/^art-sigs-shard(\d+)\.bin$/);
  if (sm) {
    const buf = fs.readFileSync(path.join(outRoot, name));
    sigArrays.push(new Uint32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4)));
  }
}

let totalSigs = 0;
for (const a of sigArrays) totalSigs += a.length;
const merged = new Uint32Array(totalSigs);
let off = 0;
for (const a of sigArrays) { merged.set(a, off); off += a.length; }
merged.sort();
// 去重（原地压缩）
let w = 0;
let prev = -1;
for (let i = 0; i < merged.length; i++) {
  const v = merged[i];
  if (i > 0 && v === prev) continue;
  merged[w++] = v;
  prev = v;
}
const unique = merged.subarray(0, w);
fs.writeFileSync(path.join(outRoot, 'art-sigs.bin'), Buffer.from(unique.buffer, unique.byteOffset, unique.byteLength));
fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), groups: groups }, null, 0), 'utf8');
for (const g of groups) pieces += g.count || 0;
sigs = unique.length;
fs.writeFileSync(path.join(outRoot, 'stats.json'), JSON.stringify({ mltFiles: mltFiles, groups: groups.length, pieces: pieces, sigs: sigs }, null, 1), 'utf8');
// 清理分片文件
for (const name of fs.readdirSync(outRoot)) {
  if (/^(index|stats)-shard\d+\.json$/.test(name) || /^art-sigs-shard\d+\.bin$/.test(name)) {
    try { fs.unlinkSync(path.join(outRoot, name)); } catch (e) { /* ignore */ }
  }
}
console.log('MERGED groups=' + groups.length + ' pieces=' + pieces + ' sigs=' + sigs);
