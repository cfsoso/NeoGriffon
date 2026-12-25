const zlib = require('zlib');
'use strict';

/**
 * NeoGriffon — 主进程
 * 用现代 Chromium（Electron）重写的所见即所得 HTML 编辑器外壳。
 */

const { app, BrowserWindow, ipcMain, dialog, Menu, net, session, shell, clipboard } = require('electron');
const fs = require('node:fs/promises');
const encoding = require('./renderer/encoding.js');
const nodeNet = require('node:net');
const fsSync = require('node:fs');
const path = require('node:path');

// 启动诊断：任何启动期异常都写入 exe 同目录 startup.log，便于定位“双击没反应”
function writeStartupLog(msg) {
  try {
    const f = path.join(path.dirname(process.execPath), 'startup.log');
    fsSync.appendFileSync(f, '[' + new Date().toISOString() + '] ' + msg + '\n', 'utf8');
  } catch (e) { /* ignore */ }
}
writeStartupLog('main.js loaded, execPath=' + process.execPath);
app.whenReady().then(() => writeStartupLog('app ready')).catch(() => {});
process.on('uncaughtException', (err) => { writeStartupLog('uncaughtException: ' + ((err && err.stack) || err)); });
process.on('unhandledRejection', (err) => { writeStartupLog('unhandledRejection: ' + ((err && (err.stack || err.message)) || err)); });

// 把 Electron 的用户数据目录固定在工程内，避免写系统 AppData（也方便整包搬迁）
app.setPath('userData', path.join(__dirname, '.userdata'));
// 兼容性：本机（Windows 10 + Electron 45）Chromium 沙箱初始化被系统拒绝，
// 不加这个开关进程会在创建窗口时直接崩（退出码 -2147483645）。
// 对本地编辑器来说可接受；换到沙箱正常的机器上也无副作用。
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

const APP_NAME = 'NeoGriffon';
const isSelftest = process.argv.includes('--selftest');

// 从命令行/文件关联参数中取要打开的文件
function fileFromArgv(argv, cwd) {
  if (!Array.isArray(argv)) return null;
  const baseDir = cwd || process.cwd();
  for (let i = 1; i < argv.length; i++) {
    const raw = String(argv[i] || '');
    if (!raw || raw.startsWith('-')) continue;
    let p = raw;
    try { if (!path.isAbsolute(p)) p = path.resolve(baseDir, p); } catch (e) { continue; }
    try {
      const st = fsSync.statSync(p);
      if (!st.isFile()) continue;
      if (path.resolve(p) === path.resolve(__dirname)) continue;
      return p;
    } catch (e) { /* 不是已存在的文件 */ }
  }
  return null;
}
let pendingOpenFile = isSelftest ? null : fileFromArgv(process.argv);
if (!isSelftest) {
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
  } else {
    app.on('second-instance', (event, argv, workingDirectory) => {
      try {
        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      } catch (e) { /* ignore */ }
      const f = fileFromArgv(argv, workingDirectory);
      if (f) {
        if (mainWindow) { try { sendOpenPath(f); } catch (e2) { pendingOpenFile = f; } }
        else pendingOpenFile = f;
      }
    });
  }
}

// 出问题时的诊断日志（渲染进程的 console 也写进来）
const LOG_FILE = path.join(__dirname, 'test-output', 'neogriffon.log');
const recentConsole = [];
function logLine(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  try {
    fsSync.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
    fsSync.appendFileSync(LOG_FILE, line + '\n', 'utf8');
  } catch (_) { /* 忽略日志失败 */ }
}

process.on('uncaughtException', (err) => logLine('uncaughtException: ' + (err && err.stack || err)));
process.on('unhandledRejection', (err) => logLine('unhandledRejection: ' + (err && err.stack || err)));

let mainWindow = null;
let currentFilePath = null;
let currentFileCharset = 'utf-8';

// ---------------------------------------------------------------- 工具

function sendMenuCommand(cmd) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu:command', cmd);
  }
}

function setWindowTitle(title) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setTitle(title ? `${title} — ${APP_NAME}` : APP_NAME);
  }
}

async function readTextFile(p) {
  const buf = await fs.readFile(p);
  const decoded = encoding.decodeBuffer(buf);
  currentFileCharset = decoded.charset;
  return decoded.text;
}

function normalizeUrl(input) {
  let s = String(input == null ? '' : input).trim();
  if (!s) return null;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.href;
  } catch (_) {
    return null;
  }
}

function decodeHtmlBuffer(buf, contentType) {
  let charset = '';
  const m = /charset\s*=\s*["']?([\w-]+)/i.exec(contentType || '');
  if (m) charset = m[1].toLowerCase();
  if (!charset) {
    const head = buf.subarray(0, 4096).toString('latin1');
    const m2 = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head);
    if (m2) charset = m2[1].toLowerCase();
  }
  if (!charset || charset === 'utf-8' || charset === 'utf8') return buf.toString('utf8');
  try {
    return new TextDecoder(charset).decode(buf);
  } catch (_) {
    return buf.toString('utf8');
  }
}

function fileUrlOf(filePath) {
  let href = 'file:///' + path.dirname(filePath).replace(/\\/g, '/') + '/';
  try { href = encodeURI(href); } catch (_) { /* 保持原样 */ }
  return href;
}

// ---------------------------------------------------------------- 最近文件 / 未保存状态

const RECENT_FILE = path.join(__dirname, '.userdata', 'recent.json');
let recentFiles = [];
let isDirty = false;
let forceClose = false;

function loadRecent() {
  try {
    const arr = JSON.parse(fsSync.readFileSync(RECENT_FILE, 'utf8'));
    if (Array.isArray(arr)) recentFiles = arr.filter((x) => typeof x === 'string');
  } catch (_) {
    recentFiles = [];
  }
}

function saveRecent() {
  try {
    fsSync.mkdirSync(path.dirname(RECENT_FILE), { recursive: true });
    fsSync.writeFileSync(RECENT_FILE, JSON.stringify(recentFiles.slice(0, 10), null, 2), 'utf8');
  } catch (_) { /* ignore */ }
}

function addRecent(p) {
  if (!p) return;
  recentFiles = [p, ...recentFiles.filter((x) => x !== p)].slice(0, 10);
  saveRecent();
  buildApplicationMenu();
}

function sendOpenPath(p) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu:openPath', p);
  }
}

// ---------------------------------------------------------------- EPUB

function escapeXml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function buildEpubBuffer(title, xhtml) {
  const JSZip = require('jszip');
  const { randomUUID } = require('node:crypto');
  const bookTitle = title || '未命名文档';
  const bookId = 'urn:uuid:' + randomUUID();
  const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const zip = new JSZip();

  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  zip.file('META-INF/container.xml',
`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`);

  zip.file('OEBPS/content.opf',
`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">${bookId}</dc:identifier>
    <dc:title>${escapeXml(bookTitle)}</dc:title>
    <dc:language>zh-CN</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="content" href="content.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="content"/>
  </spine>
</package>
`);

  zip.file('OEBPS/nav.xhtml',
`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="zh-CN">
<head><meta charset="utf-8"/><title>${escapeXml(bookTitle)}</title></head>
<body>
  <nav epub:type="toc" id="toc"><h1>目录</h1><ol><li><a href="content.xhtml">${escapeXml(bookTitle)}</a></li></ol></nav>
</body>
</html>
`);

  zip.file('OEBPS/content.xhtml', xhtml);

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    mimeType: 'application/epub+zip'
  });
}


