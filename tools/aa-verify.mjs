// AA 识别回归：用真实页面 HTML 跑 NeoGriffon 的 AA 识别核心，找出「疑似漏识别」的行
// 用法: node tools/aa-verify.mjs [html路径]
// 依赖: tools/testenv/node_modules/linkedom（仅开发期用，不进便携版）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const requireFromTestenv = createRequire(pathToFileURL(path.join(here, 'testenv', 'package.json')));
const { parseHTML } = requireFromTestenv('linkedom');
const core = requireFromTestenv(path.join(root, 'renderer', 'aa-core.js'));

const htmlPath = process.argv[2] || path.join(root, 'test-fixtures', 'sample-yaruo27.html');
const buf = fs.readFileSync(htmlPath);

// 页面编码识别（日式揭示板多是 Shift_JIS）
function decodeHtml(b) {
  const head = b.subarray(0, 4096).toString('latin1');
  const m = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head);
  let charset = (m ? m[1] : '').toLowerCase();
  if (!charset) charset = 'utf-8';
  if (charset === 'utf8') charset = 'utf-8';
  if (charset === 'shift-jis') charset = 'shift_jis';
  try {
    if (charset === 'utf-8') return b.toString('utf8');
    return new TextDecoder(charset).decode(b);
  } catch (e) {
    return b.toString('utf8');
  }
}
const html = decodeHtml(buf);
const { document } = parseHTML(html);

// 模拟点击：每个 <br> 向上找最近的、含 >=2 个 <br> 的祖先块
const blockSet = new Set();
for (const br of document.querySelectorAll('br')) {
  let el = br.parentNode;
  while (el && el.nodeType === 1) {
    if (el.querySelectorAll('br').length >= 2 && (el.textContent || '').trim()) {
      blockSet.add(el);
      break;
    }
    el = el.parentNode;
  }
}

function artScore(lines) {
  let n = 0;
  for (const line of lines) n += (String(line).match(core.AA_SYMBOLS) || []).length;
  return n;
}

// 放宽版候选：和正式识别同样找右边界，但不做最终校验，用来找“可能漏掉”的文字段
function relaxedCandidate(line) {
  const s = String(line);
  let end = s.length;
  while (end > 0 && core.isSpaceChar(s[end - 1])) end--;
  if (end <= 0) return '';
  let i = end;
  while (i > 0) {
    const ch = s[i - 1];
    if (core.isSpaceChar(ch)) {
      let j = i;
      while (j > 0 && core.isSpaceChar(s[j - 1])) j--;
      const gapLen = i - j;
      const before = j > 0 ? s[j - 1] : '';
      const boundary = (j === 0) || (gapLen >= 3) || (!before) || !core.isProseChar(before);
      if (boundary) break;
      i = j;
      continue;
    }
    if (!core.isProseChar(ch)) break;
    i--;
  }
  let start = i;
  while (start < end && core.isSpaceChar(s[start])) start++;
  return { start: start, text: s.slice(start, end) };
}

