// 直接从 MLT 数据集 zip 构建 AA 库（不落 2.3GB 临时文件）
// 用法: node tools/build-aa-lib-zip.cjs <zip> <输出目录>
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const zipPath = process.argv[2];
const outRoot = process.argv[3] || path.join(__dirname, '..', 'aa-lib-new');
if (!zipPath) { console.error('用法: node tools/build-aa-lib-zip.cjs <zip> [输出目录]'); process.exit(1); }
fs.mkdirSync(path.join(outRoot, 'packs'), { recursive: true });

const fd = fs.openSync(zipPath, 'r');
const size = fs.statSync(zipPath).size;

// ---- 读取 EOCD ----
const tailLen = Math.min(size, 65557);
const tail = Buffer.alloc(tailLen);
fs.readSync(fd, tail, 0, tailLen, size - tailLen);
let eocd = -1;
for (let i = tailLen - 22; i >= 0; i--) {
  if (tail.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
}
if (eocd < 0) throw new Error('找不到 zip EOCD');
const entryCount = tail.readUInt16LE(eocd + 10);
const cdSize = tail.readUInt32LE(eocd + 12);
const cdOffset = tail.readUInt32LE(eocd + 16);
const cd = Buffer.alloc(cdSize);
fs.readSync(fd, cd, 0, cdSize, cdOffset);

// ---- 解析目录 ----
const utf8Strict = new TextDecoder('utf-8', { fatal: true });
const sjisStrict = new TextDecoder('shift_jis', { fatal: true });
const utf8Lenient = new TextDecoder('utf-8', { fatal: false });
const sjisLenient = new TextDecoder('shift_jis', { fatal: false });
const KANA = /[\u3040-\u30ff\u3400-\u9fff]/;

function decodeName(buf, flags) {
  if (flags & 0x800) {
    try { return utf8Strict.decode(buf); } catch (e) { /* fallthrough */ }
  }
  try {
    const u = utf8Strict.decode(buf);
    if (KANA.test(u)) return u;
  } catch (e) { /* ignore */ }
  try { return sjisStrict.decode(buf); }
  catch (e) {
    try { return utf8Lenient.decode(buf); } catch (e2) { return sjisLenient.decode(buf); }
  }
}

function decodeText(buf) {
  try {
    const u = utf8Strict.decode(buf);
    if (KANA.test(u)) return u;
  } catch (e) { /* ignore */ }
  try { return sjisStrict.decode(buf); } catch (e) { return sjisLenient.decode(buf); }
}

const entries = [];
let off = 0;
while (off + 46 <= cd.length) {
  if (cd.readUInt32LE(off) !== 0x02014b50) break;
  const flags = cd.readUInt16LE(off + 8);
  const method = cd.readUInt16LE(off + 10);
  const compSize = cd.readUInt32LE(off + 20);
  const nameLen = cd.readUInt16LE(off + 28);
  const extraLen = cd.readUInt16LE(off + 30);
  const commentLen = cd.readUInt16LE(off + 32);
  const localOff = cd.readUInt32LE(off + 42);
  const nameBuf = cd.subarray(off + 46, off + 46 + nameLen);
  const name = decodeName(nameBuf, flags);
  if (/\.mlt$/i.test(name) && compSize > 0) entries.push({ name, method, compSize, localOff });
  off += 46 + nameLen + extraLen + commentLen;
}
console.log('mlt entries:', entries.length, '/', entryCount);

function readEntry(ent) {
  const lh = Buffer.alloc(30);
  fs.readSync(fd, lh, 0, 30, ent.localOff);
  const nlen = lh.readUInt16LE(26);
  const elen = lh.readUInt16LE(28);
  const dataOff = ent.localOff + 30 + nlen + elen;
  const comp = Buffer.alloc(ent.compSize);
  let got = 0;
  while (got < ent.compSize) {
    const n = fs.readSync(fd, comp, got, ent.compSize - got, dataOff + got);
    if (!n) break;
    got += n;
  }
  if (ent.method === 0) return comp;
  return zlib.inflateRawSync(comp);
}

function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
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
const seen = new Set();
const sigSet = new Set();
let pack = {};
let packBytes = 0;
let packNo = 0;
function flush() {
  if (!Object.keys(pack).length) return;
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(pack), 'utf8'), { level: 6 });
  const name = 'pack-' + String(packNo).padStart(4, '0') + '.json.gz';
  fs.writeFileSync(path.join(outRoot, 'packs', name), gz);
  for (const g of groups) if (g.pack === undefined && pack[g.id]) g.pack = name;
  packNo++;
  pack = {};
  packBytes = 0;
}

let kept = 0;
entries.sort((a, b) => a.name.localeCompare(b.name));
for (let fi = 0; fi < entries.length; fi++) {
  const ent = entries[fi];
  const rel = ent.name.replace(/\\/g, '/');
  const segs = rel.split('/').filter((s) => s && s !== '.' && s !== '..');
  if (segs.length < 2) continue;
  if (/^HukuTemp/.test(segs[0])) segs.shift();
  const mltName = segs[segs.length - 1].replace(/\.mlt$/i, '');
  const category = segs.slice(0, -1).join('/');
  const gid = crypto.createHash('sha1').update(rel).digest('hex').slice(0, 12);
  const texts = [];
  try {
    const txt = decodeText(readEntry(ent));
    for (const rawPiece of txt.split(/^\[SPLIT\][ \t]*$/m)) {
      let piece = cleanPiece(rawPiece);
      if (!piece) continue;
      if (/最終更新日/.test(piece) && piece.split('\n').length <= 2) continue;
      if (/^【>>1さん】/.test(piece) && piece.split('\n').length <= 2) continue;
      const lines = piece.split('\n');
      if (lines.length < 2 || piece.length < 10) continue;
      const key = crypto.createHash('sha1').update(piece).digest('hex');
      if (seen.has(key)) continue;
      seen.add(key);
      texts.push(piece);
      kept++;
      for (const line of lines) {
        if (!isArtLine(line)) continue;
        const t = line.trim();
        if (!t) continue;
        for (const len of [6, 10, 16]) sigSet.add(hash32(t.length >= len ? t.slice(0, len) : t));
        break;
      }
    }
  } catch (e) {
    console.log('ERR', rel, e.message);
  }
  if (texts.length) {
    pack[gid] = texts;
    packBytes += JSON.stringify(texts).length;
    groups.push({ id: gid, name: mltName, category, count: texts.length, pack: undefined });
    if (packBytes >= 4 * 1024 * 1024) flush();
  }
  if ((fi + 1) % 300 === 0) console.log('files', fi + 1 + '/' + entries.length, 'groups', groups.length, 'pieces', kept, 'sigs', sigSet.size, 'packs', packNo);
}
flush();
const sigArr = Uint32Array.from(sigSet).sort();
fs.writeFileSync(path.join(outRoot, 'art-sigs.bin'), Buffer.from(sigArr.buffer));
fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify({ version: 2, generatedAt: new Date().toISOString(), groups }, null, 0), 'utf8');
fs.writeFileSync(path.join(outRoot, 'stats.json'), JSON.stringify({ groups: groups.length, pieces: kept, sigs: sigArr.length, packs: packNo }, null, 1), 'utf8');
console.log('DONE groups=' + groups.length + ' pieces=' + kept + ' sigs=' + sigArr.length + ' packs=' + packNo);