// ---------------------------------------------------------------- 菜单

function recentMenuItems() {
  if (!recentFiles.length) return [{ label: '（暂无）', enabled: false }];
  return recentFiles.map((p) => ({ label: p, click: () => sendOpenPath(p) }));
}

function buildApplicationMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '新建', accelerator: 'CmdOrCtrl+N', click: () => sendMenuCommand('file.new') },
        { label: '打开…', accelerator: 'CmdOrCtrl+O', click: () => sendMenuCommand('file.open') },
        { label: '打开网址…', accelerator: 'CmdOrCtrl+Shift+O', click: () => sendMenuCommand('file.openUrl') },
        { label: '最近打开', submenu: recentMenuItems() },
        { type: 'separator' },
        { label: '保存', accelerator: 'CmdOrCtrl+S', click: () => sendMenuCommand('file.save') },
        { label: '另存为…', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendMenuCommand('file.saveAs') },
        { label: '导出 EPUB…', click: () => sendMenuCommand('file.exportEpub') },
        { type: 'separator' },
        { label: '退出', accelerator: 'Alt+F4', role: 'quit' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', click: () => sendMenuCommand('edit.undo') },
        { label: '重做', accelerator: 'CmdOrCtrl+Y', click: () => sendMenuCommand('edit.redo') },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
        { label: '全选', accelerator: 'CmdOrCtrl+A', click: () => sendMenuCommand('edit.selectAll') },
        { type: 'separator' },
        { label: '查找 / 替换…', accelerator: 'CmdOrCtrl+F', click: () => sendMenuCommand('edit.find') }
      ]
    },
    {
      label: '格式',
      submenu: [
        { label: '加粗', accelerator: 'CmdOrCtrl+B', click: () => sendMenuCommand('format.bold') },
        { label: '斜体', accelerator: 'CmdOrCtrl+I', click: () => sendMenuCommand('format.italic') },
        { label: '下划线', accelerator: 'CmdOrCtrl+U', click: () => sendMenuCommand('format.underline') },
        { label: '删除线', click: () => sendMenuCommand('format.strike') },
        { type: 'separator' },
        { label: '正文', click: () => sendMenuCommand('format.p') },
        { label: '标题 1', click: () => sendMenuCommand('format.h1') },
        { label: '标题 2', click: () => sendMenuCommand('format.h2') },
        { label: '标题 3', click: () => sendMenuCommand('format.h3') },
        { type: 'separator' },
        { label: '插入链接…', accelerator: 'CmdOrCtrl+K', click: () => sendMenuCommand('insert.link') },
        { label: '插入图片…', click: () => sendMenuCommand('insert.image') },
        { label: '插入表格…', click: () => sendMenuCommand('insert.table') },
        { label: '插入水平线', click: () => sendMenuCommand('insert.hr') },
        { type: 'separator' },
        { label: '清除格式', click: () => sendMenuCommand('format.remove') }
      ]
    },
    {
      label: '视图',
      submenu: [
        { label: '所见即所得 / 源代码', accelerator: 'F4', click: () => sendMenuCommand('view.toggleSource') },
        { label: '样式面板', accelerator: 'CmdOrCtrl+Alt+S', click: () => sendMenuCommand('view.toggleStylePanel') },
        { label: 'AA 分割截图', click: () => sendMenuCommand('view.toggleShot') },
        { label: '强制日文字体（AA 标准）', click: () => sendMenuCommand('view.toggleAaFont') },
        { label: '行距设置（AA）…', click: () => sendMenuCommand('view.setAaLineHeight') },
        { label: '一键标准化（AA 字体 + 行距 18px）', click: () => sendMenuCommand('view.standardizeAA') },
        { type: 'separator' },
        { label: '重新载入内容', accelerator: 'CmdOrCtrl+R', click: () => sendMenuCommand('view.reload') },
        { label: '开发者工具', accelerator: 'F12', click: () => { if (mainWindow) mainWindow.webContents.toggleDevTools(); } }
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '关于 NeoGriffon', click: () => sendMenuCommand('help.about') }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ---------------------------------------------------------------- 窗口

function createWindow(options = {}) {
  const win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    show: options.show !== false,
    title: APP_NAME,
    backgroundColor: '#f4f4f2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      sandbox: false
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // 诊断日志
  win.webContents.on('console-message', (event, level, message, line, sourceId) => {
    const entry = `[console:${level}] ${message} (${sourceId}:${line})`;
    recentConsole.push(entry);
    if (recentConsole.length > 200) recentConsole.shift();
    logLine(entry);
  });
  win.webContents.on('render-process-gone', (event, details) => {
    logLine('render-process-gone: ' + JSON.stringify(details));
  });
  win.webContents.on('preload-error', (event, preloadPath, error) => {
    logLine('preload-error: ' + preloadPath + ' ' + (error && error.message));
  });
  win.webContents.on('did-fail-load', (event, code, desc, url) => {
    logLine('did-fail-load: ' + code + ' ' + desc + ' ' + url);
  });

  win.on('close', (event) => {
    if (!isDirty || forceClose || isSelftest) return;
    event.preventDefault();
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      title: APP_NAME,
      message: '文档有未保存的修改',
      detail: '要先保存再退出吗？',
      buttons: ['保存并退出', '不保存退出', '取消'],
      defaultId: 0,
      cancelId: 2,
      noLink: true
    });
    if (choice === 0) {
      win.webContents.send('app:saveAndQuit');
    } else if (choice === 1) {
      forceClose = true;
      win.close();
    }
  });

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  writeStartupLog('window created');
  try {
    win.webContents.once('did-finish-load', () => {
      writeStartupLog('renderer did-finish-load');
      if (pendingOpenFile) {
        const f = pendingOpenFile;
        pendingOpenFile = null;
        setTimeout(() => { try { win.webContents.send('menu:openPath', f); } catch (eSend) { /* ignore */ } }, 250);
      }
    });
  } catch (e) { /* ignore */ }
  return win;
}

// ---------------------------------------------------------------- 打开网址诊断日志

function urlLogPath() {
  return path.join(app.getPath('userData'), 'urlfetch.log');
}

function logUrl(message) {
  try {
    const p = urlLogPath();
    fsSync.mkdirSync(path.dirname(p), { recursive: true });
    fsSync.appendFileSync(p, '[' + new Date().toISOString() + '] ' + message + '\n', 'utf8');
  } catch (_) { /* ignore */ }
}

function probeTcp(server) {
  return new Promise((resolve) => {
    const parts = String(server || '').split(':');
    const host = parts[0] || '127.0.0.1';
    const port = parseInt(parts[1] || '0', 10);
    if (!port) return resolve('无效地址');
    const s = nodeNet.connect({ host: host, port: port });
    const t = setTimeout(() => { s.destroy(); resolve('超时'); }, 1500);
    s.on('connect', () => { clearTimeout(t); s.destroy(); resolve('可连接'); });
    s.on('error', (e) => { clearTimeout(t); resolve('失败:' + e.code); });
  });
}

// ---------------------------------------------------------------- 系统代理

