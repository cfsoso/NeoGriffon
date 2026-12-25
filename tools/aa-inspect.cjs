// AA 识别检查：对指定 HTML 跑识别核心，找出误圈/漏识别
// 用法: node tools/aa-inspect.cjs <html路径>
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const req = createRequire(path.join(__dirname, 'testenv', 'package.json'));
const { parseHTML } = req('linkedom');
const enc = require('../renderer/encoding.js');
const core = require('../renderer/aa-core.js');

const file = process.argv[2];
if (!file) { console.error('用法: node tools/aa-inspect.cjs <html>'); process.exit(1); }
const html = enc.decodeBuffer(fs.readFileSync(file)).text;
const { document } = parseHTML(html);

// 与 app.js 的 findAaBlocksAll 一致：含 >=2 br 的“最深层”块，排除导航/链接块
const blocks = new Set();
for (const br of document.querySelectorAll('br')) {
  let el = br.parentNode;
  while (el && el.nodeType === 1) {
    if (el.querySelectorAll('br').length >= 2 && (el.textContent || '').trim()) { blocks.add(el); break; }
    el = el.parentNode;
  }
}
const list = [];
for (const el of blocks) {
  let raw = [];
  try { raw = core.extractBlockLines(el); } catch (e) { continue; }
  if (!raw.length) continue;
  const httpLines = raw.filter((l) => l.indexOf('http') >= 0).length;
  if (httpLines > raw.length * 0.3) continue;
  list.push(raw);
}

const artRe = /[\u30fd\u30fe\u309d\u309e\u4e36\u4e3f\u4e42\u3003\u594e\u8fbb\u5f3c]/;
const strongEnd = /[。！？…」』】]$/;
let totalLines = 0;
let totalRuns = 0;
const suspicious = [];
const allRuns = [];
const nearMiss = [];

function relaxedCandidate(line) {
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
      const gapLen = i - j;
      const before = j > 0 ? s[j - 1] : '';
      if ((j === 0) || (gapLen >= 2) || !before || !core.isProseChar(before)) break;
      i = j;
      continue;
    }
    if (!core.isProseChar(ch)) break;
    i--;
  }
  let start = i;
  while (start < end && core.isSpaceChar(s[start])) start++;
  return { start, text: s.slice(start, end) };
}

let bi = 0;
for (const raw of list) {
  bi++;
  totalLines += raw.length;
  const runs = core.detectRuns(raw);
  totalRuns += runs.length;
  const runLines = new Set(runs.map((r) => r.lineIndex));
  for (const r of runs) {
    const compact = String(r.text).replace(/[\s\u3000]/g, '');
    allRuns.push({ b: bi, line: r.lineIndex + 1, start: r.start, len: compact.length, text: r.text });
    const art = artRe.test(compact);
    const sym = (compact.match(core.AA_SYMBOLS) || []).length;
    const bad =
      art ||
      (compact.length <= 6 && !strongEnd.test(compact) && !/^[【『「（［〈《〔]/.test(compact) && !/[0-9]/.test(compact)) ||
      (r.start < 27 && compact.length < 10) ||
      (sym > 0 && compact.length <= 8);
    if (bad) suspicious.push({ b: bi, line: r.lineIndex + 1, start: r.start, len: compact.length, sym, art, text: r.text });
  }
  for (let i = 0; i < raw.length; i++) {
    if (runLines.has(i)) continue;
    const cand = relaxedCandidate(raw[i]);
    if (!cand || cand.start < 10) continue;
    const prefix = raw[i].slice(0, cand.start);
    const prefixHasArt = /[\/\\|／＼｜＿￣\u2500-\u257f\u2580-\u259f]/.test(prefix);
    const prefixProse = (prefix.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
    if (!prefixHasArt && prefixProse >= 3) continue;
    const compact = cand.text.replace(/[\s\u3000]/g, '');
    const hira = (compact.match(/[\u3041-\u309f]/g) || []).length;
    const kanji = (compact.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
    const sym2 = (compact.match(core.AA_SYMBOLS) || []).length;
    const artish2 = /[\u30fd\u30fe\u309d\u309e\u4e36\u4e3f\u4e42\u3003\u8fbb\u5f3c]/.test(compact);
    const dialogueLike = !artish2 && sym2 <= compact.length * 0.2 &&
      (hira >= 1 || /[。！？…]$/.test(compact) || kanji >= 2);
    if (compact.length >= 2 && dialogueLike) {
      nearMiss.push({ b: bi, line: i + 1, start: cand.start, text: cand.text });
    }
  }
}

const outDir = path.join(__dirname, '..', 'test-output');
fs.mkdirSync(outDir, { recursive: true });
const report = {
  file: path.basename(file),
  blocks: list.length,
  lines: totalLines,
  runs: totalRuns,
  suspicious,
  nearMiss
};
fs.writeFileSync(path.join(outDir, 'aa-inspect.json'), JSON.stringify(report, null, 2), 'utf8');

const lines = [];
lines.push('====== AA 识别检查 ======');
lines.push('文件: ' + report.file);
lines.push('块: ' + report.blocks + '  行: ' + report.lines + '  识别: ' + report.runs);
lines.push('');
lines.push('------ 可能误圈 (' + suspicious.length + ') ------');
for (const s of suspicious.slice(0, 80)) {
  lines.push('[b' + s.b + ' 行' + s.line + ' 列' + s.start + ' len=' + s.len + ' sym=' + s.sym + '] ' + s.text);
}
lines.push('');
lines.push('------ 可能漏识别 (' + nearMiss.length + ') ------');
for (const m of nearMiss.slice(0, 80)) {
  lines.push('[b' + m.b + ' 行' + m.line + ' 列' + m.start + '] ' + m.text);
}
fs.writeFileSync(path.join(outDir, 'aa-inspect.txt'), lines.join('\n'), 'utf8');

// 针对用户关心的句子打印细节
const probes = ['語してしまい', '川や奎奎', '知らぬこととはいえ', '嬉々として', '懐かしさ'];
lines.push('');
lines.push('------ 指定句检查 ------');
for (const p of probes) {
  let found = false;
  for (let k = 0; k < list.length; k++) {
    for (let i = 0; i < list[k].length; i++) {
      if (list[k][i].indexOf(p) < 0) continue;
      found = true;
      const rawLine = list[k][i];
      const r = core.findTextRun(rawLine);
      lines.push('[句: ' + p + '] b' + (k + 1) + ' 行' + (i + 1));
      lines.push('  原文: ' + JSON.stringify(rawLine));
      lines.push('  识别: ' + (r ? JSON.stringify({ start: r.start, text: r.text }) : 'null'));
      if (r) {
        const before = rawLine.slice(0, r.start);
        lines.push('  前缀: ' + JSON.stringify(before));
      }
    }
  }
  if (!found) lines.push('[句: ' + p + '] 未在页面中找到');
}
fs.writeFileSync(path.join(outDir, 'aa-inspect.txt'), lines.join('\n'), 'utf8');
console.log(lines.slice(0, 3).join('\n'));
console.log('误圈: ' + suspicious.length + '  漏识别候选: ' + nearMiss.length);
