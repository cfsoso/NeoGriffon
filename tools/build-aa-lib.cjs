// 从 MLT 收拢数据构建 NeoGriffon 的 AA 库
// 用法: node tools/build-aa-lib.cjs [raw目录] [输出目录]
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const rawRoot = process.argv[2] || path.join(__dirname, '..', 'aa-dataset', 'raw');
const outRoot = process.argv[3] || path.join(__dirname, '..', 'aa-lib');
const shard = parseInt(process.argv[4], 10) || 0;
const shards = Math.max(1, parseInt(process.argv[5], 10) || 1);
const piecesDir = path.join(outRoot, 'pieces');
fs.mkdirSync(piecesDir, { recursive: true });

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (/\.mlt$/i.test(name)) acc.push(p);
  }
  return acc;
}

function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function cleanPiece(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const out = lines.map((l) => l.replace(/[ \t\u3000]+$/g, ''));
  while (out.length && out[0].trim() === '') out.shift();
  while (out.length && out[out.length - 1].trim() === '') out.pop();
  return out.join('\n');
}

function isArtLine(line) {
  const compact = line.replace(/\s/g, '');
  if (compact.length < 2) return false;
  const art = (compact.match(/[／＼｜＿￣｀´\/\\|<>＝＋()\[\]{}゛゜]/g) || []).length;
  return art / compact.length >= 0.12;
}

const groups = [];
const sigSet = new Set();
const seenPieces = new Set();
let totalPieces = 0;
let keptPieces = 0;
let filesDone = 0;

const files = [];
for (const part of fs.readdirSync(rawRoot)) {
  const partDir = path.join(rawRoot, part);
  if (!fs.statSync(partDir).isDirectory()) continue;
  const inner = fs.readdirSync(partDir).filter((n) => fs.statSync(path.join(partDir, n)).isDirectory());
  for (const rootName of inner) walk(path.join(partDir, rootName), files);
}
const myFiles = files.filter((f, i) => i % shards === shard);
console.log('mlt files:', files.length, 'shard', shard, '/', shards, 'mine', myFiles.length);

const decoder = new TextDecoder('shift_jis', { fatal: false });

for (const file of myFiles) {
  filesDone++;
  const rel = file.replace(/\\/g, '/');
  const rootIdx = rel.indexOf('/HukuTemp');
  const relPath = rootIdx >= 0 ? rel.slice(rootIdx + 1) : rel;
  const segs = relPath.split('/');
  const mltName = segs[segs.length - 1].replace(/\.mlt$/i, '');
  const category = segs.slice(1, -1).join('/');
  const gid = crypto.createHash('sha1').update(relPath).digest('hex').slice(0, 12);
  let texts = [];
  try {
    const buf = fs.readFileSync(file);
    const txt = decoder.decode(buf);
    const rawPieces = txt.split(/^\[SPLIT\][ \t]*$/m);
    for (let pi = 0; pi < rawPieces.length; pi++) {
      let piece = cleanPiece(rawPieces[pi]);
      if (!piece) continue;
      if (/最終更新日/.test(piece) && piece.split('\n').length <= 2) continue;
      if (/^【>>1さん】/.test(piece) && piece.split('\n').length <= 2) continue;
      const lines = piece.split('\n');
      if (lines.length < 2 || piece.length < 10) continue;
      const key = crypto.createHash('sha1').update(piece).digest('hex');
      if (seenPieces.has(key)) { totalPieces++; continue; }
      seenPieces.add(key);
      totalPieces++;
      if (keptPieces % 1000 === 0 && seenPieces.size > 2000000) { /* 限内存，不要无限涨 */ }
      texts.push(piece);
      keptPieces++;
      // 识别签名：首个非空行的前缀
      for (const line of lines) {
        if (!isArtLine(line)) continue;
        const t = line.trim();
        if (!t) continue;
        for (const len of [6, 10, 16]) {
          if (t.length >= len) sigSet.add(hash32(t.slice(0, len)));
          else sigSet.add(hash32(t));
        }
        break;
      }
    }
  } catch (e) {
    console.log('ERR', file, e.message);
  }
  if (texts.length) {
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify(texts), 'utf8'), { level: 6 });
    const fname = gid + '.json.gz';
    fs.writeFileSync(path.join(piecesDir, fname), gz);
    groups.push({ id: gid, name: mltName, category: category, count: texts.length, file: fname });
  }
  if (filesDone % 300 === 0) console.log('files', filesDone + '/' + myFiles.length, 'pieces kept', keptPieces, 'sig', sigSet.size);
}

const sigArr = Uint32Array.from(sigSet).sort();
const suffix = shards > 1 ? ('-shard' + shard) : '';
fs.writeFileSync(path.join(outRoot, 'art-sigs' + suffix + '.bin'), Buffer.from(sigArr.buffer));
fs.writeFileSync(path.join(outRoot, 'index' + suffix + '.json'), JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), groups: groups }, null, 0), 'utf8');
fs.writeFileSync(path.join(outRoot, 'stats' + suffix + '.json'), JSON.stringify({ mltFiles: myFiles.length, pieces: keptPieces, groups: groups.length, sigs: sigArr.length }, null, 1), 'utf8');
console.log('DONE groups=' + groups.length + ' pieces=' + keptPieces + ' sigs=' + sigArr.length);