// 读取注册表里的 Windows 代理设置（WinINET），转换成 Chromium proxyRules
function readWindowsProxySettings() {
  try {
    const { execFileSync } = require('node:child_process');
    const out = execFileSync('reg', [
      'query',
      'HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings'
    ], { encoding: 'utf8', windowsHide: true });
    const enabled = /ProxyEnable\s+REG_DWORD\s+0x1/i.test(out);
    const m = /ProxyServer\s+REG_SZ\s+(.+)/i.exec(out);
    const o = /ProxyOverride\s+REG_SZ\s+(.+)/i.exec(out);
    if (!enabled || !m) return { enabled: false };
    const server = m[1].trim();
    let rules;
    if (/=/.test(server)) {
      rules = server;
    } else if (/^socks/i.test(server)) {
      rules = server;
    } else {
      rules = 'http=' + server + ';https=' + server;
    }
    return { enabled: true, server: server, rules: rules, bypass: o ? o[1].trim() : '<local>' };
  } catch (e) {
    return { enabled: false, error: (e && e.message) || String(e) };
  }
}

function normalizeProxyRules(input) {
  let s = String(input == null ? '' : input).trim();
  if (!s) return '';
  if (/^[a-z][a-z0-9+.-]*=/i.test(s)) return s;
  if (/^socks/i.test(s)) return s;
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      return 'http=' + u.host + ';https=' + u.host;
    } catch (_) { /* fall through */ }
  }
  return 'http=' + s + ';https=' + s;
}

async function applyWindowsProxy(sess) {
  const info = readWindowsProxySettings();
  if (!info.enabled) return info;
  try {
    await sess.setProxy({ proxyRules: info.rules, proxyBypassRules: info.bypass || '<local>' });
  } catch (e) {
    info.error = (e && e.message) || String(e);
  }
  return info;
}
// ---------------------------------------------------------------- 网页抓取

async function fetchPageWithWindow(url, sess) {
  return new Promise((resolve) => {
    let win = null;
    let settled = false;
    let timer = null;
    const done = (result) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try { if (win && !win.isDestroyed()) win.destroy(); } catch (_) { /* ignore */ }
      resolve(result);
    };
    const capture = async (fallbackError) => {
      if (!win || win.isDestroyed()) return done({ error: fallbackError || '页面窗口已关闭' });
      try {
        const payload = await win.webContents.executeJavaScript(
          '(() => { const dt = document.doctype ? new XMLSerializer().serializeToString(document.doctype) : "<!DOCTYPE html>"; return { title: document.title, html: dt + "\\n" + document.documentElement.outerHTML }; })()',
          true
        );
        if (!payload || !payload.html) return done({ error: fallbackError || '页面内容为空' });
        const finalUrl = win.webContents.getURL() || url;
        done({ url: finalUrl, content: payload.html, title: payload.title, via: 'window' });
      } catch (e) {
        done({ error: fallbackError || ('读取页面内容失败：' + ((e && e.message) || e)) });
      }
    };
    try {
      win = new BrowserWindow({
        show: false,
        width: 1024,
        height: 768,
        webPreferences: Object.assign({ sandbox: false, contextIsolation: true, nodeIntegration: false, spellcheck: false }, sess ? { session: sess } : {})
      });
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      win.webContents.on('did-fail-load', (e, code, desc, failedUrl, isMainFrame) => {
        if (isMainFrame) done({ error: '加载失败（' + code + ' ' + desc + '）' });
      });
      win.webContents.once('did-finish-load', () => capture());
      timer = setTimeout(() => capture('隐藏窗口加载超时（45 秒）'), 45000);
      win.loadURL(url).catch((e) => done({ error: '加载失败：' + ((e && e.message) || e) }));
    } catch (e) {
      done({ error: '创建隐藏窗口失败：' + ((e && e.message) || e) });
    }
  });
}

async function fetchPageWithNet(url, sess) {
  try {
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'
      + process.versions.chrome + ' Safari/537.36';
    const opts = { headers: { 'User-Agent': ua }, redirect: 'follow' };
    if (sess) opts.session = sess;
    const res = await net.fetch(url, opts);
    if (!res.ok) return { error: 'HTTP ' + res.status + ' ' + res.statusText };
    const ab = await res.arrayBuffer();
    if (ab.byteLength > 20 * 1024 * 1024) return { error: '页面过大（超过 20MB）' };
    const contentType = res.headers.get('content-type') || '';
    return { url: res.url || url, content: decodeHtmlBuffer(Buffer.from(ab), contentType), contentType, via: 'net' };
  } catch (e) {
    return { error: '网络抓取失败：' + ((e && e.message) || e) };
  }
}
// ---------------------------------------------------------------- IPC

