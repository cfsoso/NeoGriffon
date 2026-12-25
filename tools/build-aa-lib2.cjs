// AA 库构建 v2：分组打包（每包约 4MB 原始 JSON），避免海量小文件
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const rawRoot = process.argv[2] || path.join(__dirname, '..', 'aa-dataset', 'raw');
const outRoot = process.argv[3] || path.join(__dirname, '..', 'aa-lib');
const packsDir = path.join(outRoot, 'packs');
fs.mkdirSync(packsDir, { recursive: true });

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

const files = [];
for (const part of fs.readdirSync(rawRoot)) {
  const partDir = path.join(rawRoot, part);
  if (!fs.statSync(partDir).isDirectory()) continue;
  for (const inner of fs.readdirSync(partDir).filter((n) => fs.statSync(path.join(partDir, n)).isDirectory())) {
    walk(path.join(partDir, inner), files);
  }
}
console.log('mlt files:', files.length);

const decoder = new TextDecoder('shift_jis', { fatal: false });
const groups = [];
const seenPieces = new Set();
const sigSet = new Set();
// 包
let pack = {};
let packBytes = 0;
let packNo = 0;

function flushPack() {
  if (!Object.keys(pack).length) return;
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(pack), 'utf8'), { level: 6 });
  const name = 'pack-' + String(packNo).padStart(4, '0') + '.json.gz';
  fs.writeFileSync(path.join(packsDir, name), gz);
  for (const g of groups) {
    if (g.pack === undefined && pack[g.id]) g.pack = name;
  }
  packNo++;
  pack = {};
  packBytes = 0;
}

let kept = 0;
let visited = 0;
for (let fi = 0; fi < files.length; fi++) {
  const file = files[fi];
  const rel = file.replace(/\\/g, '/');
  const rootIdx = rel.indexOf('/HukuTemp');
  const relPath = rootIdx >= 0 ? rel.slice(rootIdx + 1) : rel;
  const segs = relPath.split('/');
  const mltName = segs[segs.length - 1].replace(/\.mlt$/i, '');
  const category = segs.slice(1, -1).join('/');
  const gid = crypto.createHash('sha1').update(relPath).digest('hex').slice(0, 12);
  const texts = [];
  try {
    const txt = decoder.decode(fs.readFileSync(file));
    const rawPieces = txt.split(/^\[SPLIT\][ \t]*$/m);
    for (const rawPiece of rawPieces) {
      visited++;
      let piece = cleanPiece(rawPiece);
      if (!piece) continue;
      if (/最終更新日/.test(piece) && piece.split('\n').length <= 2) continue;
      if (/^【>>1さん】/.test(piece) && piece.split('\n').length <= 2) continue;
      const lines = piece.split('\n');
      if (lines.length < 2 || piece.length < 10) continue;
      const key = crypto.createHash('sha1').update(piece).digest('hex');
      if (seenPieces.has(key)) continue;
      seenPieces.add(key);
      texts.push(piece);
      kept++;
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
    pack[gid] = texts;
    packBytes += JSON.stringify(texts).length;
    groups.push({ id: gid, name: mltName, category: category, count: texts.length, pack: undefined });
    if (packBytes >= 4 * 1024 * 1024) flushPack();
  }
  if ((fi + 1) % 300 === 0) console.log('files', fi + 1 + '/' + files.length, 'groups', groups.length, 'pieces', kept, 'sigs', sigSet.size, 'packs', packNo);
}
flushPack();
const sigArr = Uint32Array.from(sigSet).sort();
fs.writeFileSync(path.join(outRoot, 'art-sigs.bin'), Buffer.from(sigArr.buffer));
fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify({ version: 2, generatedAt: new Date().toISOString(), groups: groups }, null, 0), 'utf8');
fs.writeFileSync(path.join(outRoot, 'stats.json'), JSON.stringify({ mltFiles: files.length, groups: groups.length, pieces: kept, sigs: sigArr.length, packs: packNo }, null, 1), 'utf8');
console.log('DONE groups=' + groups.length + ' pieces=' + kept + ' sigs=' + sigArr.length + ' packs=' + packNo);
