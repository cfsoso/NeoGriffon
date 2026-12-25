// 自动挑出“明显像人话却没被识别”的行：用独立的扫描逻辑，不依赖识别规则本身
// 用法: node tools/aa-miss-check.cjs <html>
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const req = createRequire(path.join(__dirname, 'testenv', 'package.json'));
const { parseHTML } = req('linkedom');
const enc = require('../renderer/encoding.js');
const core = require('../renderer/aa-core.js');

const file = process.argv[2];
if (!file) { console.error('用法: node tools/aa-miss-check.cjs <html>'); process.exit(1); }
const html = enc.decodeBuffer(fs.readFileSync(file)).text;
const { document } = parseHTML(html);

const blocks = new Set();
for (const br of document.querySelectorAll('br')) {
  let el = br.parentNode;
  while (el && el.nodeType === 1) {
    if (el.querySelectorAll('br').length >= 2 && (el.textContent || '').trim()) { blocks.add(el); break; }
    el = el.parentNode;
  }
}

// 独立扫描：从行尾往前，取一段“正文样”的字符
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

const artish = /[\u30fd\u30fe\u309d\u309e\u4e36\u4e3f\u4e42\u3003\u8fbb\u5f3c]/;

const missed = [];
const overs = [];
let aaBlocks = 0;
let lines = 0;
for (const el of blocks) {
  let raw = [];
  try { raw = core.extractBlockLines(el); } catch (e) { continue; }
  if (!raw.length) continue;
  if (!core.isAaLikeBlock(raw)) continue;
  aaBlocks++;
  const runs = core.detectRuns(raw, { relaxedPrefix: true });
  const detMap = new Map(runs.map((r) => [r.lineIndex, r]));
  lines += raw.length;
  for (let i = 0; i < raw.length; i++) {
    const det = detMap.get(i);
    if (det) {
      const compact = det.text.replace(/[\s\u3000]/g, '');
      const sym = (compact.match(core.AA_SYMBOLS) || []).length;
      if (artish.test(compact) || (compact.length <= 5 && !/[。！？…」』】]$/.test(compact) && sym >= 2)) {
        overs.push({ line: i + 1, text: det.text });
      }
      continue;
    }
    const cand = independentCandidate(raw[i]);
    if (!cand || cand.start < 10) continue;
    const compact = cand.text.replace(/[\s\u3000]/g, '');
    if (compact.length < 2) continue;
    if (artish.test(compact)) continue;
    const sym = (compact.match(core.AA_SYMBOLS) || []).length;
    if (sym > compact.length * 0.25) continue;
    const kana = (compact.match(/[\u3041-\u309f\u30a0-\u30ff]/g) || []).length;
    const kanji = (compact.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
    const punctOnly = /^[。！？…、，,\.\?!]+$/.test(compact);
    const latin = /^[A-Za-z！？!?…。]+$/.test(compact) && compact.length >= 4;
    // 独立判定：像人话
    const humanLike = (kana + kanji >= 2) || punctOnly || latin;
    if (!humanLike) continue;
    // 明显是图案碎片的排除：极短且无句末标点、且没有留白
    if (compact.length <= 4 && !/[。！？…」』】]$/.test(compact) && cand.gapBefore < 2) continue;
    missed.push({ line: i + 1, start: cand.start, gap: cand.gapBefore, text: cand.text });
  }
}

// 二次分拣：只留“明显像人话”的（假名/汉字足够、不是重复图案）
const humanLike = missed.filter((m) => {
  const compact = String(m.text).replace(/[\s\u3000]/g, '');
  const hira = (compact.match(/[\u3041-\u309f]/g) || []).length;
  const kanji = (compact.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
  const artRepeat = (compact.match(/[ニ二从三丁圭罠卯丿丶乃乂彡辷ゝゞヽヾ]/g) || []).length;
  if (artRepeat >= 2) return false;
  if (/[:;\\/|＿￣＝]/.test(compact) && compact.length < 12) return false;
  return (hira >= 2 || kanji >= 3) && compact.length >= 4;
});

fs.mkdirSync(path.join(__dirname, '..', 'test-output'), { recursive: true });
const out = [];
out.push('====== 自动漏识别检查 ======');
out.push('文件: ' + path.basename(file));
out.push('AA 块: ' + aaBlocks + '  行: ' + lines + '  疑似漏识别: ' + missed.length + '  其中像人话: ' + humanLike.length + '  疑似误圈: ' + overs.length);
out.push('');
out.push('------ 像人话却漏识别（重点看这段，应为空）------');
for (const m of humanLike) out.push('[行' + m.line + ' 列' + m.start + ' gap=' + m.gap + '] ' + JSON.stringify(m.text));
out.push('');
out.push('------ 疑似漏识别（含图案碎片）------');
for (const m of missed.slice(0, 200)) out.push('[行' + m.line + ' 列' + m.start + ' gap=' + m.gap + '] ' + JSON.stringify(m.text));
out.push('');
out.push('------ 疑似误圈 ------');
for (const m of overs.slice(0, 50)) out.push('[行' + m.line + '] ' + JSON.stringify(m.text));
fs.writeFileSync(path.join(__dirname, '..', 'test-output', 'aa-miss-check.txt'), out.join('\n'), 'utf8');
console.log(out.slice(0, 3).join('\n'));