function registerIpc() {
  ipcMain.handle('window:setTitle', (event, title) => {
    setWindowTitle(title);
    return true;
  });

  ipcMain.handle('window:setDirty', (event, dirty) => {
    isDirty = !!dirty;
    return true;
  });

  ipcMain.handle('app:quit', () => {
    forceClose = true;
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    else app.quit();
    return true;
  });

  ipcMain.handle('url:fetch', async (event, rawUrl, proxyArg) => {
    const url = normalizeUrl(rawUrl);
    if (!url) return { error: '无效的网址（只支持 http / https）' };

    // 主动应用 Windows 系统代理（不依赖 Chromium 自动识别）
    let sysProxyInfo = { enabled: false };
    try { sysProxyInfo = await applyWindowsProxy(session.defaultSession); } catch (_) { /* ignore */ }

    // 用户指定的代理会话（优先于系统代理）
    let userProxySession = null;
    const proxy = normalizeProxyRules(typeof proxyArg === 'string' ? proxyArg : '');
    if (proxy) {
      try {
        userProxySession = session.fromPartition('neogriffon-userproxy');
        await userProxySession.setProxy({ proxyRules: proxy, proxyBypassRules: '<local>' });
      } catch (_) {
        userProxySession = null;
      }
    }

    // 直连专用会话（绕开可能失效的系统代理）
    let directSession = null;
    try {
      directSession = session.fromPartition('neogriffon-direct');
      await directSession.setProxy({ mode: 'direct' });
    } catch (_) {
      directSession = null;
    }

    logUrl('=== 打开网址: ' + url + ' | 指定代理: ' + (proxy || '(无)'));
    logUrl('系统代理: ' + JSON.stringify(sysProxyInfo));
    let resolvedProxy = '';
    try { resolvedProxy = await session.defaultSession.resolveProxy(url); } catch (_) { /* ignore */ }
    logUrl('Chromium resolveProxy: ' + resolvedProxy);
    if (sysProxyInfo.enabled && sysProxyInfo.server) {
      logUrl('代理连通性: ' + (await probeTcp(sysProxyInfo.server)));
    }

    const errors = [];
    const tryOne = async (label, fn) => {
      const r = await fn();
      if (r && !r.error) { logUrl('成功[' + label + '] via=' + (r.via || '?') + ' 最终URL=' + (r.url || '')); return r; }
      const msg = (r && r.error) || '未知错误';
      logUrl('失败[' + label + '] ' + msg);
      errors.push(label + '：' + msg);
      return null;
    };

    let r = null;
    if (userProxySession) {
      r = await tryOne('隐藏窗口+指定代理', () => fetchPageWithWindow(url, userProxySession));
      if (r) return r;
    }
    r = await tryOne('隐藏窗口+系统代理', () => fetchPageWithWindow(url, null));
    if (r) return r;
    if (directSession) {
      r = await tryOne('隐藏窗口+直连', () => fetchPageWithWindow(url, directSession));
      if (r) return r;
    }
    if (userProxySession) {
      r = await tryOne('网络栈+指定代理', () => fetchPageWithNet(url, userProxySession));
      if (r) return r;
    }
    r = await tryOne('网络栈+系统代理', () => fetchPageWithNet(url, null));
    if (r) return r;
    if (directSession) {
      r = await tryOne('网络栈+直连', () => fetchPageWithNet(url, directSession));
      if (r) return r;
    }

    let proxyInfo = '';
    try { proxyInfo = await session.defaultSession.resolveProxy(url); } catch (_) { /* ignore */ }
    const sysText = sysProxyInfo.enabled
      ? ('注册表系统代理：' + sysProxyInfo.server + '（已主动应用）')
      : ('注册表系统代理：未开启' + (sysProxyInfo.error ? '（' + sysProxyInfo.error + '）' : ''));
    return {
      error: '加载失败：\n' + errors.join('\n') + (proxyInfo ? '\nChromium 代理判定：' + proxyInfo : '') + '\n' + sysText
        + '\n提示：如果这个网址在浏览器里能打开，请确认代理软件（如 v2rayN）正在运行；否则检查网络。'
    };
  });
  ipcMain.handle('file:read', async (event, filePath) => {
    const content = await readTextFile(filePath);
    currentFilePath = filePath;
    addRecent(filePath);
    return { filePath, content, baseHref: fileUrlOf(filePath) };
  });

  ipcMain.handle('export:epub', async (event, payload) => {
    const { title, xhtml } = payload || {};
    const base = currentFilePath
      ? currentFilePath.replace(/\.html?$/i, '')
      : path.join(app.getPath('documents'), '未命名');
    const res = await dialog.showSaveDialog(mainWindow, {
      title: '导出 EPUB',
      defaultPath: base + '.epub',
      filters: [{ name: 'EPUB 电子书', extensions: ['epub'] }]
    });
    if (res.canceled || !res.filePath) return null;
    const buf = await buildEpubBuffer(title, xhtml);
    await fs.writeFile(res.filePath, buf);
    return { filePath: res.filePath, size: buf.length };
  });

  ipcMain.handle('test:exportEpub', async (event, payload) => {
    const { title, xhtml } = payload || {};
    const outDir = path.join(__dirname, 'test-output');
    fsSync.mkdirSync(outDir, { recursive: true });
    const filePath = path.join(outDir, 'test-book.epub');
    const buf = await buildEpubBuffer(title, xhtml);
    await fs.writeFile(filePath, buf);
    const JSZip = require('jszip');
    const zip = await JSZip.loadAsync(buf);
    return { filePath, size: buf.length, files: Object.keys(zip.files) };
  });

  let lastOpenDir = null;
  ipcMain.handle('dialog:open', async () => {
    let defaultDir = lastOpenDir;
    if (currentFilePath) defaultDir = path.dirname(currentFilePath);
    if (!defaultDir) defaultDir = app.getPath('documents');
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '打开 HTML 文件',
      defaultPath: defaultDir,
      properties: ['openFile'],
      filters: [
        { name: 'HTML 文档', extensions: ['html', 'htm', 'xhtml', 'xht'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const filePath = res.filePaths[0];
    lastOpenDir = path.dirname(filePath);
    try { await fs.appendFile(path.join(app.getPath('userData'), 'aa-debug.log'), '[file] open ' + filePath + '\n'); } catch (e) { /* ignore */ }
    const content = await readTextFile(filePath);
    currentFilePath = filePath;
    addRecent(filePath);
    return { filePath, content, baseHref: fileUrlOf(filePath) };
  });

  ipcMain.handle('dialog:save', async (event, { content, saveAs }) => {
    let target = currentFilePath;
    if (!target || saveAs) {
      const res = await dialog.showSaveDialog(mainWindow, {
        title: saveAs ? '另存为' : '保存 HTML 文件',
        defaultPath: currentFilePath || path.join(app.getPath('documents'), '未命名.html'),
        filters: [{ name: 'HTML 文档', extensions: ['html'] }, { name: '所有文件', extensions: ['*'] }]
      });
      if (res.canceled || !res.filePath) return null;
      target = res.filePath;
    }
    let out = content;
    if (currentFileCharset && currentFileCharset !== 'utf-8') {
      out = encoding.ensureUtf8Meta(content);
    }
    await fs.writeFile(target, out, 'utf8');
    currentFilePath = target;
    currentFileCharset = 'utf-8';
    addRecent(target);
    return { filePath: target };
  });

  ipcMain.handle('dialog:pickImage', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '插入图片',
      properties: ['openFile'],
      filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'] }]
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const p = res.filePaths[0];
    const ext = path.extname(p).toLowerCase().replace('.', '');
    const mime = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', gif: 'gif', webp: 'webp', svg: 'svg+xml', bmp: 'bmp' }[ext] || 'png';
    const buf = await fs.readFile(p);
    return 'data:image/' + mime + ';base64,' + buf.toString('base64');
  });

  ipcMain.handle('dialog:saveHtmlExport', async (event, content) => {
    const res = await dialog.showSaveDialog(mainWindow, {
      title: '导出为纯 HTML',
      defaultPath: path.join(app.getPath('documents'), '导出.html'),
      filters: [{ name: 'HTML 文档', extensions: ['html'] }]
    });
    if (res.canceled || !res.filePath) return null;
    await fs.writeFile(res.filePath, encoding.ensureUtf8Meta(content), 'utf8');
    return { filePath: res.filePath };
  });

  // ---------------------------------------------------------- AA 库下载（用隐藏 Chromium 抓取 aahub 渲染后的 DOM）
  function aahubDelay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

  async function fetchAaHubJson(url) {
    const res = await net.fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
    return res.json();
  }

  async function listAaHubGroups() {
    const groups = [];
    const seen = new Set();
    for (let page = 1; page <= 500; page++) {
      let arr = null;
      try {
        arr = await fetchAaHubJson('https://aahub.org/api/mlt/view-counts?page=' + page + '&r18=false');
      } catch (e) { break; }
      if (!Array.isArray(arr) || !arr.length) break;
      for (const g of arr) {
        if (!g || !g.uniqueKey || seen.has(g.uniqueKey)) continue;
        seen.add(g.uniqueKey);
        groups.push(g);
      }
    }
    return groups;
  }

  function aahubExtractor() {
    const out = [];
    const seen = new Set();
    const push = (t, label) => {
      let s = String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '');
      if (!s.trim()) return;
      const key = s.replace(/\s+/g, ' ');
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ label: label || '', text: s });
    };
    const pres = Array.from(document.querySelectorAll('pre'));
    if (pres.length) { pres.forEach((p, i) => push(p.innerText, 'pre#' + i)); return { mode: 'pre', items: out }; }
    const els = Array.from(document.querySelectorAll('div,span,td,p,section,article,li,code,textarea'));
    const cands = [];
    for (const el of els) {
      if (!el.innerText) continue;
      const txt = el.innerText.trim();
      if (txt.length < 12) continue;
      if (txt.split('\n').length < 3) continue;
      const art = (txt.match(/[／＼｜＿￣｀´\\/<>=＋゛]/g) || []).length;
      if (art / txt.length < 0.12) continue;
      cands.push({ txt: txt, len: txt.length });
    }
    cands.sort((a, b) => b.len - a.len);
    const chosen = [];
    for (const c of cands) {
      let owner = null;
      for (const x of chosen) { if (x.indexOf(c.txt) >= 0 || c.txt.indexOf(x) >= 0) { owner = x; break; } }
      if (!owner) chosen.push(c.txt);
    }
    chosen.forEach((t, i) => push(t, 'el#' + i));
    return { mode: 'generic', items: out, candidates: cands.length };
  }

  const AAHUB_EXTRACT_JS = '(' + aahubExtractor.toString() + ')()';

  async function crawlAaHub(opts, onProgress) {
    const groups = await listAaHubGroups();
    onProgress({ phase: 'list', done: 0, total: groups.length });
    if (!groups.length) throw new Error('无法获取 aahub 分组列表（网络或站点限制）');
    const start = Math.max(0, parseInt(opts && opts.start, 10) || 0);
    const end = Math.min(groups.length, parseInt(opts && opts.end, 10) || groups.length);
    const dir = path.join(app.getPath('userData'), 'aa-lib');
    await fs.mkdir(dir, { recursive: true });
    const samplePath = path.join(app.getPath('userData'), 'aa-crawl-sample.html');
    let sampleSaved = false;
    const out = { source: 'aahub.org', crawledAt: new Date().toISOString(), groups: [] };
    const win = new BrowserWindow({
      show: false,
      width: 1280,
      height: 900,
      webPreferences: { sandbox: false, contextIsolation: true, nodeIntegration: false, partition: 'persist:aahub' }
    });
    try { win.webContents.setAudioMuted(true); } catch (e) { /* ignore */ }
    const total = end - start;
    for (let i = start; i < end; i++) {
      const g = groups[i];
      let items = [];
      try {
        await win.loadURL('https://aahub.org/mlt/' + g.uniqueKey);
        await aahubDelay(1200);
        for (let t = 0; t < 20; t++) {
          let res = null;
          try { res = await win.webContents.executeJavaScript(AAHUB_EXTRACT_JS, true); } catch (e) { res = null; }
          if (res && res.items && res.items.length) { items = res.items.map((x) => x.text); break; }
          await aahubDelay(800);
        }
        if (!sampleSaved) {
          sampleSaved = true;
          try {
            const html = await win.webContents.executeJavaScript('document.body ? document.body.outerHTML : ""', true);
            await fs.writeFile(samplePath, String(html || '').slice(0, 3000000), 'utf8');
          } catch (e) { /* ignore */ }
        }
      } catch (e) {
        onProgress({ phase: 'crawl', done: i - start + 1, total: total, name: g.name || '', error: String((e && e.message) || e) });
        continue;
      }
      out.groups.push({ key: g.uniqueKey, name: g.name || '', path: g.path || '', aas: items });
      onProgress({ phase: 'crawl', done: i - start + 1, total: total, name: g.name || '', found: items.length });
      if ((i - start) % 50 === 49) {
        try { await fs.writeFile(path.join(dir, 'aa-lib.partial.json'), JSON.stringify(out), 'utf8'); } catch (e) { /* ignore */ }
      }
    }
    try { win.destroy(); } catch (e) { /* ignore */ }
    const outPath = path.join(dir, 'aa-lib.json');
    await fs.writeFile(outPath, JSON.stringify(out), 'utf8');
    const aas = out.groups.reduce((a, g) => a + g.aas.length, 0);
    return { path: outPath, groups: out.groups.length, aas: aas, samplePath: samplePath };
  }

  // ---------------------------------------------------------- AA 库（本地数据）
  function aaLibCandidates() {
    const exeDir = path.dirname(process.execPath);
    const list = [
      path.join(exeDir, 'aa-lib'),
      path.join(exeDir, 'aa-lib-full'),
      path.join(exeDir, 'AA库', 'aa-lib'),
      path.join(exeDir, '..', 'aa-lib'),
      path.join(exeDir, '..', '..', 'aa-lib'),
      path.join(app.getPath('userData'), 'aa-lib'),
      path.join(__dirname, 'aa-lib')
    ];
    // 用户手动选择的库目录
    try {
      const chosen = fsSync.readFileSync(path.join(app.getPath('userData'), 'aa-lib-dir.txt'), 'utf8').trim();
      if (chosen) list.unshift(chosen);
    } catch (e) { /* ignore */ }
    return list;
  }

  function aaLibDir() {
    for (const dir of aaLibCandidates()) {
      try { if (fsSync.existsSync(path.join(dir, 'index.json'))) return dir; } catch (e) { /* ignore */ }
    }
    return null;
  }

  function aaLibMetaFile() { return path.join(app.getPath('userData'), 'aa-lib-meta.json'); }
  function aaLibMetaRead() {
    try {
      const m = JSON.parse(fsSync.readFileSync(aaLibMetaFile(), 'utf8'));
      return m && typeof m === 'object' ? m : { groups: {}, pieces: {} };
    } catch (e) {
      return { groups: {}, pieces: {} };
    }
  }
  async function aaLibMetaWrite(meta) {
    try {
      await fs.writeFile(aaLibMetaFile(), JSON.stringify(meta, null, 1), 'utf8');
      return true;
    } catch (e) {
      return false;
    }
  }

  let aaLibIndexCache = null;
  let aaLibIndexDir = '';
  function aaLibIndexData() {
    const dir = aaLibDir();
    if (!dir) return null;
    if (aaLibIndexCache && aaLibIndexDir === dir) return aaLibIndexCache;
    try {
      aaLibIndexCache = JSON.parse(fsSync.readFileSync(path.join(dir, 'index.json'), 'utf8'));
      aaLibIndexDir = dir;
      return aaLibIndexCache;
    } catch (e) {
      return null;
    }
  }

  let aaLibSigCache = null;
  function aaLibSigData() {
    if (aaLibSigCache) return aaLibSigCache;
    const dir = aaLibDir();
    if (!dir) return null;
    try {
      const buf = fsSync.readFileSync(path.join(dir, 'art-sigs.bin'));
      aaLibSigCache = new Uint32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
      return aaLibSigCache;
    } catch (e) {
      return null;
    }
  }

  function aaLibCustomFile() { return path.join(app.getPath('userData'), 'aa-lib-custom.json'); }
  function aaLibCustomRead() {
    try {
      const m = JSON.parse(fsSync.readFileSync(aaLibCustomFile(), 'utf8'));
      if (m && Array.isArray(m.groups)) return m;
    } catch (e) { /* ignore */ }
    return { groups: [] };
  }
  async function aaLibCustomWrite(data) {
    try {
      await fs.writeFile(aaLibCustomFile(), JSON.stringify(data, null, 1), 'utf8');
      return true;
    } catch (e) { return false; }
  }

  ipcMain.handle('aalib:addGroup', async (event, opts) => {
    const data = aaLibCustomRead();
    const name = String((opts && opts.name) || '').trim() || '未命名分组';
    const id = 'usr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    data.groups.push({ id: id, name: name, category: '自建', pieces: [] });
    const ok = await aaLibCustomWrite(data);
    return { ok: ok, group: { id: id, name: name, category: '自建', count: 0 } };
  });

  ipcMain.handle('aalib:addPiece', async (event, opts) => {
    const data = aaLibCustomRead();
    const id = String((opts && opts.id) || '');
    const text = String((opts && opts.text) || '').replace(/\r\n?/g, '\n').replace(/[ \t\u3000]+$/gm, '').replace(/\n+$/, '');
    if (!id || !text.trim()) return { ok: false, error: '内容为空' };
    const g = data.groups.find((x) => x.id === id);
    if (!g) return { ok: false, error: '分组不存在（只能添加到自建分组）' };
    if (!Array.isArray(g.pieces)) g.pieces = [];
    g.pieces.push(text);
    const ok = await aaLibCustomWrite(data);
    return { ok: ok, count: g.pieces.length };
  });

  ipcMain.handle('aalib:chooseDir', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择 AA 库目录（包含 index.json）',
      properties: ['openDirectory']
    });
    if (res.canceled || !res.filePaths || !res.filePaths[0]) return { ok: false };
    const dir = res.filePaths[0];
    const check = path.join(dir, 'aa-lib');
    const finalDir = fsSync.existsSync(path.join(dir, 'index.json')) ? dir : (fsSync.existsSync(path.join(check, 'index.json')) ? check : dir);
    try { await fs.writeFile(path.join(app.getPath('userData'), 'aa-lib-dir.txt'), finalDir, 'utf8'); } catch (e) { /* ignore */ }
    aaLibIndexCache = null;
    aaLibSigCache = null;
    aaLibMatchMeta = null;
    aaLibMatchBin = null;
    aaLibMatchPackCache.clear();
    return { ok: true, dir: finalDir, hasIndex: fsSync.existsSync(path.join(finalDir, 'index.json')) };
  });

  // AA 识别/原文记录（与 HTML 同目录的 .aa-record.json）
  const recordPathOf = (filePath) => String(filePath).replace(/\.html?$/i, '') + '.aa-record.json';
  ipcMain.handle('record:read', async (event, filePath) => {
    try { return JSON.parse(fsSync.readFileSync(recordPathOf(filePath), 'utf8')); } catch (e) { return null; }
  });
  ipcMain.handle('record:write', async (event, filePath, data) => {
    try { await fs.writeFile(recordPathOf(filePath), JSON.stringify(data), 'utf8'); return true; } catch (e) { return false; }
  });

  // 术语库（每个库一个 JSON 文件，存放在 userData/term-libs）
  const termsDir = () => path.join(app.getPath('userData'), 'term-libs');
  const termsFile = (name) => path.join(termsDir(), String(name).replace(/[\\/:*?"<>|]/g, '_') + '.json');
  ipcMain.handle('terms:list', async () => {
    try {
      fsSync.mkdirSync(termsDir(), { recursive: true });
      return fsSync.readdirSync(termsDir()).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/i, ''));
    } catch (e) { return []; }
  });
  ipcMain.handle('terms:read', async (event, name) => {
    try { return JSON.parse(fsSync.readFileSync(termsFile(name), 'utf8')); } catch (e) { return null; }
  });
  ipcMain.handle('terms:write', async (event, name, data) => {
    try {
      fsSync.mkdirSync(termsDir(), { recursive: true });
      await fs.writeFile(termsFile(name), JSON.stringify(data || []), 'utf8');
      return true;
    } catch (e) { return false; }
  });
  ipcMain.handle('terms:delete', async (event, name) => {
    try { await fs.unlink(termsFile(name)); return true; } catch (e) { return false; }
  });

  // 自动保存 / 崩溃恢复
  const autosavePath = () => path.join(app.getPath('userData'), 'autosave.json');
  ipcMain.handle('autosave:write', async (event, data) => {
    try { await fs.writeFile(autosavePath(), JSON.stringify(data || {}), 'utf8'); return true; } catch (e) { return false; }
  });
  ipcMain.handle('autosave:read', async () => {
    try { return JSON.parse(fsSync.readFileSync(autosavePath(), 'utf8')); } catch (e) { return null; }
  });
  ipcMain.handle('autosave:clear', async () => {
    try { await fs.unlink(autosavePath()); } catch (e) { /* ignore */ }
    return true;
  });

  ipcMain.handle('aalib:info', async () => {
    const candidates = aaLibCandidates().map((d) => {
      let hasIndex = false;
      let readErr = '';
      let dirErr = '';
      let fileCount = -1;
      try { hasIndex = fsSync.existsSync(path.join(d, 'index.json')); } catch (e) { readErr = String((e && e.message) || e); }
      try { fileCount = fsSync.readdirSync(d).length; } catch (e2) { dirErr = String((e2 && e2.message) || e2); }
      return { path: d, index: hasIndex, dirFiles: fileCount, readErr: readErr, dirErr: dirErr };
    });
    try {
      const info = {
        execPath: process.execPath,
        cwd: process.cwd(),
        dirname: __dirname,
        userData: app.getPath('userData'),
        candidates: candidates
      };
      await fs.appendFile(path.join(app.getPath('userData'), 'aa-debug.log'), '[aalib] ' + JSON.stringify(info) + '\n');
    } catch (e) { /* ignore */ }
    const idx = aaLibIndexData();
    const dir = aaLibDir();
    const custom = aaLibCustomRead();
    const customGroups = custom.groups || [];
    const customPieces = customGroups.reduce((n, g) => n + ((g.pieces && g.pieces.length) || 0), 0);
    let stats = {};
    if (idx && dir) {
      try { stats = JSON.parse(fsSync.readFileSync(path.join(dir, 'stats.json'), 'utf8')); } catch (e) { /* ignore */ }
    }
    return {
      available: !!(idx || customGroups.length),
      candidates: candidates,
      dir: dir || '',
      builtinGroups: idx ? (idx.groups || []).length : 0,
      customGroups: customGroups.length,
      groups: (idx ? (idx.groups || []).length : 0) + customGroups.length,
      pieces: (stats.pieces || 0) + customPieces,
      sigs: stats.sigs || 0
    };
  });

  ipcMain.handle('aalib:cats', async () => {
    const idx = aaLibIndexData();
    const data = aaLibCustomRead();
    const counts = {};
    if ((data.groups || []).length) counts['自建'] = data.groups.length;
    for (const g of (idx && idx.groups) || []) {
      const top = String(g.category || '').split('/')[0] || '(未分类)';
      counts[top] = (counts[top] || 0) + 1;
    }
    return Object.keys(counts).map((k) => ({ name: k, count: counts[k] })).sort((a, b) => b.count - a.count);
  });

  ipcMain.handle('aalib:list', async (event, opts) => {
    const idx = aaLibIndexData();
    const q = String((opts && opts.q) || '').trim().toLowerCase();
    const offset = Math.max(0, parseInt(opts && opts.offset, 10) || 0);
    const limit = Math.min(500, Math.max(1, parseInt(opts && opts.limit, 10) || 100));
    const meta = aaLibMetaRead();
    const customData = aaLibCustomRead();
    const customList = (customData.groups || []).map((g) => {
      const customName = meta.groups && meta.groups[g.id] ? meta.groups[g.id].name : '';
      const full = '自建/' + (g.name || '未命名分组');
      return { id: g.id, name: customName || full, baseName: full, category: '自建', top: '自建', count: (g.pieces || []).length, renamed: !!customName };
    });
    let list = customList.concat((idx && idx.groups ? idx.groups : []).map((g) => {
      const customName = meta.groups && meta.groups[g.id] ? meta.groups[g.id].name : '';
      const full = (g.category ? g.category + '/' : '') + (g.name || '');
      return { id: g.id, name: customName || full, baseName: full, category: g.category, top: (String(g.category || '').split('/')[0] || '(未分类)'), count: g.count, renamed: !!customName };
    }));
    if (q) list = list.filter((g) => String(g.name || '').toLowerCase().includes(q) || String(g.category || '').toLowerCase().includes(q));
    const cat = String((opts && opts.cat) || '');
    if (cat) list = list.filter((g) => g.top === cat);
    try { await fs.appendFile(path.join(app.getPath('userData'), 'aa-debug.log'), '[aalib] list q=' + JSON.stringify(q) + ' total=' + list.length + ' offset=' + offset + ' limit=' + limit + '\n'); } catch (e) { /* ignore */ }
    return {
      total: list.length,
      items: list.slice(offset, offset + limit)
    };
  });

  const aaLibPackCache = new Map();

  ipcMain.handle('aalib:pieces', async (event, opts) => {
    const dir = aaLibDir();
    const idx = aaLibIndexData();
    const id = String((opts && opts.id) || '');
    const limit = Math.min(3000, Math.max(1, parseInt(opts && opts.limit, 10) || 300));
    // 自建分组
    if (id.indexOf('usr-') === 0) {
      const data = aaLibCustomRead();
      const g = (data.groups || []).find((x) => x.id === id);
      if (!g) return { items: [] };
      const meta = aaLibMetaRead();
      const nameMap = (meta.pieces && meta.pieces[id]) || {};
      const items = (g.pieces || []).slice(0, limit).map((text, i) => ({ text: text, index: i, name: nameMap[i] || '' }));
      return { items: items, total: (g.pieces || []).length };
    }
    if (!dir || !idx) return { items: [] };
    const group = (idx.groups || []).find((g) => g.id === id);
    if (!group) return { items: [] };
    try {
      // 新格式：多个组打包在一个 gz 里
      if (group.pack) {
        let obj = aaLibPackCache.get(group.pack);
        if (!obj) {
          const buf = await fs.readFile(path.join(dir, 'packs', group.pack));
          const raw = group.pack.endsWith('.br') ? zlib.brotliDecompressSync(buf) : zlib.gunzipSync(buf);
          obj = JSON.parse(raw.toString('utf8'));
          if (aaLibPackCache.size > 6) aaLibPackCache.clear();
          aaLibPackCache.set(group.pack, obj);
        }
        const rawItems = obj[id] || [];
        const meta = aaLibMetaRead();
        const nameMap = (meta.pieces && meta.pieces[id]) || {};
        const items = rawItems.slice(0, limit).map((text, i) => ({ text: text, index: i, name: nameMap[i] || '' }));
        try { await fs.appendFile(path.join(app.getPath('userData'), 'aa-debug.log'), '[aalib] pieces id=' + id + ' pack=' + group.pack + ' items=' + rawItems.length + '\n'); } catch (e) { /* ignore */ }
        return { items: items, total: rawItems.length, pack: group.pack };
      }
      // 旧格式：一组一个文件
      if (group.file) {
        const buf = await fs.readFile(path.join(dir, 'pieces', group.file));
        const items = JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
        return { items: items.slice(0, limit), total: items.length };
      }
      return { items: [] };
    } catch (e) {
      try { await fs.appendFile(path.join(app.getPath('userData'), 'aa-debug.log'), '[aalib] pieces error id=' + id + ' ' + String((e && e.message) || e) + '\n'); } catch (e2) { /* ignore */ }
      return { items: [], error: String((e && e.message) || e) };
    }
  });

  ipcMain.handle('aalib:renameGroup', async (event, opts) => {
    const meta = aaLibMetaRead();
    const id = String((opts && opts.id) || '');
    const name = String((opts && opts.name) || '').trim();
    if (!id) return { ok: false };
    if (!meta.groups) meta.groups = {};
    if (name) meta.groups[id] = { name: name };
    else delete meta.groups[id];
    return { ok: await aaLibMetaWrite(meta) };
  });

  ipcMain.handle('aalib:renamePiece', async (event, opts) => {
    const meta = aaLibMetaRead();
    const id = String((opts && opts.id) || '');
    const index = parseInt(opts && opts.index, 10);
    const name = String((opts && opts.name) || '').trim();
    if (!id || isNaN(index) || index < 0) return { ok: false };
    if (!meta.pieces) meta.pieces = {};
    if (!meta.pieces[id]) meta.pieces[id] = {};
    if (name) meta.pieces[id][index] = name;
    else delete meta.pieces[id][index];
    return { ok: await aaLibMetaWrite(meta) };
  });

  let aaLibMatchMeta = null;
  let aaLibMatchBin = null;
  const aaLibMatchPackCache = new Map();

  function aaLibMatchLoad() {
    if (aaLibMatchMeta && aaLibMatchBin) return aaLibMatchMeta;
    const dir = aaLibDir();
    if (!dir) return null;
    try {
      const meta = JSON.parse(fsSync.readFileSync(path.join(dir, 'match-index.json'), 'utf8'));
      const bin = fsSync.readFileSync(path.join(dir, 'match-index.bin'));
      aaLibMatchMeta = meta;
      aaLibMatchBin = bin;
      return meta;
    } catch (e) { return null; }
  }

  ipcMain.handle('aalib:matchInfo', async () => {
    const meta = aaLibMatchLoad();
    return meta ? { available: true, count: meta.count } : { available: false };
  });

  ipcMain.handle('aalib:matchCandidates', async (event, opts) => {
    const meta = aaLibMatchLoad();
    if (!meta || !aaLibMatchBin) return [];
    const h1 = ((opts && opts.h1) || 0) >>> 0;
    const h2 = ((opts && opts.h2) || 0) >>> 0;
    const h3 = ((opts && opts.h3) || 0) >>> 0;
    const limit = Math.min(4, Math.max(1, parseInt(opts && opts.limit, 10) || 2));
    const buf = aaLibMatchBin;
    const n = meta.count;
    const rs = meta.recordSize || 26;
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (buf.readUInt32LE(mid * rs) < h1) lo = mid + 1; else hi = mid;
    }
    const out = [];
    for (let i = lo; i < n && out.length < limit; i++) {
      const off = i * rs;
      if (buf.readUInt32LE(off) !== h1) break;
      if (buf.readUInt32LE(off + 4) !== h2) continue;
      if (h3 && buf.readUInt32LE(off + 8) !== h3) continue;
      out.push({
        lineCount: buf.readUInt16LE(off + 12),
        pack: meta.packs[buf.readUInt16LE(off + 14)],
        groupOrd: buf.readUInt32LE(off + 16),
        pieceOrd: buf.readUInt16LE(off + 20)
      });
    }
    return out;
  });

  ipcMain.handle('aalib:matchPiece', async (event, opts) => {
    const dir = aaLibDir();
    if (!dir) return null;
    const pack = String((opts && opts.pack) || '');
    const groupOrd = parseInt(opts && opts.groupOrd, 10);
    const pieceOrd = parseInt(opts && opts.pieceOrd, 10);
    if (!pack || !Number.isFinite(groupOrd) || !Number.isFinite(pieceOrd)) return null;
    try {
      let obj = aaLibMatchPackCache.get(pack);
      if (!obj) {
        const buf = await fs.readFile(path.join(dir, 'packs', pack));
        const raw = pack.endsWith('.br') ? zlib.brotliDecompressSync(buf) : zlib.gunzipSync(buf);
        obj = JSON.parse(raw.toString('utf8'));
        if (aaLibMatchPackCache.size > 6) aaLibMatchPackCache.clear();
        aaLibMatchPackCache.set(pack, obj);
      }
      const gids = Object.keys(obj);
      const gid = gids[groupOrd];
      const texts = obj[gid] || [];
      const text = texts[pieceOrd];
      if (!text) return null;
      return { lines: String(text).split('\n') };
    } catch (e) { return null; }
  });

  ipcMain.handle('aalib:sigs', async () => {
    const sigs = aaLibSigData();
    if (!sigs) return null;
    return Buffer.from(sigs.buffer, sigs.byteOffset, sigs.byteLength);
  });

  ipcMain.handle('aahub:download', async (event, opts) => {
    try {
      return await crawlAaHub(opts || {}, (p) => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('aahub:progress', p);
      });
    } catch (e) {
      return { error: String((e && e.message) || e) };
    }
  });

  ipcMain.handle('aahub:samplePath', async () => path.join(app.getPath('userData'), 'aa-crawl-sample.html'));

  ipcMain.handle('clipboard:readImage', async () => {
    try {
      const items = await clipboard.read();
      for (const item of items || []) {
        const types = (item && item.types) || [];
        const t = types.find((x) => x.indexOf('image/') === 0);
        if (!t) continue;
        const blob = await item.getType(t);
        if (!blob) continue;
        const buf = Buffer.from(await blob.arrayBuffer());
        return 'data:' + t + ';base64,' + buf.toString('base64');
      }
    } catch (e) { /* ignore */ }
    return null;
  });

  ipcMain.handle('clipboard:read', async () => {
    const out = { text: '', html: '' };
    // Electron 45 起剪贴板是异步 W3C 风格：readText() 返回 Promise，readHTML 已移除
    try { out.text = (await clipboard.readText()) || ''; } catch (e) { /* ignore */ }
    try {
      const items = await clipboard.read();
      for (const item of items || []) {
        const types = (item && item.types) || [];
        if (types.indexOf('text/html') >= 0) {
          try {
            const blob = await item.getType('text/html');
            if (blob && typeof blob.text === 'function') out.html = await blob.text();
          } catch (e2) { /* ignore */ }
        }
        if (!out.text && types.indexOf('text/plain') >= 0) {
          try {
            const blob = await item.getType('text/plain');
            if (blob && typeof blob.text === 'function') out.text = await blob.text();
          } catch (e3) { /* ignore */ }
        }
      }
    } catch (e4) { /* ignore */ }
    return out;
  });

  ipcMain.handle('shot:openDir', async (event, dir) => {
    if (!dir) return false;
    try { await shell.openPath(String(dir)); return true; } catch (e) { return false; }
  });

  ipcMain.handle('debug:log', async (event, msg) => {
    try {
      const file = path.join(app.getPath('userData'), 'aa-debug.log');
      await fs.appendFile(file, String(msg) + '\n');
    } catch (e) { /* ignore */ }
    return true;
  });

  let lastShotDir = null;
  ipcMain.handle('shot:pickDir', async () => {
    // 默认文件夹：优先当前打开的本地文件所在目录；否则上次选的；再否则"图片"目录
    let defaultDir = lastShotDir;
    if (currentFilePath) defaultDir = path.dirname(currentFilePath);
    if (!defaultDir) defaultDir = app.getPath('pictures');
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择截图保存文件夹',
      defaultPath: defaultDir,
      properties: ['openDirectory', 'createDirectory']
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    lastShotDir = res.filePaths[0];
    return lastShotDir;
  });

  ipcMain.handle('shot:captureRect', async (event, rect) => {
    if (!mainWindow) return { error: '窗口不存在' };
    try {
      const img = await mainWindow.webContents.capturePage({
        x: Math.max(0, Math.round(rect.x)),
        y: Math.max(0, Math.round(rect.y)),
        width: Math.max(1, Math.round(rect.width)),
        height: Math.max(1, Math.round(rect.height))
      });
      const png = img.toPNG();
      if (!png || !png.length) return { error: '截图区域为空' };
      return { dataUrl: 'data:image/png;base64,' + png.toString('base64') };
    } catch (e) {
      return { error: String((e && e.message) || e) };
    }
  });

  ipcMain.handle('shot:savePng', async (event, payload) => {
    const dir = payload && payload.dir;
    const name = payload && payload.name;
    const dataUrl = payload && payload.dataUrl;
    if (!dir || !name || !dataUrl) return null;
    const base64 = String(dataUrl).replace(/^data:image\/png;base64,/, '');
    const buf = Buffer.from(base64, 'base64');
    const base = String(name).replace(/\.png$/i, '');
    const tryWrite = async (target) => {
      await fs.writeFile(target, buf);
      return target;
    };
    let out = path.join(dir, name);
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        return await tryWrite(out);
      } catch (e) {
        const code = e && e.code;
        if (code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') {
          out = path.join(dir, base + '_' + (attempt + 1) + '.png');
          continue;
        }
        throw e;
      }
    }
    // 目标目录确实写不进去：回退到程序数据目录下的 shots
    const fallbackDir = path.join(app.getPath('userData'), 'shots');
    await fs.mkdir(fallbackDir, { recursive: true });
    const fallback = path.join(fallbackDir, base + '_' + Date.now() + '.png');
    await fs.writeFile(fallback, buf);
    return fallback;
  });
  ipcMain.handle('app:info', () => ({
    name: APP_NAME,
    version: app.getVersion(),
    electron: process.versions.electron,
    chromium: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform
  }));
}