function looksLikeText(text) {
  const compact = String(text).replace(/[\s\u3000]/g, '');
  if (compact.length < 4) return false;
  const hira = (compact.match(/[\u3041-\u309f]/g) || []).length;
  const cjk = (compact.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
  const digits = (compact.match(/[0-9]/g) || []).length;
  const bracket = /[【『「（［〈《〔]/.test(compact);
  const sym = (compact.match(core.AA_SYMBOLS) || []).length;
  if (cjk < 2) return false;
  if (!(hira >= 1 || digits >= 2 || bracket)) return false;
  return sym <= compact.length * 0.3;
}

const blocks = [];
let blockIndex = 0;
for (const el of blockSet) {
  blockIndex++;
  const lines = core.extractBlockLines(el);
  const httpLines = lines.filter((l) => l.indexOf('http') >= 0).length;
  const navLike = lines.length > 0 && httpLines > lines.length * 0.3;
  blocks.push({ index: blockIndex, lines: lines, art: artScore(lines), navLike: navLike });
}

let totalLines = 0;
let totalRuns = 0;
let aaBlocks = 0;
const possibleMiss = [];
const allRunTexts = [];
const aaLineTexts = [];
const overSuspect = [];

for (const b of blocks) {
  // 只统计“字符画块”：整块字符画符号 >= 10，避免把导航/目录列表算进来
  if (b.art < 10 || b.navLike) continue;
  aaBlocks++;
  // 按空行切段
  const segs = [];
  let cur = [];
  for (const line of b.lines) {
    if (core.isBlankLine(line)) {
      if (cur.length) { segs.push(cur); cur = []; }
    } else cur.push(line);
  }
  if (cur.length) segs.push(cur);

  for (const seg of segs) {
    totalLines += seg.length;
    const runs = core.detectRuns(seg);
    totalRuns += runs.length;
    for (const r of runs) {
      allRunTexts.push(r.text);
      const compact = r.text.replace(/[\\s\\u3000]/g, '');
      const sym = (compact.match(core.AA_SYMBOLS) || []).length;
      if (compact.length >= 6 && (/[／＼｜＿￣]/.test(compact) || /[:：]{3,}|[iｲ]{2}[:：]/.test(compact) || sym > compact.length * 0.45)) {
        overSuspect.push(r.text);
      }
    }
    for (const l of seg) aaLineTexts.push(l);
    const runLines = new Set(runs.map((r) => r.lineIndex));
    for (let i = 0; i < seg.length; i++) {
      if (runLines.has(i)) continue;
      const cand = relaxedCandidate(seg[i]);
      if (!cand) continue;
      if (cand.start < 10) continue;
      const prefix = seg[i].slice(0, cand.start);
      if (!/[\/\\\\|／＼｜＿￣\u2500-\u257f\u2580-\u259f]/.test(prefix)) continue;
      if (!looksLikeText(cand.text)) continue;
      possibleMiss.push({ block: b.index, line: i + 1, text: seg[i], candidate: cand.text });
    }
  }
}

const phrases = ['死ね。', '【そうして無惨が狙ったのは', '魔王の力', '…………っ！！', 'ヴィンテド・ファイヤ', '多元重奏飽和砲撃', 'イリヤの放った魔力砲', '大海魔を生け贄にした砲撃', '普通ならできないだろうね', 'ディエゴ・ブランドー', '無惨様の回避', '命中【1D100', 'あんこ'];
const phraseReport = phrases.map((ph) => ({
  phrase: ph,
  inPage: aaLineTexts.some((l) => l.indexOf(ph) >= 0),
  recognized: allRunTexts.some((t) => t.indexOf(ph) >= 0)
}));

fs.mkdirSync(path.join(root, 'test-output'), { recursive: true });
const out = [];
out.push('====== AA 识别回归报告 ======');
out.push('样本: ' + path.basename(htmlPath));
out.push('总块: ' + blocks.length + '  字符画块: ' + aaBlocks + '  块内行数: ' + totalLines + '  识别到文字: ' + totalRuns);
out.push('疑似漏识别: ' + possibleMiss.length);
out.push('');
out.push('------ 关键句回归 ------');
for (const p of phraseReport) {
  out.push('  ' + (p.recognized ? '[OK]  ' : (p.inPage ? '[MISS]' : '[不在]')) + ' ' + p.phrase);
}
out.push('');
out.push('------ 识别样本（前 25 条） ------');
for (const t of allRunTexts.slice(0, 25)) out.push('  ' + t);
out.push('');
out.push('------ 可能过圈（识别结果里混入字符画痕迹）: ' + overSuspect.length + ' ------');
for (const t of overSuspect.slice(0, 30)) out.push('  ' + t);

out.push('');
out.push('------ 疑似漏识别（有像文字的右侧内容，但被判定拒绝）------');
for (const m of possibleMiss) {
  out.push('[块 ' + m.block + ' 行 ' + m.line + '] 原文: ' + m.text);
  out.push('    候选: ' + m.candidate);
}
fs.writeFileSync(path.join(root, 'test-output', 'aa-verify.txt'), out.join('\n'), 'utf8');
fs.writeFileSync(path.join(root, 'test-output', 'aa-verify.json'), JSON.stringify({
  source: path.basename(htmlPath),
  time: new Date().toISOString(),
  blocks: blocks.length,
  aaBlocks: aaBlocks,
  lines: totalLines,
  runs: totalRuns,
  possibleMiss: possibleMiss
}, null, 2), 'utf8');

console.log(out.slice(0, 4).join('\n'));
console.log('疑似漏识别: ' + possibleMiss.length);
