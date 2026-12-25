// NeoGriffon 静态检查：不需要启动 Chromium，就能验证工程装配是否完整
// 用法: node tools/static-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const results = [];
const add = (name, ok, detail = '') => results.push({ name, ok, detail });

function exists(rel) {
  const p = path.join(root, rel);
  return fs.existsSync(p) ? p : null;
}

// 1. 必需文件
const required = [
  'package.json',
  'main.js',
  'preload.js',
  'renderer/index.html',
  'renderer/app.js',
  'renderer/styles.css',
  'test/selftest.js',
  'renderer/aa-core.js',
  'renderer/encoding.js',
  'node_modules/codemirror/lib/codemirror.js',
  'node_modules/codemirror/lib/codemirror.css',
  'node_modules/codemirror/mode/htmlmixed/htmlmixed.js',
  'node_modules/jszip/package.json',
  'node_modules/electron/dist/electron.exe',
  'node_modules/electron/path.txt'
];
const missing = required.filter((r) => !exists(r));
add('必需文件齐全', missing.length === 0, missing.join(', '));

// 2. package.json
let pkg = null;
try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch (e) { /* ignore */ }
add('package.json 可解析', !!pkg, pkg ? ('main=' + pkg.main) : 'parse error');
add('package.json main 指向存在的文件', !!pkg && !!exists(pkg.main));
add('electron 已固定版本', !!pkg && !!pkg.devDependencies && !!pkg.devDependencies.electron,
  pkg && pkg.devDependencies ? pkg.devDependencies.electron : '');
add('codemirror 已声明', !!pkg && !!pkg.dependencies && !!pkg.dependencies.codemirror,
  pkg && pkg.dependencies ? pkg.dependencies.codemirror : '');
add('jszip 已声明', !!pkg && !!pkg.dependencies && !!pkg.dependencies.jszip,
  pkg && pkg.dependencies ? pkg.dependencies.jszip : '');

// 3. index.html 引用的本地资源
const html = fs.readFileSync(path.join(root, 'renderer/index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])
  .filter((u) => !/^(https?:|data:|#)/.test(u));
const badRefs = refs.filter((u) => !fs.existsSync(path.join(root, 'renderer', u.replace(/\//g, path.sep))));
add('index.html 本地资源可解析', badRefs.length === 0, badRefs.join(', '));

// 3.5 关键界面元素
add('样式面板存在', html.indexOf('id="stylePanel"') >= 0);
add('样式表面板存在', html.indexOf('id="spCss"') >= 0);
add('右键菜单容器存在', html.indexOf('id="ngContextMenu"') >= 0);

// 4. 工具栏命令与 app.js 命令表一一对应
const appJs = fs.readFileSync(path.join(root, 'renderer/app.js'), 'utf8');
const toolbarCmds = [...html.matchAll(/data-cmd="([^"]+)"/g)].map((m) => m[1]);
const uniq = [...new Set(toolbarCmds)];
const missingCmds = uniq.filter((c) => !new RegExp("'" + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'\\s*:").test(appJs));
add('工具栏命令都有实现', missingCmds.length === 0, missingCmds.join(', '));

// 5. 关键功能实现
const mainJsPre = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
add('暴露 window.__ng 测试接口', /window\.__ng\s*=/.test(appJs));
add('序列化剔除注入节点', /querySelectorAll\('\[data-ng\]'\)/.test(appJs));
add('源代码视图使用 CodeMirror', /CodeMirror\.fromTextArea/.test(appJs));
add('表格右键操作已实现', /function tableInsertRow/.test(appJs));
add('按网址打开已实现', /function openUrl/.test(appJs));
add('样式表应用已实现', /function applyDocumentStyles/.test(appJs));
add('AA 编辑已实现', /function highlightAaSegment/.test(appJs));
add('AA 方向键辅助函数已定义', /function aaHitOf/.test(appJs));
add('AA 识别核心已抽成共享模块', /NGAaCore/.test(appJs) && fs.readFileSync(path.join(root, 'renderer/aa-core.js'), 'utf8').indexOf('findTextRun') >= 0);
add('aa-core.js 已加载', html.indexOf('aa-core.js') >= 0);
add('字符画黑名单不含常用汉字(乃/奈)', (() => {
  const coreJs = fs.readFileSync(path.join(root, 'renderer/aa-core.js'), 'utf8');
  const m = /const artish = \/(.*?)\//.exec(coreJs);
  if (!m) return false;
  return !/\\u5948|\\u4e43|\\u5948|奈|乃/.test(m[1]);
})());
add('AA 文字合并/回填已实现', fs.readFileSync(path.join(root, 'renderer/aa-core.js'), 'utf8').indexOf('function distributeMerged') >= 0);

// 4.2 app.js 里用到的 DOM id 都要在 index.html 中存在
const domIds = [...appJs.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1]);
const missingIds = [...new Set(domIds)].filter((id) => html.indexOf('id="' + id + '"') < 0);
add('app.js 引用的 DOM id 都存在', missingIds.length === 0, missingIds.join(', '));

// 4.3 菜单命令都要在渲染进程命令表里实现
const menuCmds = [...mainJsPre.matchAll(/sendMenuCommand\('([^']+)'\)/g)].map((m) => m[1]);
const missingMenuCmds = [...new Set(menuCmds)].filter((c2) => appJs.indexOf("'" + c2 + "':") < 0);
add('菜单命令都有实现', missingMenuCmds.length === 0, missingMenuCmds.join(', '));

// 5.5 主进程
const mainJs = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
add('EPUB 导出已实现', /function buildEpubBuffer/.test(mainJs));
add('网址抓取已实现', /url:fetch/.test(mainJs));
add('网址抓取用隐藏窗口加载', /function fetchPageWithWindow/.test(mainJs));
add('网址抓取已暴露给渲染进程', /fetchUrl/.test(fs.readFileSync(path.join(root, 'preload.js'), 'utf8')));
add('最近文件已实现', /function addRecent/.test(mainJs));
add('退出前保存确认已实现', /app:saveAndQuit/.test(mainJs));
add('主进程开启 contextIsolation', /contextIsolation:\s*true/.test(mainJs));
add('主进程关闭 nodeIntegration', /nodeIntegration:\s*false/.test(mainJs));
add('userData 固定在工程内', /setPath\('userData'/.test(mainJs));
add('本地文件编码识别已接入', /encoding\.decodeBuffer/.test(mainJs));

// 6. Electron 版本可读
let electronPathTxt = '';
try {
  electronPathTxt = fs.readFileSync(path.join(root, 'node_modules/electron/path.txt'), 'utf8').trim();
} catch (e) { /* ignore */ }
add('electron path.txt 指向 electron.exe', electronPathTxt === 'electron.exe', electronPathTxt);

// 输出
const passed = results.filter((r) => r.ok).length;
console.log('====== NeoGriffon 静态检查 ======');
for (const r of results) {
  console.log((r.ok ? '  [PASS] ' : '  [FAIL] ') + r.name + (r.detail ? '   ' + r.detail : ''));
}
console.log(`====== ${passed}/${results.length} 通过 ======`);

const outDir = path.join(root, 'test-output');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'static-check.json'),
  JSON.stringify({ time: new Date().toISOString(), passed, total: results.length, results }, null, 2), 'utf8');
process.exit(passed === results.length ? 0 : 1);