// ---------------------------------------------------------------- 启动

app.whenReady().then(async () => {
  loadRecent();
  registerIpc();
  buildApplicationMenu();
  try { await applyWindowsProxy(session.defaultSession); } catch (_) { /* ignore */ }

  if (isSelftest) {
    logLine('selftest: start');
    mainWindow = createWindow({ show: false });
    // 兜底：万一渲染进程起不来、did-finish-load 不触发，也别把控制台卡死
    const bail = setTimeout(() => {
      logLine('selftest: timeout');
      try {
        const outDir = path.join(__dirname, 'test-output');
        fsSync.mkdirSync(outDir, { recursive: true });
        fsSync.writeFileSync(path.join(outDir, 'selftest.json'),
          JSON.stringify({ time: new Date().toISOString(), ok: false, error: 'selftest timeout: renderer did not load', logFile: LOG_FILE }, null, 2), 'utf8');
      } catch (_) { /* ignore */ }
      app.exit(3);
    }, 45000);
    mainWindow.webContents.once('did-finish-load', async () => {
      logLine('selftest: did-finish-load');
      const { runSelftest } = require('./test/selftest.js');
      let code = 1;
      try {
        code = await runSelftest(mainWindow, app, { recentConsole: recentConsole, logFile: LOG_FILE });
      } catch (err) {
        logLine('selftest exception: ' + (err && err.stack || err));
        code = 2;
      }
      clearTimeout(bail);
      app.exit(code);
    });
    return;
  }

  mainWindow = createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
