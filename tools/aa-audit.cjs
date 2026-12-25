// 全量审阅：列出页面上每一行的识别结果，供人工核对（不依赖识别规则做判断）
// 用法: node tools/aa-audit.cjs <html> [only-missed]
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const req = createRequire(path.join(__dirname, 'testenv', 'package.json'));
const { parseHTML } = req('linkedom');
const enc = require('../renderer/encoding.js');
const core = require('../renderer/aa-core.js');

const file = process.argv[2];
if (!file) { console.error('用法: node tools/aa-audit.cjs <html>'); process.exit(1); }
const html = enc.decodeBuffer(fs.readFileSync(file)).text;
const { document } = parseHTML(html);

// 与 app.js 一致：所有含 >=2 br 的“最深层”块，排除导航/链接块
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
  const strong = ((el.textContent || '').match(/[／＼｜|＿￣｀´]/g) || []).length;
  if (strong < 5) continue; // 只看真正的字符画块
  list.push(raw);
}

// 判定某行“看起来像人话（可能是对话）”，用于人工复查清单
// 只看“像文字”的行：有假名/汉字、符号占比低
function interesting(line) {
  const s = String(line);
  const compact = s.replace(/[\s\u3000]/g, '');
  if (compact.length < 2) return false;
  const kana = (compact.match(/[\u3041-\u309f\u30a0-\u30ff]/g) || []).length;
  const kanji = (compact.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
  if (kana + kanji === 0) return false;
  if (/^[・>＞]/.test(compact)) return false;
  if (compact.indexOf('http') >= 0 || compact.indexOf('>>') >= 0) return false;
  if (/スレ目|プロローグ|第一部|本垢|複垢/.test(compact)) return false;
  const sym = (compact.match(core.AA_SYMBOLS) || []).length;
  if (sym > compact.length * 0.2) return false;
  return true;
}

const rows = [];
let bi = 0;
for (const raw of list) {
  bi++;
  const runs = core.findTextRun ? [] : [];
  const detected = core.detectRuns(raw);
  const detMap = new Map(detected.map((r) => [r.lineIndex, r]));
  for (let i = 0; i < raw.length; i++) {
    const line = raw[i];
    if (!interesting(line)) continue;
    const det = detMap.get(i);
    rows.push({
      where: 'b' + bi + ' L' + (i + 1),
      status: det ? 'R' : 'M',
      start: det ? det.start : '-',
      text: line
    });
  }
}

const out = [];
out.push('====== AA 全量审阅（仅列出"像人话"的行）======');
out.push('文件: ' + path.basename(file) + '  候选行: ' + rows.length + '  已识别: ' + rows.filter((r) => r.status === 'R').length + '  未识别: ' + rows.filter((r) => r.status === 'M').length);
out.push('');
out.push('------ 未识别行（人工判断是否是真句子）------');
for (const r of rows.filter((r) => r.status === 'M')) {
  out.push('[' + r.where + '] ' + JSON.stringify(r.text));
}
fs.mkdirSync(path.join(__dirname, '..', 'test-output'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'test-output', 'aa-audit.txt'), out.join('\n'), 'utf8');
console.log(out.slice(0, 2).join('\n'));
console.log('未识别候选行数: ' + rows.filter((r) => r.status === 'M').length);
