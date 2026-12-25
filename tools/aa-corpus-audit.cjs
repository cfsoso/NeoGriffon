// 批量检查整个 HTML 语料库的 AA 识别质量：逐文件统计 + 收集疑似漏识别/误圈
// 用法: node tools/aa-corpus-audit.cjs [目录]
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const req = createRequire(path.join(__dirname, 'testenv', 'package.json'));
const { parseHTML } = req('linkedom');
const enc = require('../renderer/encoding.js');
const core = require('../renderer/aa-core.js');

const dir = process.argv[2] || path.join(__dirname, '..', 'test-fixtures', 'corpus');
const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.html')).sort();
if (!files.length) { console.error('没有找到 html 文件'); process.exit(1); }

const artishRe = /[\u30fd\u30fe\u309d\u309e\u4e36\u4e3f\u4e42\u3003\u8fbb\u5f3c]/;

function independentCandidate(line) {
  const s = String(line);
  let end = s.length;
  while (end > 0 && core.isSpaceChar(s[end - 1])) end--;
  if (end <= 0) return null;
  let i = end;
  while (i > 0) {
    const ch = s[i - 1];
    if (core.isSpaceChar(ch)) {
      let j = i;
      while (j > 0 && core.isSpaceChar(s[j - 1])) j--;
      const gap = i - j;
      const before = j > 0 ? s[j - 1] : '';
      if (j === 0 || gap >= 2 || !before || !core.isProseChar(before)) break;
      i = j;
      continue;
    }
    if (!core.isProseChar(ch)) break;
    i--;
  }
  let start = i;
  while (start < end && core.isSpaceChar(s[start])) start++;
  if (start >= end) return null;
  let gapBefore = 0;
  let k = start - 1;
  while (k >= 0 && core.isSpaceChar(s[k])) { gapBefore++; k--; }
  return { start, text: s.slice(start, end), gapBefore };
}

const rows = [];
const missedAll = [];
const overAll = [];

for (const file of files) {
  const dec = enc.decodeBuffer(fs.readFileSync(path.join(dir, file)));
  const { document } = parseHTML(dec.text);
  const blocks = [];
  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    if (!el.querySelectorAll) continue;
    if (el.querySelectorAll('br').length < 2) continue;
    if (!(el.textContent || '').trim()) continue;
    let hasChildBlock = false;
    for (const ch of Array.from(el.children)) {
      if (ch.querySelectorAll && ch.querySelectorAll('br').length >= 2) { hasChildBlock = true; break; }
    }
    if (hasChildBlock) continue;
    blocks.push(el);
  }

  let aaBlocks = 0;
  let hits = 0;
  let missed = 0;
  let over = 0;
  for (const el of blocks) {
    let raw = [];
    try { raw = core.extractBlockLines(el); } catch (e) { continue; }
    if (!raw.length) continue;
    if (!core.isAaLikeBlock(raw)) continue;
    aaBlocks++;
    const runs = core.detectRuns(raw, { relaxedPrefix: true });
    hits += runs.length;
    const runLines = new Set(runs.map((r) => r.lineIndex));

    // 误圈候选：结果里含图案部件、或高符号占比、或极少字符种类
    for (const r of runs) {
      const compact = String(r.text).replace(/[\s\u3000]/g, '');
      const sym = (compact.match(core.AA_SYMBOLS) || []).length;
      const distinct = new Set(compact).size;
      if (artishRe.test(compact) || (compact.length >= 6 && (distinct <= 3 || sym > compact.length * 0.45))) {
        over++;
        if (overAll.length < 120) overAll.push({ file, line: r.lineIndex + 1, text: r.text });
      }
    }

    for (let i = 0; i < raw.length; i++) {
      if (runLines.has(i)) continue;
      const cand = independentCandidate(raw[i]);
      if (!cand || cand.start < 10) continue;
      const compact = cand.text.replace(/[\s\u3000]/g, '');
      if (compact.length < 4) continue;
      if (artishRe.test(compact)) continue;
      const sym = (compact.match(core.AA_SYMBOLS) || []).length;
      if (sym > compact.length * 0.25) continue;
      const hira = (compact.match(/[\u3041-\u309f]/g) || []).length;
      const kanji = (compact.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
      const kata = (compact.match(/[\u30a0-\u30ff]/g) || []).length;
      const latin = /^[A-Za-z！？!?…。]+$/.test(compact) && compact.length >= 4;
      // 像人话：假名/汉字够多、或纯标点/字母喊叫
      const humanLike = (hira + kanji + kata >= 3 && (hira + kanji >= 2)) || latin || /^[。！？…、，,.?!]+$/.test(compact);
      if (!humanLike) continue;
      if (compact.length <= 4 && !/[。！？…」』】]$/.test(compact) && cand.gapBefore < 2) continue;
      // 排除明显图案：重复的 二/三/寸/州/彡 等部件
      if ((compact.match(/[二三四从寸州彡丁厂]/g) || []).length >= 2) continue;
      if (new Set(compact).size <= 3) continue;
      missed++;
      if (missedAll.length < 300) missedAll.push({ file, line: i + 1, text: cand.text });
    }
  }
  rows.push({ file, blocks: blocks.length, aaBlocks, hits, missed, over });
}

const outDir = path.join(__dirname, '..', 'test-output');
fs.mkdirSync(outDir, { recursive: true });
const total = rows.reduce((a, r) => ({ blocks: a.blocks + r.blocks, aaBlocks: a.aaBlocks + r.aaBlocks, hits: a.hits + r.hits, missed: a.missed + r.missed, over: a.over + r.over }), { blocks: 0, aaBlocks: 0, hits: 0, missed: 0, over: 0 });

const lines = [];
lines.push('====== AA 语料库批量检查 ======');
lines.push('文件数: ' + files.length);
lines.push('合计: blocks=' + total.blocks + ' aaBlocks=' + total.aaBlocks + ' hits=' + total.hits + ' 疑似漏识别=' + total.missed + ' 疑似误圈=' + total.over);
lines.push('');
lines.push('------ 每个文件的统计（漏/误 > 0 才列出）------');
for (const r of rows) {
  if (r.missed || r.over) lines.push(r.file + '  blocks=' + r.blocks + ' aa=' + r.aaBlocks + ' hits=' + r.hits + ' 漏=' + r.missed + ' 误=' + r.over);
}
lines.push('');
lines.push('------ 疑似漏识别样例（前 120）------');
for (const m of missedAll.slice(0, 120)) lines.push('[' + m.file + ' L' + m.line + '] ' + JSON.stringify(m.text));
lines.push('');
lines.push('------ 疑似误圈样例（前 60）------');
for (const o of overAll.slice(0, 60)) lines.push('[' + o.file + ' L' + o.line + '] ' + JSON.stringify(o.text));
fs.writeFileSync(path.join(outDir, 'aa-corpus-audit.txt'), lines.join('\n'), 'utf8');
fs.writeFileSync(path.join(outDir, 'aa-corpus-audit.json'), JSON.stringify({ total, rows, missed: missedAll, over: overAll }, null, 2), 'utf8');
console.log(lines.slice(0, 3).join('\n'));
