// 精简+重压缩 AA 库：每组最多保留 N 条，Brotli 打包
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const srcRoot = process.argv[2] || path.join(__dirname, '..', 'aa-lib');
const dstRoot = process.argv[3] || path.join(__dirname, '..', 'aa-lib-lite');
const maxPerGroup = Math.max(1, parseInt(process.argv[4], 10) || 20);
const brotliQuality = Math.min(11, Math.max(1, parseInt(process.argv[5], 10) || 9));
const chunkRawBytes = 8 * 1024 * 1024;
const packsDst = path.join(dstRoot, 'packs');
fs.mkdirSync(packsDst, { recursive: true });

const idx = JSON.parse(fs.readFileSync(path.join(srcRoot, 'index.json'), 'utf8'));
const groups = idx.groups || [];
const byId = new Map(groups.map((g) => [g.id, g]));

const packFiles = fs.readdirSync(path.join(srcRoot, 'packs')).filter((f) => f.endsWith('.json.gz')).sort();
let outPack = {};
let outBytes = 0;
let packNo = 0;
let kept = 0;

function flush() {
  if (!Object.keys(outPack).length) return;
  const raw = Buffer.from(JSON.stringify(outPack), 'utf8');
  const br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: brotliQuality, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } });
  const name = 'pack-' + String(packNo).padStart(4, '0') + '.json.br';
  fs.writeFileSync(path.join(packsDst, name), br);
  for (const gid of Object.keys(outPack)) { const g = byId.get(gid); if (g) g.pack = name; }
  packNo++;
  outPack = {};
  outBytes = 0;
}

for (const f of packFiles) {
  const obj = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(srcRoot, 'packs', f))).toString('utf8'));
  for (const gid of Object.keys(obj)) {
    const texts = (obj[gid] || []).slice(0, maxPerGroup);
    if (!texts.length) continue;
    const g = byId.get(gid);
    if (g) g.count = texts.length;
    outPack[gid] = texts;
    kept += texts.length;
    outBytes += JSON.stringify(texts).length;
    if (outBytes >= chunkRawBytes) flush();
  }
}
flush();
// 只保留实际写出的组
const keptGroups = groups.filter((g) => g.pack && g.pack.indexOf('pack-') === 0);
fs.writeFileSync(path.join(dstRoot, 'index.json'), JSON.stringify({ version: 3, generatedAt: new Date().toISOString(), groups: keptGroups }, null, 0), 'utf8');
// 签名文件共享（复制，保持识别能力完整）
fs.copyFileSync(path.join(srcRoot, 'art-sigs.bin'), path.join(dstRoot, 'art-sigs.bin'));
const sigs = fs.statSync(path.join(srcRoot, 'art-sigs.bin')).size / 4;
fs.writeFileSync(path.join(dstRoot, 'stats.json'), JSON.stringify({ groups: keptGroups.length, pieces: kept, sigs: sigs, packs: packNo, maxPerGroup: maxPerGroup }, null, 1), 'utf8');
let total = 0;
for (const f of fs.readdirSync(packsDst)) total += fs.statSync(path.join(packsDst, f)).size;
console.log('maxPerGroup=' + maxPerGroup, 'groups=' + keptGroups.length, 'pieces=' + kept, 'packs=' + packNo, 'packsMB=' + (total / 1048576).toFixed(1), 'totalMB=' + ((total + fs.statSync(path.join(dstRoot, 'index.json')).size + fs.statSync(path.join(dstRoot, 'art-sigs.bin')).size) / 1048576).toFixed(1));
