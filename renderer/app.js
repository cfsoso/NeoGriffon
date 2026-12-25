'use strict';

/**
 * NeoGriffon — 渲染进程
 * 所见即所得编辑（contenteditable/designMode）+ 源代码视图（CodeMirror 5）
 */

(() => {
  const api = window.ngApi;

window.addEventListener('error', (ev) => {
  try { api.debugLog('[js-error] ' + (ev.message || '') + ' @ ' + (ev.filename || '') + ':' + (ev.lineno || 0)); } catch (e) { /* ignore */ }
});
window.addEventListener('unhandledrejection', (ev) => {
  try {
    const r = ev.reason;
    api.debugLog('[js-reject] ' + String((r && (r.stack || r.message)) || r));
  } catch (e) { /* ignore */ }
});
  const $ = (sel) => document.querySelector(sel);

  // AA 识别核心（与 Node 回归脚本共用同一份实现）
  const AA = window.NGAaCore;
  const findTextRun = AA.findTextRun;
  const findTextRuns = AA.findTextRuns;
  const extractBlockLines = AA.extractBlockLines;
  const detectRuns = AA.detectRuns;
  const isBlankLine = AA.isBlankLine;
  const segmentForLine = AA.segmentForLine;
  const distributeMerged = AA.distributeMerged;

  const els = {
    iframe: $('#editor'),
    pageArea: $('#pageArea'),
    sourceArea: $('#sourceArea'),
    source: $('#source'),
    toggleSource: $('#toggleSource'),
    statusMode: $('#statusMode'),
    statusWords: $('#statusWords'),
    statusFile: $('#statusFile'),
    blockFormat: $('#blockFormat'),
    foreColor: $('#foreColor'),
    hiliteColor: $('#hiliteColor'),
    findBar: $('#findBar'),
    findText: $('#findText'),
    replaceText: $('#replaceText'),
    findCase: $('#findCase'),
    findStatus: $('#findStatus'),
    findPrev: $('#findPrev'),
    findNext: $('#findNext'),
    findReplaceOne: $('#findReplaceOne'),
    findReplaceAll: $('#findReplaceAll'),
    aaReplaceBackdrop: $('#aaReplaceBackdrop'),
    aaReplaceFrom: $('#aaReplaceFrom'),
    aaReplaceTo: $('#aaReplaceTo'),
    aaReplacePickImg: $('#aaReplacePickImg'),
    aaReplacePasteImg: $('#aaReplacePasteImg'),
    aaReplaceClearImg: $('#aaReplaceClearImg'),
    aaReplaceImgInfo: $('#aaReplaceImgInfo'),
    aaReplacePreviewWrap: $('#aaReplacePreviewWrap'),
    aaReplacePreview: $('#aaReplacePreview'),
    aaReplaceFill: $('#aaReplaceFill'),
    aaReplacePrev: $('#aaReplacePrev'),
    aaReplaceNext: $('#aaReplaceNext'),
    aaReplaceNavInfo: $('#aaReplaceNavInfo'),
    aaReplaceTolerance: $('#aaReplaceTolerance'),
    aaReplaceStatus: $('#aaReplaceStatus'),
    aaReplaceCancel: $('#aaReplaceCancel'),
    aaReplaceOk: $('#aaReplaceOk'),
    aaLibBackdrop: $('#aaLibBackdrop'),
    aaLibSearch: $('#aaLibSearch'),
    aaLibSearchBtn: $('#aaLibSearchBtn'),
    aaLibMoreBtn: $('#aaLibMoreBtn'),
    aaLibList: $('#aaLibList'),
    aaLibPieces: $('#aaLibPieces'),
    aaLibPreview: $('#aaLibPreview'),
    aaLibCopyBtn: $('#aaLibCopyBtn'),
    aaLibInsertBtn: $('#aaLibInsertBtn'),
    aaLibProgress: $('#aaLibProgress'),
    aaLibCloseBtn: $('#aaLibCloseBtn'),
    transFloat: $('#transFloat'),
    transFloatClose: $('#transFloatClose'),
    transFloatHead: $('#transFloatHead'),
    transCompareRun: $('#transCompareRun'),
    transOnlyProblem: $('#transOnlyProblem'),
    transSelectAll: $('#transSelectAll'),
    transSelectClear: $('#transSelectClear'),
    transCopySel: $('#transCopySel'),
    transApplyTextStyle: $('#transApplyTextStyle'),
    transRecordRefresh: $('#transRecordRefresh'),
    transStatus: $('#transStatus'),
    transCompareList: $('#transCompareList'),
    transTermsText: $('#transTermsText'),
    transTermsList: $('#transTermsList'),
    transProofList: $('#transProofList'),
    transTermsSave: $('#transTermsSave'),
    transTermsCheck: $('#transTermsCheck'),
    transTermsApply: $('#transTermsApply'),
    transTermsHighlight: $('#transTermsHighlight'),
    transTermsRestoreOne: $('#transTermsRestoreOne'),
    transTermsRestoreAll: $('#transTermsRestoreAll'),
    transTermsLib: $('#transTermsLib'),
    transTermsLibBox: $('#transTermsLibBox'),
    transTermsLibBtn: $('#transTermsLibBtn'),
    transTermsLibName: $('#transTermsLibName'),
    transTermsLibMenu: $('#transTermsLibMenu'),
    transTermsNewLib: $('#transTermsNewLib'),
    transTermsDelLib: $('#transTermsDelLib'),
    transTermsLibList: $('#transTermsLibList'),
    transProofRun: $('#transProofRun'),
    transIgnoreClear: $('#transIgnoreClear'),
    aaLibX: $('#aaLibX'),
    aaLibNewText: $('#aaLibNewText'),
    aaLibNewGroupName: $('#aaLibNewGroupName'),
    aaLibNewGroupBtn: $('#aaLibNewGroupBtn'),
    aaLibAddAaBtn: $('#aaLibAddAaBtn'),
    aaLibPickDirBtn: $('#aaLibPickDirBtn'),
    modalBackdrop: $('#modalBackdrop'),
    modalTitle: $('#modalTitle'),
    modalBody: $('#modalBody'),
    modalOk: $('#modalOk'),
    modalCancel: $('#modalCancel'),
    // 样式面板
    stylePanel: $('#stylePanel'),
    spClose: $('#spClose'),
    spSelection: $('#spSelection'),
    spClass: $('#spClass'),
    spLoadStyle: $('#spLoadStyle'),
    spApplyAllStyles: $('#spApplyAllStyles'),
    spFontFamily: $('#spFontFamily'),
    spFontApply: $('#spFontApply'),
    spFontSize: $('#spFontSize'),
    spLineHeight: $('#spLineHeight'),
    spColor: $('#spColor'),
    spColorApply: $('#spColorApply'),
    spBackColor: $('#spBackColor'),
    spBackColorApply: $('#spBackColorApply'),
    spWidth: $('#spWidth'),
    spTextAlign: $('#spTextAlign'),
    spMargin: $('#spMargin'),
    spPadding: $('#spPadding'),
    spBorderWidth: $('#spBorderWidth'),
    spBorderStyle: $('#spBorderStyle'),
    spBorderColor: $('#spBorderColor'),
    spBorderColorApply: $('#spBorderColorApply'),
    spBorderApply: $('#spBorderApply'),
    spRadius: $('#spRadius'),
    spClearInline: $('#spClearInline'),
    spTabProps: $('#spTabProps'),
    spTabCss: $('#spTabCss'),
    spTabBox: $('#spTabBox'),
    spBox: $('#spBox'),
    spProps: $('#spProps'),
    spCss: $('#spCss'),
    spCssText: $('#spCssText'),
    spCssApply: $('#spCssApply'),
    contextMenu: $('#ngContextMenu'),
    aaBackdrop: $('#aaBackdrop'),
    aaInfo: $('#aaInfo'),
    aaText: $('#aaText'),
    aaTextMerged: $('#aaTextMerged'),
    aaReDetect: $('#aaReDetect'),
    aaMergeAll: $('#aaMergeAll'),
    aaApply: $('#aaApply'),
    aaCancel: $('#aaCancel'),
    // AA 分割截图
    toggleShot: $('#toggleShot'),
    aaDiffWrap: $('#aaDiffWrap'),
    aaDiffLimit: $('#aaDiffLimit'),
    shotBar: $('#shotBar'),
    shotZoom: $('#shotZoom'),
    shotZoomLabel: $('#shotZoomLabel'),
    shotAdd: $('#shotAdd'),
    shotEqual: $('#shotEqual'),
    shotClear: $('#shotClear'),
    shotRun: $('#shotRun'),
    shotExit: $('#shotExit')
  };

  const state = {
    mode: 'wysiwyg',      // wysiwyg | source
    filePath: null,
    baseHref: null,
    dirty: false,
    loading: false,
    frameReady: false,
    cm: null,
    styleTarget: null,
    sourceUrl: null,
    aaMode: false,
    aaClickGuard: false,
    suppressHistory: false,
    aaRectSelect: false,
    aaCustomSel: null,
    ctxCaretRange: null,
    shotMode: false,
    shotLines: [],
    shotX: [0, 0],
    shotZoom: 1,
    aaFont: false,
    aaLineHeight: 0,
    aaOriginals: null,
    aaRecord: null,
    aaRecordMismatch: false,
    termsHighlight: true,
    termsHighlightCount: 0,
    terms: [],
    termsLib: '默认',
    termsSaveTimer: 0,
    pendingCaretMarker: null,
    aaDiffLimit: 10,
    panelDock: 'left',
    panelFloatLeft: null,
    panelFloatTop: null,
    panelFloatWidth: 300,
    panelFloatHeight: 560
  };

  const NEW_DOC = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>未命名文档</title>
<style>
  body { font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; font-size: 16px; line-height: 1.75; color: #24292f; margin: 32px 40px; }
  h1, h2, h3, h4, h5, h6 { line-height: 1.3; margin: 1.2em 0 .6em; }
  p { margin: .6em 0; }
  blockquote { margin: 1em 0; padding: .2em 1em; border-left: 4px solid #d0d7de; color: #57606a; background: #f6f8fa; }
  pre { background: #f6f8fa; padding: 12px 14px; border-radius: 6px; overflow: auto; }
  code { font-family: Consolas, "Cascadia Mono", monospace; background: #f0f2f5; padding: 1px 4px; border-radius: 3px; }
  table { border-collapse: collapse; }
  td, th { border: 1px solid #d0d7de; padding: 6px 10px; }
  img { max-width: 100%; }
  a { color: #0969da; }
</style>
</head>
<body>
<h1>未命名文档</h1>
<p>在这里开始编辑。</p>
</body>
</html>`;

  // ------------------------------------------------------------ 工具

  function basename(p) {
    if (!p) return '';
    const parts = p.split(/[\\/]/);
    return parts[parts.length - 1] || p;
  }

  function statusFileText() {
    if (state.filePath) return state.filePath;
    if (state.sourceUrl) return state.sourceUrl;
    return '未命名文档';
  }

  function updateTitle() {
    let name = '未命名文档';
    if (state.filePath) {
      name = basename(state.filePath);
    } else if (state.sourceUrl) {
      try { name = new URL(state.sourceUrl).hostname; } catch (e) { name = state.sourceUrl; }
    }
    api.setTitle(name + (state.dirty ? ' *' : ''));
  }

  let statusWordsTimer = 0;

  function updateWordCount() {
    const doc = els.iframe.contentDocument;
    let words = 0;
    if (state.mode === 'source' && state.cm) {
      words = state.cm.getValue().replace(/\s+/g, '').length;
    } else if (doc && doc.body) {
      words = (doc.body.innerText || '').replace(/\s+/g, '').length;
    }
    els.statusWords.textContent = words + ' 字';
  }

  function updateStatus() {
    els.statusMode.textContent = state.mode === 'source' ? '源代码' : '所见即所得';
    els.statusFile.textContent = statusFileText();
    // 字号统计依赖 innerText，大文档较慢，防抖处理
    clearTimeout(statusWordsTimer);
    statusWordsTimer = setTimeout(updateWordCount, 250);
  }

  // ------------------------------------------------------------ 撤销 / 重做（快照式，能撤销 AA 包裹、注音、样式等脚本改动）
  const historyState = { list: [], pos: -1, timer: 0 };
  let lastUndoKeyAt = 0;

  // AA 模式内文本编辑的细粒度撤销（每步输入/删除/换行都可 Ctrl+Z）
  let aaUndoStack = [];
  let aaRedoStack = [];
  let aaPendingEdit = null;
  let aaMultiEdit = null;
  let aaUndoHandledAt = 0;
  function aaPushUndo(rec) {
    if (!rec || !rec.hits) return;
    aaUndoStack.push(rec);
    if (aaUndoStack.length > 80) aaUndoStack.shift();
    aaRedoStack.length = 0;
  }
  function aaApplyUndoRec(rec, useBefore) {
    if (!rec || !rec.hits) return;
    const list = useBefore ? rec.before : rec.after;
    for (let i = 0; i < rec.hits.length; i++) {
      const h = rec.hits[i];
      if (h && h.isConnected) h.textContent = list[i] == null ? '' : list[i];
    }
  }

  function snapshotEditor() {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.body) return '';
    const clone = doc.body.cloneNode(true);
    for (const el of Array.from(clone.querySelectorAll('[data-ng]'))) el.remove();
    for (const el of Array.from(clone.querySelectorAll('.ng-shot-line, .ng-shot-vline'))) el.remove();
    for (const el of Array.from(clone.querySelectorAll('.ng-aa-hit'))) {
      const p = el.parentNode;
      if (!p) continue;
      while (el.firstChild) p.insertBefore(el.firstChild, el);
      p.removeChild(el);
    }
    return clone.innerHTML;
  }

  function resetHistory() {
    if (state.mode !== 'wysiwyg') return;
    const snap = snapshotEditor();
    historyState.list = snap ? [snap] : [];
    historyState.pos = historyState.list.length - 1;
  }

  function pushHistory() {
    if (state.mode !== 'wysiwyg') return;
    if (state.suppressHistory) return;
    const snap = snapshotEditor();
    if (!snap) return;
    if (historyState.pos >= 0 && historyState.list[historyState.pos] === snap) return;
    historyState.list = historyState.list.slice(0, historyState.pos + 1);
    historyState.list.push(snap);
    // 同时按条数和总字符数限制（约 24M 字符），避免大文档撤销栈吃内存
    let totalChars = 0;
    for (const s of historyState.list) totalChars += s.length;
    while (historyState.list.length > 2 && (historyState.list.length > 20 || totalChars > 24 * 1024 * 1024)) {
      totalChars -= historyState.list[0].length;
      historyState.list.shift();
    }
    historyState.pos = historyState.list.length - 1;
  }

  function flushHistory() {
    clearTimeout(historyState.timer);
    pushHistory();
  }

  function scheduleHistory() {
    if (state.suppressHistory) return;
    clearTimeout(historyState.timer);
    historyState.timer = setTimeout(pushHistory, 300);
  }

  function observeEditorMutations(doc) {
    try {
      if (doc.__ngHistoryObserver) { try { doc.__ngHistoryObserver.disconnect(); } catch (e0) { /* ignore */ } }
      const Obs = doc.defaultView.MutationObserver;
      if (!Obs) return;
      const obs = new Obs(() => {
        if (state.loading || state.shotMode || state.suppressHistory) return;
        scheduleHistory();
      });
      const root = doc.body || doc.documentElement;
      if (root) obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true });
      doc.__ngHistoryObserver = obs;
    } catch (e1) { /* ignore */ }
  }

  function restoreSnapshot(html) {
    try { transInvalidateStructure(); } catch (eSI2) { /* ignore */ }
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.body) return;
    state.suppressHistory = true;
    try {
      doc.body.innerHTML = html;
      if (state.aaMode) highlightAllAa().catch(() => {});
      markDirty();
    } finally {
      state.suppressHistory = false;
    }
    try { els.iframe.contentWindow.focus(); } catch (e) { /* ignore */ }
  }

  function editorUndo() {
    if (state.mode === 'source') { state.cm.undo(); return; }
    if (Date.now() - lastUndoKeyAt < 80) return;
    if (state.aaMode && Date.now() - aaUndoHandledAt < 300) return;
    if (state.aaMode && aaUndoStack.length) {
      const rec = aaUndoStack.pop();
      aaApplyUndoRec(rec, true);
      aaRedoStack.push(rec);
      markDirty();
      scheduleTransRefresh();
      return;
    }
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
      try { document.execCommand('undo'); } catch (e) { /* ignore */ }
      return;
    }
    if (historyState.timer) {
      // 把还没有落盘的当前状态先记下来，否则撤销会直接退到更早的快照
      flushHistory();
    }
    if (historyState.pos <= 0) { execCommand('undo'); return; }
    historyState.pos--;
    restoreSnapshot(historyState.list[historyState.pos]);
    scheduleTransRefresh();
  }

  function editorRedo() {
    if (state.mode === 'source') { state.cm.redo(); return; }
    if (Date.now() - lastUndoKeyAt < 80) return;
    if (state.aaMode && Date.now() - aaUndoHandledAt < 300) return;
    if (state.aaMode && aaRedoStack.length) {
      const rec = aaRedoStack.pop();
      aaApplyUndoRec(rec, false);
      aaUndoStack.push(rec);
      markDirty();
      scheduleTransRefresh();
      return;
    }
    clearTimeout(historyState.timer);
    if (historyState.pos < 0 || historyState.pos >= historyState.list.length - 1) { execCommand('redo'); return; }
    historyState.pos++;
    restoreSnapshot(historyState.list[historyState.pos]);
    scheduleTransRefresh();
  }

  function markDirty() {
    if (state.loading) return;
    if (!state.dirty) {
      state.dirty = true;
      updateTitle();
      api.setDirty(true);
    }
    updateStatus();
  }

  function markClean() {
    state.dirty = false;
    api.setDirty(false);
    updateTitle();
    updateStatus();
  }

  // ------------------------------------------------------------ 文档装载

  const EARLY_FONT_STYLE = '<style data-ng="early">html{font-family:"MS PGothic","MS Gothic","ＭＳ Ｐゴシック","ＭＳ ゴシック","Yu Gothic",Meiryo,sans-serif;}</style>';

  function loadDocument(html, baseHref) {
    state.loading = true;
    state.baseHref = baseHref || null;
    state.frameReady = false;
    let docHtml = String(html || '');
    // 在 srcdoc 解析前就注入 <base>，否则相对路径的 CSS/图片会在加载时解析失败（加载后再插已经太晚）
    if (state.baseHref && !/<base[^>]*data-ng/i.test(docHtml)) {
      const baseTag = '<base data-ng="1" href="' + String(state.baseHref).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">';
      if (/<head[^>]*>/i.test(docHtml)) docHtml = docHtml.replace(/<head[^>]*>/i, (m) => m + baseTag);
      else if (/<html[^>]*>/i.test(docHtml)) docHtml = docHtml.replace(/<html[^>]*>/i, (m) => m + '<head>' + baseTag + '</head>');
      else docHtml = baseTag + docHtml;
    }
    // 首屏就用日文字体，避免页面加载期间先显示成微软雅黑
    if (docHtml.indexOf('data-ng="early"') < 0) {
      if (/<\/head>/i.test(docHtml)) docHtml = docHtml.replace(/<\/head>/i, EARLY_FONT_STYLE + '</head>');
      else if (/<head[^>]*>/i.test(docHtml)) docHtml = docHtml.replace(/<head[^>]*>/i, '$&' + EARLY_FONT_STYLE);
      else docHtml = EARLY_FONT_STYLE + docHtml;
    }
    els.iframe.srcdoc = docHtml;
  }

  function onFrameLoad() {
    const doc = els.iframe.contentDocument;
    if (!doc) return;

    try { doc.designMode = state.aaMode ? 'off' : 'on'; } catch (e) { /* ignore */ }
    if (state.aaMode && doc.body) doc.body.classList.add('aa-lock');
    // 注入 <base>，让原文档里的相对图片/样式能正常显示
    if (state.baseHref && !doc.querySelector('base[data-ng]')) {
      const base = doc.createElement('base');
      base.setAttribute('data-ng', '1');
      base.href = state.baseHref;
      (doc.head || doc.documentElement).prepend(base);
    }

    ensureEditorStyle(doc);
    disableSpellcheck(doc);
    try { restyleExistingRubies(doc); } catch (eRB) { /* ignore */ }
    try { cleanupBrokenTermMarkers(doc); } catch (eCB) { /* ignore */ }
    if (state.termsHighlight) { setTimeout(() => { try { applyTermHighlights(); } catch (eTH) { /* ignore */ } }, 150); }
    if (state.aaFont && doc.body) doc.body.classList.add('ng-aa-font');
    if (state.aaLineHeight > 0) applyAaLineHeight(state.aaLineHeight);
    if (state.aaMode) highlightAllAa().catch(() => {});


    doc.addEventListener('input', (ev) => {
      if (state.aaMode && aaPendingEdit && aaPendingEdit.hit && aaPendingEdit.hit.isConnected) {
        const after = String(aaPendingEdit.hit.textContent || '');
        if (after !== aaPendingEdit.before) {
          aaPushUndo({ hits: [aaPendingEdit.hit], before: [aaPendingEdit.before], after: [after] });
        }
        aaPendingEdit = null;
      }
      if (ev && ev.inputType && !/^insert(Text|CompositionText)/.test(ev.inputType)) { try { transInvalidateStructure(); } catch (eSI4) { /* ignore */ } }
      markDirty();
      scheduleHistory();
      scheduleTransRefresh();
    }, true);
    doc.addEventListener('input', markDirty, true);
    doc.addEventListener('selectionchange', () => { rememberSelection(); updateToolbarState(); updateStylePanel(); });
    doc.addEventListener('keydown', onFrameKeydown, true);
    doc.addEventListener('keydown', onFrameKeydownAa, true);
    try { els.iframe.contentWindow.addEventListener('keydown', onFrameKeydownAa, true); } catch (e0) { /* ignore */ }
    function aaHitOf(node) {
      let el = node;
      while (el && el.nodeType !== 1) el = el.parentElement || el.parentNode;
      return el && el.closest ? el.closest('.ng-aa-hit') : null;
    }

    function aaAllHits() {
      return Array.from(doc.querySelectorAll('.ng-aa-hit'));
    }

    function aaSetSelection(range) {
      const sel = doc.getSelection();
      if (!sel) return;
      sel.removeAllRanges();
      sel.addRange(range);
    }

    // 自定义多行选区：DOM 原生选区跨行会连字符画一起选中，
    // 这里改成只给命中的圈选文字加蓝色样式，原生选区清空（复制时只取文字）
    let aaSelState = null;
    let aaSelBusy = false;

    function aaClearCustomSelection() {
      if (!aaSelState) return;
      for (const en of aaSelState) {
        try { en.hit.classList.remove('ng-aa-sel'); } catch (e) { /* ignore */ }
      }
      aaSelState = null;
      state.aaCustomSel = null;
      try { updateStylePanel(); } catch (e) { /* ignore */ }
    }

    function aaIntersectText(range, hit) {
      const NF = doc.defaultView.NodeFilter;
      let text = '';
      const walker = doc.createTreeWalker(hit, NF.SHOW_TEXT, null);
      while (walker.nextNode()) {
        const tn = walker.currentNode;
        try { if (!range.intersectsNode(tn)) continue; } catch (e) { continue; }
        let s = 0;
        let e = tn.nodeValue.length;
        if (tn === range.startContainer) s = range.startOffset;
        if (tn === range.endContainer) e = range.endOffset;
        text += tn.nodeValue.slice(s, e);
      }
      return text;
    }

    function aaSelectionFromRange(range) {
      const out = [];
      for (const hit of aaAllHits()) {
        try { if (!range.intersectsNode(hit)) continue; } catch (e) { continue; }
        const text = aaIntersectText(range, hit);
        if (text) out.push({ hit: hit, text: text });
      }
      // 跨越多行时按整行选取：避免最后一行只选到鼠标左侧半截
      if (out.length > 1) {
        for (const en of out) en.text = String(en.hit.textContent || '');
      }
      return out;
    }

    // 跨行选中后的“原位多行编辑”：选中内容视为一段文本，直接写回各圈选行，不出现输入框

    function aaCaretInto(hit, offset) {
      try {
        const node = hit.firstChild && hit.firstChild.nodeType === 3 ? hit.firstChild : null;
        const r = doc.createRange();
        if (node) r.setStart(node, Math.max(0, Math.min(node.nodeValue.length, offset || 0)));
        else { r.selectNodeContents(hit); r.collapse(false); }
        r.collapse(true);
        const sel = doc.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
      } catch (e) { /* ignore */ }
    }

    function aaRenderMultiEdit() {
      if (!aaMultiEdit) return;
      const { hits, lines } = aaMultiEdit;
      for (let i = 0; i < hits.length; i++) {
        const h = hits[i];
        if (h && h.isConnected) h.textContent = i < lines.length ? lines[i] : '';
      }
      aaCaretInto(hits[aaMultiEdit.active], aaMultiEdit.caret);
    }

    function aaStartMultiEdit(entries, initial) {
      const hits = entries.map((en) => en.hit).filter((h) => h && h.isConnected);
      if (!hits.length) return;
      let lines;
      let active = 0;
      let caret = 0;
      if (initial === '\n') { lines = ['', '']; active = Math.min(1, hits.length - 1); caret = 0; }
      else if (initial) { lines = [String(initial)]; caret = String(initial).length; }
      else { lines = ['']; }
      const before = hits.map((h) => String(h.textContent || ''));
      aaMultiEdit = { hits: hits, lines: lines, active: active, caret: caret };
      aaClearCustomSelection();
      aaRenderMultiEdit();
      const after = hits.map((h) => String(h.textContent || ''));
      aaPushUndo({ hits: hits, before: before, after: after });
      markDirty();
      flushHistory();
    }

    function aaSyncMultiEdit() {
      if (!aaMultiEdit) return;
      for (let i = 0; i < aaMultiEdit.hits.length; i++) {
        const h = aaMultiEdit.hits[i];
        aaMultiEdit.lines[i] = h && h.isConnected ? String(h.textContent || '') : '';
      }
    }

    function aaMultiEditEnter() {
      if (!aaMultiEdit) return false;
      aaSyncMultiEdit();
      const idx = aaMultiEdit.active + 1;
      if (idx >= aaMultiEdit.hits.length) return false;
      const before = aaMultiEdit.hits.map((h) => String(h.textContent || ''));
      while (aaMultiEdit.lines.length < idx + 1) aaMultiEdit.lines.push('');
      aaMultiEdit.active = idx;
      aaMultiEdit.caret = aaMultiEdit.lines[idx] ? aaMultiEdit.lines[idx].length : 0;
      aaRenderMultiEdit();
      const after = aaMultiEdit.hits.map((h) => String(h.textContent || ''));
      aaPushUndo({ hits: aaMultiEdit.hits, before: before, after: after });
      markDirty();
      flushHistory();
      return true;
    }

    function aaMultiEditBackspace() {
      if (!aaMultiEdit || aaMultiEdit.active <= 0) return false;
      aaSyncMultiEdit();
      const sel = doc.getSelection();
      if (!sel || !sel.rangeCount || !sel.isCollapsed) return false;
      const r = sel.getRangeAt(0);
      if (!r.collapsed) return false;
      try {
        const before = doc.createRange();
        before.setStart(r.startContainer, 0);
        before.setEnd(r.startContainer, r.startOffset);
        if (String(before).length > 0) return false;
      } catch (e) { return false; }
      aaMultiEdit.active--;
      const prev = aaMultiEdit.lines[aaMultiEdit.active] || '';
      aaMultiEdit.caret = prev.length;
      aaRenderMultiEdit();
      return true;
    }

    function aaApplyCustomSelection(entries) {
      aaClearCustomSelection();
      if (!entries || !entries.length) return;
      aaSelState = entries;
      state.aaCustomSel = entries;
      for (const en of entries) {
        try { en.hit.classList.add('ng-aa-sel'); } catch (e) { /* ignore */ }
      }
      try { updateStylePanel(); } catch (e2) { /* ignore */ }
    }

    function aaNearestOffset(hit, x) {
      const NF = doc.defaultView.NodeFilter;
      let best = null;
      let bestDist = Infinity;
      const walker = doc.createTreeWalker(hit, NF.SHOW_TEXT, null);
      while (walker.nextNode()) {
        const tn = walker.currentNode;
        for (let i = 0; i < tn.nodeValue.length; i++) {
          const r = doc.createRange();
          r.setStart(tn, i);
          r.setEnd(tn, i + 1);
          const box = r.getBoundingClientRect();
          if (!box || (box.width === 0 && box.height === 0)) continue;
          const cx = box.left + box.width / 2;
          const dist = Math.abs(cx - x);
          if (dist < bestDist) {
            bestDist = dist;
            best = { node: tn, offset: i };
          }
        }
      }
      return best;
    }

    function aaFocusHit(hit, x) {
      const nr = doc.createRange();
      const pos = x != null ? aaNearestOffset(hit, x) : null;
      if (pos) nr.setStart(pos.node, pos.offset);
      else nr.selectNodeContents(hit);
      nr.collapse(true);
      aaSetSelection(nr);
      try { hit.scrollIntoView({ block: 'nearest' }); } catch (e2) { /* ignore */ }
    }

    function aaMoveVertical(ev) {
      const down = ev.key === 'ArrowDown';
      const sel = doc.getSelection();
      if (!sel) return false;
      const hits = aaAllHits();
      if (!hits.length) return false;
      let r = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (r && !r.collapsed) {
        // 先把选区收拢到一端，第二次按键再跳
        const collapse = doc.createRange();
        collapse.setStart(r.endContainer, r.endOffset);
        collapse.collapse(true);
        aaSetSelection(collapse);
        ev.preventDefault();
        return true;
      }
      let hit = r ? aaHitOf(r.startContainer) : null;
      let x = null;
      if (hit && r) {
        x = hit.getBoundingClientRect().left;
        try {
          const cr = r.getBoundingClientRect();
          if (cr) x = cr.left;
        } catch (e) { /* ignore */ }
      }
      if (!hit) {
        // 光标不在圈选里：向下找第一个圈选，向上找最后一个
        aaFocusHit(down ? hits[0] : hits[hits.length - 1], null);
        ev.preventDefault();
        return true;
      }
      const idx = hits.indexOf(hit);
      let target = hits[idx + (down ? 1 : -1)];
      if (!target) {
        // 到头了就循环到另一端，保证按键总有反应
        target = down ? hits[0] : hits[hits.length - 1];
      }
      if (!target) return false;
      aaFocusHit(target, x);
      ev.preventDefault();
      return true;
    }

    function aaMoveHorizontal(ev) {
      const sel = doc.getSelection();
      if (!sel || sel.rangeCount === 0) return false;
      const r = sel.getRangeAt(0);
      if (!r.collapsed) return false;
      const hit = aaHitOf(r.startContainer);
      if (!hit) return false;
      const hits = aaAllHits();
      const idx = hits.indexOf(hit);
      if (idx < 0) return false;
      const bounds = doc.createRange();
      bounds.selectNodeContents(hit);
      let atStart = false;
      let atEnd = false;
      try {
        atStart = bounds.compareBoundaryPoints(0, r) === 0;
        atEnd = bounds.compareBoundaryPoints(2, r) === 0;
      } catch (e) { /* ignore */ }
      if (ev.key === 'ArrowLeft' && atStart && idx > 0) {
        const nr = doc.createRange();
        nr.selectNodeContents(hits[idx - 1]);
        nr.collapse(false);
        aaSetSelection(nr);
        ev.preventDefault();
        return true;
      }
      if (ev.key === 'ArrowRight' && atEnd && idx < hits.length - 1) {
        const nr = doc.createRange();
        nr.selectNodeContents(hits[idx + 1]);
        nr.collapse(true);
        aaSetSelection(nr);
        ev.preventDefault();
        return true;
      }
      return false;
    }

    function onFrameKeydownAa(ev) {
      if (!state.aaMode) return;
      // AA 模式下撤销/重做走细粒度栈，并阻止浏览器原生的大步撤销
      if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
        const k = String(ev.key).toLowerCase();
        if (k === 'z' && !ev.shiftKey) {
          ev.preventDefault();
          ev.stopPropagation();
          aaUndoHandledAt = Date.now();
          editorUndo();
          return;
        }
        if (k === 'y' || (k === 'z' && ev.shiftKey)) {
          ev.preventDefault();
          ev.stopPropagation();
          aaUndoHandledAt = Date.now();
          editorRedo();
          return;
        }
      }
      if (ev.__ngAaHandled) return;
      ev.__ngAaHandled = true;
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && String(ev.key).toLowerCase() === 'f') {
        ev.preventDefault();
        showFindBar(true);
        return;
      }
      const hit = ev.target && ev.target.closest ? ev.target.closest('.ng-aa-hit') : null;
      // 跨行自定义圈选：把选中内容当一段文本替换，原位编辑，不弹任何输入框
      if (state.aaCustomSel && state.aaCustomSel.length) {
        const entries = state.aaCustomSel.filter((en) => en.hit && en.hit.isConnected);
        if (entries.length) {
          let init = null;
          if (ev.key === 'Backspace' || ev.key === 'Delete') init = '';
          else if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) init = '\n';
          else if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) init = ev.key;
          if (init !== null) { ev.preventDefault(); aaStartMultiEdit(entries, init); return; }
        }
      }
      if (aaMultiEdit && ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (aaMultiEditEnter()) { ev.preventDefault(); return; }
      }
      if (aaMultiEdit && ev.key === 'Backspace' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (aaMultiEditBackspace()) { ev.preventDefault(); return; }
      }
      if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
        let dbg = '';
        try {
          const sel0 = doc.getSelection();
          const r0 = sel0 && sel0.rangeCount ? sel0.getRangeAt(0) : null;
          const h0 = r0 ? aaHitOf(r0.startContainer) : null;
          const hs = aaAllHits();
          dbg = 'key=' + ev.key
            + ' aa=' + state.aaMode
            + ' hits=' + hs.length
            + ' selRC=' + (sel0 ? sel0.rangeCount : -1)
            + ' collapsed=' + (r0 ? r0.collapsed : '-')
            + ' hitIdx=' + (h0 ? hs.indexOf(h0) : -1)
            + ' target=' + (ev.target && ev.target.tagName)
            + ' active=' + (doc.activeElement && doc.activeElement.tagName)
            + ' hasFocus=' + doc.hasFocus();
        } catch (eDbg) { dbg = 'dbg-error ' + eDbg; }
        try { api.debugLog('[arrow] ' + dbg); } catch (e) { /* ignore */ }
        if (aaMoveVertical(ev)) {
          try { api.debugLog('[arrow] moved'); } catch (e) { /* ignore */ }
          return;
        }
        try { api.debugLog('[arrow] NOT moved'); } catch (e) { /* ignore */ }
      }
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        if (aaMoveHorizontal(ev)) return;
      }
      if (hit && (ev.key === 'Enter' || ev.key === 'Tab')) {
        // 圈选文字是单行片段，不允许产生新行/缩进（否则会改到圈外）
        ev.preventDefault();
        return;
      }
      if (hit && (ev.key === 'Backspace' || ev.key === 'Delete')) {
        const sel = doc.getSelection();
        if (sel && sel.rangeCount) {
          const r = sel.getRangeAt(0);
          if (r.collapsed) {
            const all = doc.createRange();
            all.selectNodeContents(hit);
            let atStart = false;
            let atEnd = false;
            try {
              atStart = all.compareBoundaryPoints(0, r) === 0;
              atEnd = all.compareBoundaryPoints(2, r) === 0;
            } catch (e2) { /* ignore */ }
            if ((ev.key === 'Backspace' && atStart) || (ev.key === 'Delete' && atEnd)) {
              ev.preventDefault();
              return;
            }
          }
        }
      }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'a' || ev.key === 'A')) {
        ev.preventDefault();
        if (!hit) return;
        const range = doc.createRange();
        range.selectNodeContents(hit);
        const sel2 = doc.getSelection();
        sel2.removeAllRanges();
        sel2.addRange(range);
        return;
      }
      if (ev.key === 'Escape') {
        ev.preventDefault();
        setAaMode(false);
        return;
      }
    }

    // 双击粘贴/输入法等触发的结构性插入也拦截
    doc.addEventListener('beforeinput', (ev) => {
      if (!state.aaMode) return;
      const hit = ev.target && ev.target.closest ? ev.target.closest('.ng-aa-hit') : null;
      if (hit && /^(insert|delete)/.test(ev.inputType || '')) {
        aaPendingEdit = { hit: hit, before: String(hit.textContent || '') };
      }
      if (!hit) { ev.preventDefault(); return; }
      if (ev.inputType === 'insertParagraph' || ev.inputType === 'insertLineBreak') ev.preventDefault();
    }, true);
    doc.addEventListener('compositionstart', () => {
      if (!state.aaMode) return;
      if (!state.aaCustomSel || !state.aaCustomSel.length) return;
      const entries = state.aaCustomSel.filter((en) => en.hit && en.hit.isConnected);
      if (!entries.length) return;
      aaStartMultiEdit(entries, '');
    }, true);
    doc.addEventListener('contextmenu', onFrameContextMenu);
    doc.addEventListener('keydown', (ev) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
      if (String(ev.key).toLowerCase() !== 'v') return;
      // Ctrl+V 走普通粘贴，Ctrl+Shift+V 走无格式粘贴，避免浏览器自己插入额外换行
      ev.preventDefault();
      pasteFromClipboard(ev.shiftKey);
    }, true);
    doc.addEventListener('wheel', (ev) => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      zoomShotByWheel(ev);
    }, { passive: false });
    doc.addEventListener('mousedown', onShotMouseDown);
    doc.addEventListener('mousemove', onShotMouseMove);
    doc.addEventListener('mouseup', onShotMouseUp);
    doc.addEventListener('click', onFrameClickAa);

    // AA 模式：矩形框选。拖出的矩形覆盖到圈选文字就选中这些字符（起止点都可以在圈外）
    let aaDrag = null;

    function aaSelectByRect(x1, y1, x2, y2) {
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2);
      const top = Math.min(y1, y2);
      const bottom = Math.max(y1, y2);
      // 垂直拖动优先按整行选择，避免每行文字起点不同导致只选中后半截
      const lineMode = Math.abs(y2 - y1) > Math.abs(x2 - x1);
      const hits = aaAllHits();
      if (!hits.length) { aaClearCustomSelection(); return false; }
      const NF = doc.defaultView.NodeFilter;
      const entries = [];
      for (const hit of hits) {
        const hr = hit.getBoundingClientRect();
        if (hr.bottom < top || hr.top > bottom || hr.right < left || hr.left > right) continue;
        if (lineMode) {
          const full = String(hit.textContent || '');
          if (full) entries.push({ hit: hit, text: full });
          continue;
        }
        const walker = doc.createTreeWalker(hit, NF.SHOW_TEXT, null);
        let text = '';
        while (walker.nextNode()) {
          const tn = walker.currentNode;
          for (let i = 0; i < tn.nodeValue.length; i++) {
            const cr = doc.createRange();
            cr.setStart(tn, i);
            cr.setEnd(tn, i + 1);
            const box = cr.getBoundingClientRect();
            if (!box || (box.width === 0 && box.height === 0)) continue;
            if (box.right <= left || box.left >= right || box.bottom <= top || box.top >= bottom) continue;
            text += tn.nodeValue.charAt(i);
          }
        }
        if (text) entries.push({ hit: hit, text: text });
      }
      if (!entries.length) { aaClearCustomSelection(); return false; }
      state.aaRectSelect = true;
      aaSelBusy = true;
      try {
        aaApplyCustomSelection(entries);
        const sel = doc.getSelection();
        if (sel) sel.removeAllRanges();
      } finally { aaSelBusy = false; }
      return true;
    }

    doc.addEventListener('mousedown', (ev) => {
      if (historyState.timer) flushHistory();
      if (!state.aaMode) return;
      if (state.aaCustomSel && ev.button !== 2) aaClearCustomSelection();
      const hit = ev.target && ev.target.closest ? ev.target.closest('.ng-aa-hit') : null;
      state.aaClickGuard = false;
      state.aaRectSelect = false;
      if (hit) { aaDrag = null; state.aaLastHit = hit; return; } // 圈内按下：走浏览器原生选择
      ev.preventDefault();
      aaDrag = { active: true, startX: ev.clientX, startY: ev.clientY, moved: false };
    });

    doc.addEventListener('mousemove', (ev) => {
      if (!state.aaMode || !aaDrag || !aaDrag.active) return;
      const dx = ev.clientX - aaDrag.startX;
      const dy = ev.clientY - aaDrag.startY;
      if (Math.abs(dx) + Math.abs(dy) < 3) return;
      if (aaSelectByRect(aaDrag.startX, aaDrag.startY, ev.clientX, ev.clientY)) aaDrag.moved = true;
    });

    doc.addEventListener('mouseup', () => {
      if (aaDrag) {
        if (aaDrag.moved) state.aaClickGuard = true;
        aaDrag.active = false;
      }
    });

    // 框选跨越字符画时，复制只取圈选文字本身
   doc.addEventListener('copy', (ev) => {
      if (!state.aaMode) return;
      if (state.aaCustomSel && state.aaCustomSel.length) {
        const parts = state.aaCustomSel.filter((en) => en.hit && en.hit.isConnected).map((en) => en.text);
        if (parts.length) {
          ev.clipboardData.setData('text/plain', parts.join('\n'));
          ev.preventDefault();
          return;
        }
      }
      const sel = doc.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
      const r = sel.getRangeAt(0);
      const NF = doc.defaultView.NodeFilter;
      const parts = [];
      for (const hit of Array.from(doc.querySelectorAll('.ng-aa-hit'))) {
        let text = '';
        const walker = doc.createTreeWalker(hit, NF.SHOW_TEXT, null);
        while (walker.nextNode()) {
          const tn = walker.currentNode;
          try {
            if (!r.intersectsNode(tn)) continue;
          } catch (e3) { continue; }
          let s = 0;
          let e = tn.nodeValue.length;
          if (tn === r.startContainer) s = r.startOffset;
          if (tn === r.endContainer) e = r.endOffset;
          text += tn.nodeValue.slice(s, e);
        }
        if (text) parts.push(text);
      }
      if (parts.length) {
        ev.clipboardData.setData('text/plain', parts.join('\n'));
        ev.preventDefault();
      }
    });
    doc.addEventListener('selectionchange', () => {
      if (!state.aaMode || aaSelBusy) return;
      if (state.aaRectSelect) return;
      const sel = doc.getSelection();
      if (!sel) return;
      if (sel.rangeCount === 0 || sel.isCollapsed) { aaClearCustomSelection(); return; }
      const r = sel.getRangeAt(0);
      const startEl = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
      const endEl = r.endContainer.nodeType === 1 ? r.endContainer : r.endContainer.parentElement;
      const startHit = startEl && startEl.closest ? startEl.closest('.ng-aa-hit') : null;
      const endHit = endEl && endEl.closest ? endEl.closest('.ng-aa-hit') : null;
      if (startHit && endHit && startHit === endHit) { aaClearCustomSelection(); return; }
      const entries = aaSelectionFromRange(r);
      if (!entries.length) { aaClearCustomSelection(); sel.removeAllRanges(); return; }
      aaSelBusy = true;
      try {
        aaApplyCustomSelection(entries);
        sel.removeAllRanges();
      } finally { aaSelBusy = false; }
    });
    doc.addEventListener('mousedown', hideContextMenu);

    state.frameReady = true;
    state.loading = false;
    state.mode = 'wysiwyg';
    els.pageArea.classList.remove('hidden');
    els.sourceArea.classList.add('hidden');
    els.toggleSource.classList.remove('on');
    els.toggleSource.textContent = '源代码';
    els.toggleSource.title = '切换 源代码 / 所见即所得 (F4)';
    updateStatus();
    updateToolbarState();
    updateStylePanel();
    applyPendingSourceCaret(doc);
    state.aaOriginals = null;
    try { transInvalidateStructure(); } catch (eSI) { /* ignore */ }
    resetHistory();
    observeEditorMutations(doc);
    setTimeout(async () => {
      try {
        const blocks = transScanBlocks();
        state.aaOriginals = transScanEntries().map((en) => en.text);
        if (state.filePath) {
          let rec = null;
          try { rec = await api.recordRead(state.filePath); } catch (eRec) { rec = null; }
          if (!rec || rec.v !== 6 || !rec.blocks || !rec.blocks.length) {
            rec = {
              v: 6,
              at: Date.now(),
              blocks: blocks.map((b) => ({ key: b.key, lineCount: b.lineCount, entries: b.entries.map((e) => ({ text: e.text, lineIndex: e.lineIndex, start: e.startCol })) }))
            };
            try { await api.recordWrite(state.filePath, rec); } catch (eW) { /* ignore */ }
            state.aaRecord = rec;
          } else {
            state.aaRecord = rec;
          }
        } else {
          state.aaRecord = null;
        }
      } catch (eOr2) { state.aaOriginals = null; }
      try { if (els.transFloat && !els.transFloat.classList.contains('hidden')) renderTransCompare(); } catch (eRF) { /* ignore */ }
    }, 0);
    try { if (els.transFloat && !els.transFloat.classList.contains('hidden')) renderTransCompare(); } catch (eTF) { /* ignore */ }
    setTimeout(focusEditor, 0);
  }

  // 关闭拼写检查（红色锯齿线）：designMode / contenteditable 都要显式关掉
  function disableSpellcheck(doc) {
    if (!doc) return;
    try {
      doc.documentElement.setAttribute('spellcheck', 'false');
      if (doc.body) {
        doc.body.setAttribute('spellcheck', 'false');
        doc.body.spellcheck = false;
      }
      for (const el of doc.querySelectorAll('[contenteditable]')) el.setAttribute('spellcheck', 'false');
    } catch (e) { /* ignore */ }
  }

  // 编辑器辅助样式：只注入一次（序列化时会被剔除）
  const EDITOR_STYLE_ID = 'ng-editor-style';
  function ensureEditorStyle(doc) {
    if (!doc || !doc.head) return;
    if (doc.getElementById(EDITOR_STYLE_ID)) return;
    {
      const st = doc.createElement('style');
      st.id = EDITOR_STYLE_ID;
      st.setAttribute('data-ng', '1');
      st.textContent = `
        :root { caret-color: #2f6fdd; }
        img { max-width: 100%; }
        ::selection { background: #cfe0ff; }
        .ng-aa-hit { background: rgba(255, 214, 64, .55); box-shadow: 0 0 0 1px rgba(214, 166, 0, .85); border-radius: 2px; user-select: text; }
        .ng-aa-hit.ng-aa-sel { background: #cfe0ff !important; box-shadow: inset 0 -2px 0 rgba(47, 111, 221, .75), 0 0 0 1px rgba(47, 111, 221, .45); }
        /* AA 标准：日文浏览器默认字体（页面自己没设字体时生效；页面规则优先级更高） */
        html { font-family: "MS PGothic", "MS Gothic", "ＭＳ Ｐゴシック", "ＭＳ ゴシック", "Yu Gothic", Meiryo, sans-serif; }
        /* 强制日文字体模式：覆盖页面里的中文字体设置 */
        body.ng-aa-font, body.ng-aa-font * { font-family: "MS PGothic", "MS Gothic", monospace !important; }
        ::highlight(ng-term) { background-color: #ffe58a; }
        span.ng-term { display: inline; }
        .ng-shot-line { position: absolute; left: 0; right: 0; height: 0; border-top: 2px dashed #e66767; cursor: ns-resize; z-index: 2147483647; }
        .ng-shot-vline { position: absolute; top: 0; bottom: 0; width: 0; border-left: 3px solid #e53935; cursor: ew-resize; z-index: 2147483646; }
        .ng-shot-vline::after { content: ''; position: absolute; top: 0; left: -6px; width: 15px; height: 100%; }
        body.ng-shot-capturing .ng-shot-vline { display: none; }
        body.ng-shot-on { position: relative; }
        body.ng-shot-capturing .ng-shot-line { display: none; }
        body:empty::before { content: "（空白文档，点击开始输入）"; color: #aaa; }
      `;
      (doc.head || doc.documentElement).appendChild(st);
    }
  }



  function focusEditor() {
    if (state.mode !== 'wysiwyg') return;
    try { els.iframe.contentWindow.focus(); } catch (e) { /* ignore */ }
  }

  function onFrameKeydown(e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = String(e.key).toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault(); e.stopPropagation();
        editorUndo();
        lastUndoKeyAt = Date.now();
        return;
      }
      if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault(); e.stopPropagation();
        editorRedo();
        lastUndoKeyAt = Date.now();
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && String(e.key).toLowerCase() === 'f') {
      e.preventDefault();
      showFindBar(true);
      return;
    }
    // Tab 在编辑区插入缩进而不是跳焦点
    if (e.key === 'Tab') {
      e.preventDefault();
      execCommand('insertText', '\t');
    }
  }

  // ------------------------------------------------------------ 序列化

  function doctypeString(doc) {
    if (!doc.doctype) return '<!DOCTYPE html>';
    try {
      return new XMLSerializer().serializeToString(doc.doctype);
    } catch (e) {
      return '<!DOCTYPE html>';
    }
  }

  function getDocumentHtml() {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.documentElement) return NEW_DOC;
    const clone = doc.documentElement.cloneNode(true);
    clone.querySelectorAll('.ng-aa-hit').forEach((el) => {
      const p = el.parentNode;
      if (!p) return;
      while (el.firstChild) p.insertBefore(el.firstChild, el);
      p.removeChild(el);
    });
    clone.querySelectorAll('[data-ng]').forEach((el) => el.remove());
    return doctypeString(doc) + '\n' + clone.outerHTML + '\n';
  }
  // 在克隆文档中插入光标标记后序列化，返回 { html, index }（index 为源码中光标字符位置）
  function nodePathFromRoot(root, node) {
    const path = [];
    let n = node;
    while (n && n !== root) {
      const p = n.parentNode;
      if (!p) return null;
      const idx = Array.prototype.indexOf.call(p.childNodes, n);
      if (idx < 0) return null;
      path.unshift(idx);
      n = p;
    }
    return n === root ? path : null;
  }
  function nodeAtPath(root, path) {
    let n = root;
    for (const idx of path) { n = n && n.childNodes[idx]; if (!n) return null; }
    return n;
  }
  function htmlWithCaretMarker() {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.documentElement) return { html: getDocumentHtml(), index: -1 };
    const clone = doc.documentElement.cloneNode(true);
    let marker = null;
    let node = null;
    let offset = 0;
    try {
      const sel = doc.getSelection();
      if (sel && sel.focusNode) { node = sel.focusNode; offset = sel.focusOffset; }
      else if (savedRange) { node = savedRange.endContainer; offset = savedRange.endOffset; }
    } catch (e0) { node = null; }
    if (node) {
      try {
        const path = nodePathFromRoot(doc.documentElement, node);
        const cn = path ? nodeAtPath(clone, path) : null;
        if (cn) {
          const id = '__NG_CARET_' + Date.now() + '_' + Math.random().toString(36).slice(2) + '__';
          marker = '<!--' + id + '-->';
          const r = doc.createRange();
          const maxOff = cn.nodeType === 3 ? cn.nodeValue.length : cn.childNodes.length;
          r.setStart(cn, Math.max(0, Math.min(offset, maxOff)));
          r.collapse(true);
          r.insertNode(doc.createComment(id));
        }
      } catch (e1) { marker = null; }
    }
    clone.querySelectorAll('.ng-aa-hit').forEach((el) => {
      const p = el.parentNode;
      if (!p) return;
      while (el.firstChild) p.insertBefore(el.firstChild, el);
      p.removeChild(el);
    });
    clone.querySelectorAll('[data-ng]').forEach((el) => el.remove());
    let html = doctypeString(doc) + '\n' + clone.outerHTML + '\n';
    if (marker) {
      const pos = html.indexOf(marker);
      if (pos >= 0) {
        html = html.slice(0, pos) + html.slice(pos + marker.length);
        return { html: html, index: pos };
      }
    }
    return { html: html, index: -1 };
  }
  function safeHtmlInsertIndex(html, idx) {
    let lt = html.lastIndexOf('<', idx);
    let gt = html.lastIndexOf('>', idx);
    if (lt > gt) {
      const close = html.indexOf('>', idx);
      return close >= 0 ? close + 1 : idx;
    }
    const cs = html.lastIndexOf('<!--', idx);
    const ce = html.lastIndexOf('-->', idx);
    if (cs > ce) {
      const end = html.indexOf('-->', idx);
      return end >= 0 ? end + 3 : idx;
    }
    return idx;
  }
  function applyPendingSourceCaret(doc) {
    if (!state.pendingCaretMarker) return;
    const id = state.pendingCaretMarker;
    state.pendingCaretMarker = null;
    try {
      const tw = doc.createTreeWalker(doc.documentElement, 128 /* SHOW_COMMENT */, null);
      let c;
      while ((c = tw.nextNode())) {
        if (String(c.nodeValue || '').trim() !== id) continue;
        const r = doc.createRange();
        r.setStartBefore(c);
        r.collapse(true);
        const sel = doc.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        if (c.parentNode) c.parentNode.removeChild(c);
        break;
      }
    } catch (e2) { /* ignore */ }
  }

  // ------------------------------------------------------------ 选区记忆

  let savedRange = null;

  function rememberSelection() {
    if (state.mode !== 'wysiwyg') return;
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    const sel = doc.getSelection ? doc.getSelection() : null;
    if (sel && sel.rangeCount > 0) {
      try { savedRange = sel.getRangeAt(0).cloneRange(); } catch (e) { /* ignore */ }
    }
  }

  function restoreSelection() {
    const doc = els.iframe.contentDocument;
    if (!doc || !savedRange) return;
    try {
      const sel = doc.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange);
    } catch (e) { /* ignore */ }
  }

  // 在光标处插入一段 HTML（用于链接、图片等行内内容）
  function insertHtmlAtCaret(html) {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.body) return false;
    try { els.iframe.contentWindow.focus(); } catch (e) { /* ignore */ }
    if (!ensureEditorSelection()) return false;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    try {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const tpl = doc.createElement('template');
      tpl.innerHTML = html;
      const frag = doc.importNode(tpl.content, true);
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        const after = doc.createRange();
        after.setStartAfter(last);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }
      markDirty();
      updateToolbarState();
      return true;
    } catch (e) {
      console.warn('insertHtmlAtCaret 失败:', e);
      return false;
    }
  }

  // 在光标所在块级元素之后插入块级 HTML（用于表格）
  function insertBlockHtml(html) {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.body) return false;
    try { els.iframe.contentWindow.focus(); } catch (e) { /* ignore */ }
    if (!ensureEditorSelection()) return false;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    try {
      let node = sel.getRangeAt(0).startContainer;
      while (node && node.nodeType !== 1) node = node.parentNode;
      let block = node;
      while (block && block.parentNode && block.parentNode !== doc.body) block = block.parentNode;
      const tpl = doc.createElement('template');
      tpl.innerHTML = html;
      const frag = doc.importNode(tpl.content, true);
      if (block && block.parentNode === doc.body) {
        block.parentNode.insertBefore(frag, block.nextSibling);
      } else {
        doc.body.appendChild(frag);
      }
      markDirty();
      updateToolbarState();
      return true;
    } catch (e) {
      console.warn('insertBlockHtml 失败:', e);
      return false;
    }
  }

  // ------------------------------------------------------------ AA 编辑模式

  // 从点击位置向上找「字符画块」：最近的、含 >=2 个 <br> 的元素
  function findAaBlock(node) {
    const doc = els.iframe.contentDocument;
    let el = node;
    while (el && el !== doc.body && el !== doc.documentElement) {
      if (el.nodeType === 1) {
        const tag = el.tagName.toLowerCase();
        if (tag === 'pre') return el;
        if (el.querySelectorAll && el.querySelectorAll('br').length >= 2 && (el.textContent || '').trim()) return el;
      }
      el = el.parentNode;
    }
    return null;
  }

  function applyAaLineHeight(px) {
    state.aaLineHeight = Math.max(0, Math.min(80, Math.round(px || 0)));
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.head) return;
    ensureEditorStyle(doc);
    let st = doc.getElementById('ng-line-height');
    if (!state.aaLineHeight) {
      if (st) st.remove();
      showToast('行距已恢复为页面默认');
      return;
    }
    if (!st) {
      st = doc.createElement('style');
      st.id = 'ng-line-height';
      st.setAttribute('data-ng', '1');
      doc.head.appendChild(st);
    }
    st.textContent = 'body { line-height: ' + state.aaLineHeight + 'px !important; }';
    showToast('行距已设为 ' + state.aaLineHeight + 'px');
  }

  function applyAaStandardStyle() {
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    ensureEditorStyle(doc);
    if (!doc.head) return;
    let st = doc.getElementById('ng-aa-standard');
    if (!st) {
      st = doc.createElement('style');
      st.id = 'ng-aa-standard';
      st.setAttribute('data-ng', '1');
      doc.head.appendChild(st);
    }
    st.textContent = 'body { font-size: 16px !important; line-height: 18px !important; }';
  }

  function standardizeAA() {
    setAaFont(true);
    applyAaStandardStyle();
    showToast('已一键标准化：日文 AA 字体 + 16px 字号 + 18px 行距');
  }

  async function promptAaLineHeight() {
    const doc = els.iframe.contentDocument;
    let cur = '';
    try {
      if (doc && doc.body) cur = parseInt(doc.defaultView.getComputedStyle(doc.body).lineHeight, 10) || '';
    } catch (e) { /* ignore */ }
    const values = await showModal({
      title: '行距设置（AA）',
      fields: [{
        name: 'px',
        label: '行距（像素；留空或 0 = 页面默认）',
        value: String(state.aaLineHeight || cur || ''),
        placeholder: '例如 18'
      }],
      okText: '应用'
    });
    if (!values) return;
    const n = parseInt(values.px, 10);
    applyAaLineHeight(Number.isFinite(n) ? n : 0);
  }

  function setAaFont(on) {
    state.aaFont = !!on;
    const doc = els.iframe.contentDocument;
    if (doc) ensureEditorStyle(doc);
    if (doc && doc.body) doc.body.classList.toggle('ng-aa-font', state.aaFont);
    showToast(state.aaFont ? '已强制使用日文 AA 标准字体（MS PGothic）' : '已恢复页面自身字体');
    updateStatus();
  }

  async function setAaMode(on) {
    state.aaMode = !!on;
    if (!state.aaMode) { unwrapAaHighlights(); aaUndoStack.length = 0; aaRedoStack.length = 0; aaMultiEdit = null; aaPendingEdit = null; }
    document.body.classList.toggle('aa-mode', state.aaMode);
    const doc = els.iframe.contentDocument;
    if (doc && state.mode === 'wysiwyg') {
      try { doc.designMode = state.aaMode ? 'off' : 'on'; } catch (e) { /* ignore */ }
      disableSpellcheck(doc);
      if (doc.body) doc.body.classList.toggle('aa-lock', state.aaMode);
    }
    const btn = document.getElementById('toggleAa');
    if (btn) btn.classList.toggle('on', state.aaMode);
    if (els.aaDiffWrap) {
      if (state.aaMode) els.aaDiffWrap.classList.remove('hidden'); else els.aaDiffWrap.classList.add('hidden');
    }
    let wrapped = 0;
    if (state.aaMode) wrapped = await highlightAllAa();
    updateStatus();
    showToast(state.aaMode
      ? 'AA 模式：已自动圈出 ' + wrapped + ' 处文字，直接改（Esc 退出）'
      : '已退出 AA 模式');
  }

  let aaState = null;

  function closeAaEditor() {
    if (aaState && aaState.block) {
      try { aaState.block.style.outline = ''; } catch (e) { /* ignore */ }
    }
    aaState = null;
    if (els.aaBackdrop) els.aaBackdrop.classList.add('hidden');
  }

  function renderAa() {
    if (!aaState) return;
    els.aaText.value = aaState.segLines.join('\n');
    els.aaTextMerged.value = aaState.runs.map((r) => r.text).join('\n');
    const segText = '本段 ' + aaState.segLines.length + ' 行（按空行切分）';
    els.aaInfo.textContent = aaState.runs.length
      ? (segText + '，识别到 ' + aaState.runs.length + ' 处句子文字，已按句分行放在下面；逐行编辑后应用会按原位置回填，字符画保持不变（多行本来是一整句时，点「合并为一段」）。')
      : (segText + '，没有识别到右侧句子文字（可以在上面逐行手动编辑）。');
  }

  // 求点击位置落在第几行（按块内 <br> 计数）
  function lineIndexAt(block, target) {
    let line = 0;
    let found = -1;
    const walk = (node) => {
      if (found >= 0) return;
      const children = Array.from(node.childNodes || []);
      for (const child of children) {
        if (found >= 0) return;
        if (child.nodeType === 3) {
          if (child === target) { found = line; return; }
        } else if (child.nodeType === 1) {
          const tag = child.tagName.toLowerCase();
          if (tag === 'br') { line++; continue; }
          if (child === target) { found = line; return; }
          if (child.contains && child.contains(target)) { walk(child); return; }
          walk(child);
        }
      }
    };
    walk(block);
    return found >= 0 ? found : 0;
  }

  function openAaEditor(block, lineIdx) {
    const rawLines = extractBlockLines(block);
    const seg = segmentForLine(rawLines, lineIdx == null ? 0 : lineIdx);
    const segLines = rawLines.slice(seg.start, seg.end + 1);
    const runs = detectRuns(segLines).map((r) => ({
      lineIndex: r.lineIndex + seg.start,
      start: r.start,
      text: r.text,
      width: r.width
    }));
    aaState = { block: block, rawLines: rawLines, seg: seg, segLines: segLines, runs: runs, edited: null };
    try { block.style.outline = '2px dashed #2f6fdd'; } catch (e) { /* ignore */ }
    renderAa();
    els.aaBackdrop.classList.remove('hidden');
    setTimeout(() => { els.aaText.focus(); }, 30);
  }

  function setBlockLines(el, lines) {
    const doc = el.ownerDocument;
    const frag = doc.createDocumentFragment();
    for (let i = 0; i < lines.length; i++) {
      if (i > 0) frag.appendChild(doc.createElement('br'));
      frag.appendChild(doc.createTextNode(lines[i]));
    }
    el.innerHTML = '';
    el.appendChild(frag);
  }

  function applyAaEdit() {
    if (!aaState) return;
    let lines;
    if (aaState.edited === 'merged') {
      const mergedLines = els.aaTextMerged.value.split('\n');
      if (mergedLines.length === aaState.runs.length) {
        // 逐行对应回填：每个识别到的句子替换回自己原来的位置
        const out = aaState.rawLines.slice();
        for (let i = 0; i < aaState.runs.length; i++) {
          const r = aaState.runs[i];
          out[r.lineIndex] = aaState.rawLines[r.lineIndex].slice(0, r.start) + mergedLines[i];
        }
        lines = out;
      } else {
        // 行数与识别结果不一致（用户合并/拆分了）→ 按宽度整体回填
        lines = distributeMerged(mergedLines.join(''), aaState.runs, aaState.rawLines);
      }
    } else {
      const editedLines = els.aaText.value.split('\n');
      lines = aaState.rawLines.slice(0, aaState.seg.start)
        .concat(editedLines)
        .concat(aaState.rawLines.slice(aaState.seg.end + 1));
    }
    setBlockLines(aaState.block, lines);
    markDirty();
    showToast('AA 块已更新');
    closeAaEditor();
  }

  function reDetectAa() {
    if (!aaState) return;
    const segLines = els.aaText.value.split('\n');
    aaState.segLines = segLines;
    aaState.runs = detectRuns(segLines).map((r) => ({
      lineIndex: r.lineIndex + aaState.seg.start,
      start: r.start,
      text: r.text,
      width: r.width
    }));
    aaState.edited = null;
    renderAa();
    showToast('已重新识别');
  }

  // ---- 原地高亮编辑 ----
  let aaHighlightBlock = null;

  function unwrapAaHighlights() {
    try {
      const doc0 = els.iframe.contentDocument;
      if (doc0) for (const el of doc0.querySelectorAll(".ng-aa-mark")) el.classList.remove("ng-aa-mark");
    } catch (e0) { /* ignore */ }
    const doc = els.iframe.contentDocument;
    const scope = aaHighlightBlock || doc;
    if (!scope) return;
    const spans = Array.from(scope.querySelectorAll ? scope.querySelectorAll('.ng-aa-hit') : []);
    for (const span of spans) {
      const parent = span.parentNode;
      if (!parent) continue;
      while (span.firstChild) parent.insertBefore(span.firstChild, span);
      parent.removeChild(span);
      try { parent.normalize(); } catch (e2) { /* ignore */ }
    }
    aaHighlightBlock = null;
  }

  // 把块内每一行的文本节点收集成「第几行 → [{node, text}]」
  function collectLineSegments(block) {
    const lines = [[]];
    (function walk(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          if (child.nodeValue) lines[lines.length - 1].push({ node: child, text: child.nodeValue });
        } else if (child.nodeType === 1) {
          const tag = child.tagName.toLowerCase();
          if (tag === 'br') lines.push([]);
          else if (tag === 'script' || tag === 'style') continue;
          else walk(child);
        }
      }
    })(block);
    return lines;
  }

  // 在第 lineIdx 行的 [start, start+len) 字符区间套一层高亮 span
  function wrapRangeInLine(lines, lineIdx, start, len) {
    const segs = lines[lineIdx];
    if (!segs) return 0;
    const doc = els.iframe.contentDocument;
    let col = 0;
    let wrapped = 0;
    for (const seg of segs) {
      const segStart = col;
      const segEnd = col + seg.text.length;
      const from = Math.max(start, segStart);
      const to = Math.min(start + len, segEnd);
      if (to > from) {
        const range = doc.createRange();
        range.setStart(seg.node, from - segStart);
        range.setEnd(seg.node, to - segStart);
        const span = doc.createElement('span');
        span.className = 'ng-aa-hit';
        span.setAttribute('contenteditable', 'true');
        span.setAttribute('spellcheck', 'false');
        try {
          range.surroundContents(span);
          wrapped++;
        } catch (e) { /* 跨节点等异常忽略 */ }
      }
      col = segEnd;
    }
    return wrapped;
  }

  // 让点击位置换算成行号（用 caretRangeFromPoint + 数 <br>）
  function clickLineIndex(block, e) {
    const doc = block.ownerDocument;
    try {
      if (doc.caretRangeFromPoint) {
        const caret = doc.caretRangeFromPoint(e.clientX, e.clientY);
        if (caret) {
          const range = doc.createRange();
          range.setStart(block, 0);
          range.setEnd(caret.startContainer, caret.startOffset);
          const frag = range.cloneContents();
          let n = frag.querySelectorAll('br').length;
          n += (frag.textContent.match(/\n/g) || []).length;
          return n;
        }
      }
    } catch (e2) { /* ignore */ }
    return lineIndexAt(block, e.target);
  }

  // 找出页面里所有“字符画块”（含 >=2 个 <br> 且字符画符号足够多，排除导航/链接列表）
  function findAaBlocksAll() {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.body) return [];
    // 单次自底向上遍历，统计每个元素的 <br> 数和文本长度。
    // 旧实现每个元素都 querySelectorAll('br')，在几万行页面上是 O(N²)。
    const stats = new WeakMap();
    const blocks = [];
    const make = (node) => ({ node: node, phase: 0, textLen: 0 });
    const stack = [make(doc.body)];
    while (stack.length) {
      const item = stack[stack.length - 1];
      const el = item.node;
      if (item.phase === 0) {
        item.phase = 1;
        const childNodes = Array.from(el.childNodes || []);
        for (const ch of childNodes) {
          if (ch.nodeType === 3) item.textLen += (ch.nodeValue || '').length;
        }
        const kids = Array.from(el.children || []);
        for (let i = kids.length - 1; i >= 0; i--) {
          const ch = kids[i];
          const tag = ch.tagName;
          if (tag === 'BR' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
          stack.push(make(ch));
        }
        continue;
      }
      stack.pop();
      let br = 0;
      let textLen = item.textLen;
      let childBlock = false;
      for (const ch of Array.from(el.children || [])) {
        if (ch.tagName === 'BR') { br++; continue; }
        const st = stats.get(ch);
        if (!st) continue;
        br += st.br;
        textLen += st.textLen;
        if (st.br >= 2) childBlock = true;
      }
      stats.set(el, { br: br, textLen: textLen });
      if (br >= 2 && textLen > 0 && !childBlock) blocks.push(el);
    }
    return blocks;
  }

  // 进入 AA 模式时把整页所有 AA 右侧文字一次性圈出来
  async function highlightAllAa() {
    const doc = els.iframe.contentDocument;
    if (!doc) return 0;
    unwrapAaHighlights();
    const blocks = findAaBlocksAll();
    let wrapped = 0;
    let runCount = 0;
    let blockIndex = 0;
    let aaLikeCount = 0;
    let skippedCount = 0;
    const skipSamples = [];
    for (const block of blocks) {
      blockIndex++;
      try {
        const rawLines = extractBlockLines(block);
        if (!rawLines.length) { skippedCount++; continue; }
        // 只排除明显的导航/链接列表，其余交给识别规则判断
        const httpLines = rawLines.filter((ln) => ln.indexOf('http') >= 0).length;
        if (httpLines > rawLines.length * 0.3) { skippedCount++; continue; }
        const aaLike = (AA.isAaLikeBlock ? AA.isAaLikeBlock(rawLines) : 'no-fn') || aaLibBlockLooksArt(rawLines);
        if (!aaLike) {
          skippedCount++;
          if (skipSamples.length < 5) {
            let artLines = 0;
            for (const ln of rawLines) { if (AA.artLineScore && AA.artLineScore(ln) > 0) artLines++; }
            skipSamples.push('lines=' + rawLines.length + ' artLines=' + artLines + ' first=' + JSON.stringify(String(rawLines[0] || '').slice(0, 30)));
          }
          continue;
        }
        aaLikeCount++;
        if (aaLikeCount <= 3) {
          try {
            const dbgRuns = detectRuns(rawLines, { relaxedPrefix: true });
            api.debugLog('[aa-block] idx=' + blockIndex + ' lines=' + rawLines.length + ' runs=' + dbgRuns.length
              + ' L0=' + JSON.stringify(String(rawLines[0] || '').slice(0, 80))
              + ' L1=' + JSON.stringify(String(rawLines[1] || '').slice(0, 80)));
          } catch (eDbg) { /* ignore */ }
        }
        const runs = detectRuns(rawLines, { relaxedPrefix: true });
        let allRuns = runs.slice();
        try {
          if (aaLibRunsSuspicious(allRuns, rawLines)) {
            const tplRes = await aaLibTemplateRuns(rawLines);
            if (tplRes) {
              const byLine = new Map();
              for (const r of tplRes.runs) byLine.set(r.lineIndex, r);
              const covered = tplRes.covered;
              const merged = [];
              for (const r of allRuns) {
                if (byLine.has(r.lineIndex)) { merged.push(byLine.get(r.lineIndex)); byLine.delete(r.lineIndex); }
                else if (covered && covered.has(r.lineIndex)) { /* 模板覆盖且无正文 → 画，丢弃 */ }
                else merged.push(r);
              }
              for (const r of byLine.values()) merged.push(r);
              allRuns = merged;
            }
          }
        } catch (eTpl) { /* ignore */ }
        allRuns = allRuns.filter((r) => !aaIgnoredText(r.text));
        if (!allRuns.length) {
          try { block.classList.add("ng-aa-mark"); } catch (eMark) { /* ignore */ }
          continue;
        }
        runCount += allRuns.length;
        const lineSegs = collectLineSegments(block);
        for (const r of allRuns) {
          wrapped += wrapRangeInLine(lineSegs, r.lineIndex, r.start, r.width);
          try {
            const compact = String(r.text).replace(/[\s\u3000]/g, '');
            const art = /[\u30fd\u30fe\u309d\u309e\u4e36\u4e3f\u4e42\u3003]/.test(compact);
            const sym = (compact.match(AA.AA_SYMBOLS) || []).length;
            if (art || compact.length <= 8 || sym > 0) {
              api.debugLog('[run] b=' + blockIndex + ' line=' + r.lineIndex + ' start=' + r.start
                + ' len=' + compact.length + ' sym=' + sym + ' art=' + art
                + ' text=' + JSON.stringify(r.text));
            }
          } catch (eRun) { /* ignore */ }
        }
        const bid = String(blockIndex);
        for (const sp of Array.from(block.querySelectorAll('.ng-aa-hit'))) sp.setAttribute('data-ng-block', bid);
      } catch (e) { /* 单块失败不影响其它块 */ }
    }
    aaHighlightBlock = null;
    if (!state.aaOriginals) {
      try { state.aaOriginals = Array.from(doc.querySelectorAll('.ng-aa-hit')).map((h) => String(h.textContent || '')); } catch (eOr) { state.aaOriginals = null; }
    }
    try {
      const hits = Array.from(doc.querySelectorAll('.ng-aa-hit'));
      api.debugLog('[aa] blocks=' + blocks.length + ' aaLike=' + aaLikeCount + ' skipped=' + skippedCount + ' hits=' + hits.length + ' wrapped=' + wrapped);
      for (const s of skipSamples) api.debugLog('[aa-skip] ' + s);
    } catch (e) { /* ignore */ }
    return wrapped;
  }

  function highlightAaSegment(block, lineIdx) {
    unwrapAaHighlights();
    const rawLines = extractBlockLines(block);
    const seg = segmentForLine(rawLines, lineIdx);
    const segLines = rawLines.slice(seg.start, seg.end + 1);
    const relaxed = AA.isAaLikeBlock(rawLines) || aaLibBlockLooksArt(rawLines);
    const runs = detectRuns(segLines, relaxed ? { relaxedPrefix: true } : undefined).map((r) => ({ lineIndex: r.lineIndex + seg.start, start: r.start, text: r.text, width: r.width }));
    if (!runs.length) {
      showToast('这一段没有识别到右侧文字');
      return 0;
    }
    const lines = collectLineSegments(block);
    let wrapped = 0;
    for (const r of runs) wrapped += wrapRangeInLine(lines, r.lineIndex, r.start, r.width);
    aaHighlightBlock = block;
    showToast('已圈出 ' + wrapped + ' 处文字，直接在上面修改即可（改的是原页面内容）');
    return wrapped;
  }

  function onFrameClickAa(e) {
    if (!state.aaMode) return;
    if (state.aaClickGuard) { state.aaClickGuard = false; e.preventDefault(); return; }
    // 点在已高亮文字里：正常放光标编辑
    if (e.target && e.target.closest && e.target.closest('.ng-aa-hit')) return;
    // 已全量圈出，点击空白处不再重新圈选
    if (aaHighlightBlock) return;
  }

  // ------------------------------------------------------------ 样式面板

  function rgbToHex(value, fallback) {
    if (!value) return fallback || '#000000';
    if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
    const m = String(value).match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (!m) return fallback || '#000000';
    const h = (n) => Number(n).toString(16).padStart(2, '0');
    return '#' + h(m[1]) + h(m[2]) + h(m[3]);
  }

  // 取元素“看得见”的底色：自身透明时向上找，直到 body
  function effectiveBackgroundColor(el) {
    try {
      const doc = els.iframe.contentDocument;
      const win = els.iframe.contentWindow;
      if (!doc || !win) return '#ffffff';
      let n = el;
      while (n && n.nodeType === 1) {
        const bg = win.getComputedStyle(n).backgroundColor;
        if (bg && bg !== 'transparent') {
          const m = String(bg).match(/rgba?\(([^)]+)\)/);
          if (m) {
            const parts = m[1].split(',').map((s) => s.trim());
            const alpha = parts.length >= 4 ? Number(parts[3]) : 1;
            if (alpha > 0.01) return rgbToHex(bg, '#ffffff');
          } else if (/^#[0-9a-f]{6}$/i.test(bg)) {
            return bg.toLowerCase();
          }
        }
        if (n === doc.body) break;
        n = n.parentElement;
      }
      return '#ffffff';
    } catch (e) { return '#ffffff'; }
  }

  function styleTargetElement() {
    const doc = els.iframe.contentDocument;
    if (!doc) return null;
    const sel = doc.getSelection ? doc.getSelection() : null;
    let range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
    if ((!range || range.collapsed) && savedRange && !savedRange.collapsed) range = savedRange;
    if (!range) return null;
    let node = range.startContainer;
    while (node && node.nodeType !== 1) node = node.parentNode;
    if (!node || node === doc.documentElement || node === doc.body) return null;
    return node;
  }


  function panelWorkspace() {
    return document.querySelector('.workspace');
  }

  function applyPanelLayout(mode) {
    const panel = els.stylePanel;
    if (!panel) return;
    state.panelDock = mode;
    const ws = panelWorkspace();
    panel.classList.remove('dock-left', 'dock-right', 'floating');
    panel.style.position = '';
    panel.style.left = '';
    panel.style.top = '';
    panel.style.width = '';
    panel.style.height = '';
    if (mode === 'left' || mode === 'right') {
      if (ws) {
        if (mode === 'left') ws.insertBefore(panel, ws.firstChild);
        else ws.appendChild(panel);
      }
      panel.classList.add(mode === 'left' ? 'dock-left' : 'dock-right');
    } else {
      panel.classList.add('floating');
      const w = state.panelFloatWidth || 316;
      const h = state.panelFloatHeight || Math.min(560, window.innerHeight - 120);
      const left = state.panelFloatLeft != null ? state.panelFloatLeft : Math.max(8, window.innerWidth - w - 60);
      const top = state.panelFloatTop != null ? state.panelFloatTop : 90;
      panel.style.width = w + 'px';
      panel.style.height = h + 'px';
      panel.style.left = left + 'px';
      panel.style.top = top + 'px';
      document.body.appendChild(panel);
    }
  }

  function floatPanelAt(left, top, w, h) {
    const panel = els.stylePanel;
    if (!panel) return;
    state.panelDock = 'float';
    const vw = window.innerWidth || 0;
    const vh = window.innerHeight || 0;
    const maxL = Math.max(0, vw - Math.round(w));
    const maxT = Math.max(0, vh - Math.round(h));
    state.panelFloatLeft = Math.min(Math.max(0, Math.round(left)), maxL);
    state.panelFloatTop = Math.min(Math.max(0, Math.round(top)), maxT);
    state.panelFloatWidth = Math.round(w);
    state.panelFloatHeight = Math.round(h);
    panel.classList.remove('dock-left', 'dock-right');
    panel.classList.add('floating');
    panel.style.width = state.panelFloatWidth + 'px';
    panel.style.height = state.panelFloatHeight + 'px';
    panel.style.left = state.panelFloatLeft + 'px';
    panel.style.top = state.panelFloatTop + 'px';
    if (panel.parentNode !== document.body) document.body.appendChild(panel);
  }

  function toggleStylePanel(show) {
    if (!els.stylePanel) return;
    const hidden = els.stylePanel.classList.contains('hidden');
    const shouldShow = show === undefined ? hidden : !!show;
    els.stylePanel.classList.toggle('hidden', !shouldShow);
    if (shouldShow) { try { updateStylePanel(); } catch (e) { /* ignore */ } }
    const btn = document.querySelector('[data-cmd="view.toggleStylePanel"]');
    if (btn) btn.classList.toggle('active', shouldShow);
    if (shouldShow) {
      const dock = state.panelDock || 'left';
      applyPanelLayout(dock === 'float' ? 'float' : dock);
      updateStylePanel();
    }
  }

  function updateStylePanel() {
    if (!els.stylePanel || els.stylePanel.classList.contains('hidden')) return;
    const doc = els.iframe.contentDocument;
    let el = state.mode === 'wysiwyg' ? styleTargetElement() : null;
    let selLen = 0;
    try {
      const s = doc ? doc.getSelection() : null;
      if (s && !s.isCollapsed) selLen = String(s).length;
      else if (savedRange && !savedRange.collapsed) selLen = String(savedRange).length;
    } catch (e) { selLen = 0; }
    // AA 模式的圈选是自定义选区（原生选区已清空），这里单独处理
    let aaSelLen = 0;
    if (state.aaCustomSel && state.aaCustomSel.length) {
      for (const en of state.aaCustomSel) aaSelLen += (en.text || '').length;
      if (!el) el = state.aaCustomSel[0].hit;
    }
    state.styleTarget = el;
    const totalSel = selLen || aaSelLen;
    const selHint = totalSel > 0
      ? ('已选中 ' + totalSel + ' 个字符（样式只作用于选区）')
      : '';
    if (!el) {
      els.spSelection.textContent = selHint || '把光标放到正文里再调样式';
      return;
    }
    els.spSelection.textContent = selHint || ('光标处 <' + el.tagName.toLowerCase() + '>');
    // 默认不自动载入格式：由「载入格式」按钮显式触发
  }

  // 手动载入：把当前光标/选区处元素的样式读进面板
  // 一键套用：把面板里当前的文字样式全部应用到选区
  function blockTagOf(el) {
    const tag = el && el.tagName ? el.tagName.toLowerCase() : '';
    return ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'li', 'td', 'th'].indexOf(tag) >= 0 ? tag : '';
  }

  function replaceBlockTag(el, tag) {
    if (!el || !el.parentNode) return el;
    if (el.tagName.toLowerCase() === tag) return el;
    const doc = el.ownerDocument;
    const neo = doc.createElement(tag);
    for (const attr of Array.from(el.attributes || [])) neo.setAttribute(attr.name, attr.value);
    while (el.firstChild) neo.appendChild(el.firstChild);
    el.parentNode.replaceChild(neo, el);
    return neo;
  }

  function collectPanelTextStyles() {
    const styles = [];
    const push = (prop, val) => { if (val != null && String(val).trim() !== '') styles.push([prop, String(val).trim()]); };
    if (els.spFontFamily) push('font-family', els.spFontFamily.value);
    if (els.spFontSize) push('font-size', normalizeCssValue('font-size', els.spFontSize.value));
    if (els.spLineHeight) push('line-height', normalizeCssValue('line-height', els.spLineHeight.value));
    if (els.spColor) push('color', els.spColor.value);
    if (els.spBackColor) push('background-color', els.spBackColor.value);
    return styles;
  }
  function wrapRangeWithStyleSpans(doc, range, styles) {
    if (!doc || !range || range.collapsed || !styles || !styles.length) return 0;
    const NF = doc.defaultView.NodeFilter;
    const root = range.commonAncestorContainer;
    const walkRoot = root.nodeType === 3 ? root.parentNode : root;
    const walker = doc.createTreeWalker(walkRoot, NF.SHOW_TEXT, {
      acceptNode(node) {
        const el = node.parentElement;
        if (!el) return NF.FILTER_REJECT;
        const tag = el.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NF.FILTER_REJECT;
        if (el.closest && el.closest('[data-ng]')) return NF.FILTER_REJECT;
        return NF.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    let tn = null;
    while ((tn = walker.nextNode())) {
      try { if (range.intersectsNode(tn)) nodes.push(tn); } catch (e) { /* ignore */ }
    }
    let count = 0;
    // 从最后一个文本节点往前包，避免前面节点的 splitText 影响后面节点
    for (let i = nodes.length - 1; i >= 0; i--) {
      tn = nodes[i];
      const text = tn.nodeValue || '';
      let s = 0;
      let e = text.length;
      if (tn === range.startContainer) s = range.startOffset;
      if (tn === range.endContainer) e = range.endOffset;
      if (e <= s) continue;
      try {
        let mid = tn;
        if (e < mid.nodeValue.length) mid.splitText(e);
        if (s > 0) mid = mid.splitText(s);
        const span = doc.createElement('span');
        span.className = 'ng-style-span';
        for (const pair of styles) span.style.setProperty(pair[0], pair[1], 'important');
        mid.parentNode.insertBefore(span, mid);
        span.appendChild(mid);
        count++;
      } catch (e2) {
        try { api.debugLog('[style] span wrap error: ' + ((e2 && e2.message) || e2)); } catch (e3) { /* ignore */ }
      }
    }
    return count;
  }
  function applyAllTextStyles() {
    if (state.mode !== 'wysiwyg') return;
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    const sel = doc.getSelection();
    let range = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
    if ((!range || range.collapsed) && savedRange && !savedRange.collapsed) {
      range = savedRange;
      try { sel.removeAllRanges(); sel.addRange(range); } catch (e) { /* ignore */ }
    }
    if (!range) { showToast('请先选中文字或把光标放到正文里'); return; }
    const blockFormat = els.blockFormat ? els.blockFormat.value : '';
    const align = els.spTextAlign ? els.spTextAlign.value : '';
    const styles = collectPanelTextStyles();

    // AA 圈选状态：直接把样式写到圈选的文字上，再处理对齐
    if (state.aaCustomSel && state.aaCustomSel.length) {
      for (const pair of styles) styleAaHits(pair[0], pair[1]);
      if (align) {
        try {
          const host = state.aaCustomSel[0] && state.aaCustomSel[0].hit;
          let p = host;
          while (p && p !== doc.body && !blockTagOf(p)) p = p.parentElement;
          if (p && p !== doc.body) p.style.setProperty('text-align', align, 'important');
        } catch (eAA) { /* ignore */ }
      }
      markDirty();
      flushHistory();
      showToast('已应用当前文字样式' + (styles.length ? '（' + styles.length + ' 项）' : ''));
      return;
    }
    const blockTags = ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'li', 'td', 'th', 'dd', 'dt', 'section', 'article', 'main', 'header', 'footer', 'figure', 'figcaption', 'table', 'tr'];
    const replaceableTags = ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre'];
    const NF = doc.defaultView.NodeFilter || { SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_SKIP: 3 };
    const blocks = [];
    const seen = new Set();
    const nearestBlock = (node) => {
      let el = node && node.nodeType === 1 ? node : (node && node.parentElement);
      while (el && el !== doc.body && blockTags.indexOf(el.tagName.toLowerCase()) < 0) el = el.parentElement;
      return (el && el !== doc.body) ? el : null;
    };
    if (range.collapsed) {
      const b = nearestBlock(range.startContainer);
      if (b) { seen.add(b); blocks.push(b); }
    } else {
      const tw = doc.createTreeWalker(doc.body, NF.SHOW_TEXT, {
        acceptNode(node) {
          const el = node.parentElement;
          if (!el) return NF.FILTER_REJECT;
          const tag = el.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NF.FILTER_REJECT;
          if (el.closest && el.closest('[data-ng]')) return NF.FILTER_REJECT;
          return NF.FILTER_ACCEPT;
        }
      });
      let tn = null;
      while ((tn = tw.nextNode())) {
        try { if (!range.intersectsNode(tn)) continue; } catch (e) { continue; }
        const b = nearestBlock(tn);
        if (b && !seen.has(b)) { seen.add(b); blocks.push(b); }
      }
      if (!blocks.length) {
        const b = nearestBlock(range.startContainer);
        if (b) blocks.push(b);
      }
    }

    const useBlockMode = blocks.length > 1;
    try {
      if (useBlockMode && blocks.length) {
        // 大选区：直接给每个块套样式（避免包 span 只改到开头）
        for (let el of blocks) {
          if (blockFormat && replaceableTags.indexOf(el.tagName.toLowerCase()) >= 0 && blockTagOf(el) !== blockFormat) el = replaceBlockTag(el, blockFormat);
          if (align) el.style.setProperty('text-align', align, 'important');
          for (const pair of styles) el.style.setProperty(pair[0], pair[1], 'important');
        }
      } else if (useBlockMode && !blocks.length) {
        // 文档没有可识别的块（如 body 直排文本）：直接给 body 设样式，继承到全文
        const host = doc.body;
        if (host) {
          if (align) host.style.setProperty('text-align', align, 'important');
          for (const pair of styles) host.style.setProperty(pair[0], pair[1], 'important');
        }
      } else {
        let block = blocks[0] || null;
        if (!block && blockFormat === '' && !align && !styles.length) return;
        if (block) {
          if (blockFormat && replaceableTags.indexOf(block.tagName.toLowerCase()) >= 0 && blockTagOf(block) !== blockFormat) block = replaceBlockTag(block, blockFormat);
          if (align) block.style.setProperty('text-align', align, 'important');
        }
        if (styles.length) {
          if (!range.collapsed) {
            wrapRangeWithStyleSpans(doc, range, styles);
          } else {
            const host = block || state.styleTarget;
            if (host) for (const pair of styles) host.style.setProperty(pair[0], pair[1], 'important');
          }
        }
      }
    } catch (e) {
      showToast('应用样式失败：' + ((e && e.message) || e));
      return;
    }
    markDirty();
    flushHistory();
    showToast('已应用当前文字样式' + (styles.length ? '（' + styles.length + ' 项）' : ''));
    try { api.debugLog('[style] apply-all blocks=' + blocks.length + ' mode=' + (useBlockMode ? 'block' : 'span')); } catch (e2) { /* ignore */ }
  }
  function borderBlockOfSelection() {
    const doc = els.iframe.contentDocument;
    if (!doc) return state.styleTarget || null;
    const blockTags = ['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TD', 'TH', 'DD', 'DT', 'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE'];
    let el = null;
    try {
      const sel = doc.getSelection();
      if (sel && sel.rangeCount) {
        const n = sel.getRangeAt(0).startContainer;
        el = n.nodeType === 1 ? n : n.parentElement;
      }
    } catch (e) { el = null; }
    while (el && el !== doc.body && blockTags.indexOf(el.tagName) < 0) el = el.parentElement;
    if (el && el !== doc.body) return el;
    return state.styleTarget || null;
  }
  function applyBoxToSelection(prop, value) {
    if (state.mode !== 'wysiwyg') return;
    const el = borderBlockOfSelection();
    if (!el) { showToast('先把光标放到要设置的段落里'); return; }
    const v = normalizeCssValue(prop, value);
    if (!String(v).trim()) { el.style.removeProperty(prop); }
    else { el.style.setProperty(prop, v, 'important'); }
    state.styleTarget = el;
    markDirty();
    flushHistory();
  }
  function applyBorderToSelection() {
    if (state.mode !== 'wysiwyg') return;
    const el = borderBlockOfSelection();
    if (!el) { showToast('先把光标放到要加边框的段落里'); return; }
    const w = els.spBorderWidth.value.trim();
    const st = els.spBorderStyle.value;
    const c = els.spBorderColor.value || '#d0d7de';
    if (!w && !st) {
      el.style.border = '';
      el.style.borderWidth = '';
      el.style.borderStyle = '';
      el.style.borderColor = '';
    } else {
      el.style.border = (w || '1px') + ' ' + (st || 'solid') + ' ' + c;
    }
    if (els.spRadius && els.spRadius.value.trim()) {
      el.style.borderRadius = normalizeCssValue('border-radius', els.spRadius.value);
    }
    state.styleTarget = el;
    markDirty();
    flushHistory();
    showToast('边框已应用');
  }

  function loadStyleFromSelection() {
    if (!els.stylePanel || els.stylePanel.classList.contains('hidden')) return;
    if (state.mode !== 'wysiwyg') return;
    const el = styleTargetElement() || state.styleTarget;
    if (!el) {
      els.spSelection.textContent = '没有可载入的元素，请先把光标放到正文里';
      return;
    }
    state.styleTarget = el;
    const win = els.iframe.contentWindow;
    const cs = win.getComputedStyle(el);
    els.spClass.value = el.getAttribute('class') || '';
    // 载入“实际生效”的样式（计算值），而不是只看行内 style
    els.spFontSize.value = cs.fontSize || '';
    els.spLineHeight.value = (cs.lineHeight && cs.lineHeight !== 'normal') ? cs.lineHeight : '';
    els.spColor.value = rgbToHex(cs.color, '#24292f');
    els.spBackColor.value = effectiveBackgroundColor(el);
    els.spWidth.value = (cs.width && cs.width !== 'auto') ? cs.width : '';
    const alignVal = String(cs.textAlign || '');
    els.spTextAlign.value = ['left', 'center', 'right', 'justify'].indexOf(alignVal) >= 0 ? alignVal : '';
    els.spMargin.value = cs.margin || '';
    els.spPadding.value = cs.padding || '';
    els.spBorderWidth.value = (cs.borderStyle && cs.borderStyle !== 'none') ? cs.borderWidth : '';
    els.spBorderStyle.value = (cs.borderStyle && cs.borderStyle !== 'none') ? cs.borderStyle : '';
    els.spBorderColor.value = rgbToHex(cs.borderColor, '#d0d7de');
    els.spRadius.value = (cs.borderRadius && cs.borderRadius !== '0px') ? cs.borderRadius : '';
    els.spFontFamily.value = '';
    const ff = String(cs.fontFamily || '').toLowerCase();
    if (ff) {
      const opt = Array.from(els.spFontFamily.options)
        .find((o) => o.value && ff.includes(o.value.split(',')[0].toLowerCase()));
      if (opt) els.spFontFamily.value = opt.value;
    }
    // 段落样式下拉也只在手动载入时同步
    try {
      const doc = els.iframe.contentDocument;
      const blockTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'p'];
      let be = el;
      while (be && be !== doc.body && blockTags.indexOf(be.tagName.toLowerCase()) < 0) be = be.parentElement;
      els.blockFormat.value = (be && be !== doc.body) ? be.tagName.toLowerCase() : 'p';
    } catch (e2) { /* ignore */ }
    try { api.debugLog('[style] loaded <' + el.tagName.toLowerCase() + '>'); } catch (e) { /* ignore */ }
  }

  // 有选区时：把样式只应用到选中的这部分字符（包一层 span）
  function wrapSelectionStyle(prop, value) {
    const doc = els.iframe.contentDocument;
    if (!doc) return null;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    if (value === '' || value == null) return null;
    const n = wrapRangeWithStyleSpans(doc, range, [[prop, value]]);
    if (!n) return null;
    markDirty();
    return true;
  }

  function styleAaHits(prop, value) {
    if (!state.aaCustomSel || !state.aaCustomSel.length) return false;
    let changed = false;
    for (const en of state.aaCustomSel) {
      const hit = en.hit;
      if (!hit || !hit.isConnected) continue;
      let host = null;
      for (const ch of Array.from(hit.children)) {
        if (ch.classList && ch.classList.contains('ng-style-span')) { host = ch; break; }
      }
      if (!host) {
        host = hit.ownerDocument.createElement('span');
        host.className = 'ng-style-span';
        while (hit.firstChild) host.appendChild(hit.firstChild);
        hit.appendChild(host);
      }
      try {
        if (value === '' || value == null) host.style.removeProperty(prop);
        else host.style.setProperty(prop, value, 'important');
        changed = true;
      } catch (e) { /* ignore */ }
    }
    if (changed) {
      markDirty();
      flushHistory();
      try { api.debugLog('[style-aa] ' + prop + '=' + value + ' hits=' + state.aaCustomSel.length); } catch (e2) { /* ignore */ }
    }
    return changed;
  }

  // 最后兜底：选区内每个文本节点单独切片包 span，适用于文字直挂 body、跨元素选区
  function wrapRangeInSlices(prop, value) {
    const doc = els.iframe.contentDocument;
    if (!doc) return null;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    const NF = doc.defaultView.NodeFilter;
    const walker = doc.createTreeWalker(doc.body || doc.documentElement, NF.SHOW_TEXT, null);
    const nodes = [];
    let n = null;
    while ((n = walker.nextNode())) {
      try { if (!range.intersectsNode(n)) continue; } catch (e) { continue; }
      nodes.push(n);
    }
    let lastSpan = null;
    for (const tn of nodes) {
      const text = tn.nodeValue || '';
      let s = 0;
      let e = text.length;
      if (tn === range.startContainer) s = range.startOffset;
      if (tn === range.endContainer) e = range.endOffset;
      if (s >= e) continue;
      const parent = tn.parentNode;
      if (!parent) continue;
      const span = doc.createElement('span');
      span.className = 'ng-style-span';
      try {
        if (value === '' || value == null) span.style.removeProperty(prop);
        else span.style.setProperty(prop, value, 'important');
      } catch (e2) { /* ignore */ }
      try {
        const tail = tn.splitText(e);
        const mid = tn.splitText(s);
        parent.insertBefore(span, mid);
        span.appendChild(mid);
        if (tail && !tail.parentNode && tail.parentNode !== parent) { /* noop */ }
        lastSpan = span;
      } catch (e3) { /* ignore */ }
    }
    if (!lastSpan) return null;
    markDirty();
    flushHistory();
    try { api.debugLog('[style] wrapped slices ok'); } catch (e4) { /* ignore */ }
    return lastSpan;
  }

  // 数值型 CSS 值补单位（字号/宽度/边距等输入 20 时补成 20px）
  function normalizeCssValue(prop, value) {
    const v = String(value == null ? '' : value).trim();
    if (!v) return v;
    const unitProps = ['font-size', 'width', 'height', 'border-width', 'border-radius', 'margin', 'padding', 'border-spacing'];
    if (unitProps.indexOf(prop) >= 0 && /^-?\d+(\.\d+)?$/.test(v)) return v + 'px';
    if (prop === 'line-height' && /^\d+(\.\d+)?$/.test(v)) return v;
    return v;
  }

  function applyStyleValue(prop, value) {
    const doc = els.iframe.contentDocument;
    try {
      const s0 = doc ? doc.getSelection() : null;
      api.debugLog('[style] ' + prop + '=' + value
        + ' mode=' + state.mode
        + ' sel=' + (s0 ? (s0.isCollapsed ? 'collapsed' : String(s0).length + 'chars') : 'none')
        + ' aaSel=' + (state.aaCustomSel ? state.aaCustomSel.length : 0));
    } catch (e0) { /* ignore */ }
    // AA 圈选：直接作用于圈选到的文字
    if (styleAaHits(prop, value)) {
      try {
        if (prop === 'color' && els.spColor) els.spColor.value = value;
        if (prop === 'background-color' && els.spBackColor) els.spBackColor.value = value;
      } catch (e1) { /* ignore */ }
      updateStylePanel();
      return;
    }
    let live = null;
    try {
      const s = doc ? doc.getSelection() : null;
      live = s && s.rangeCount > 0 && !s.isCollapsed ? s.getRangeAt(0) : null;
    } catch (e) { live = null; }
    // 点样式面板会让编辑区失焦，选区可能丢失：先用上次保存的选区恢复
    if (!live && savedRange && !savedRange.collapsed) {
      try { restoreSelection(); } catch (e2) { /* ignore */ }
    }
    // 颜色优先用浏览器命令：页面里原有颜色节点较多时，包一层 span 可能继承不生效
    if (live && (prop === 'color' || prop === 'background-color')) {
      try {
        try { focusEditor(); } catch (eF) { /* ignore */ }
        const ok = doc.execCommand(prop === 'color' ? 'foreColor' : 'hiliteColor', false, value);
        try { api.debugLog('[style] execCommand ' + prop + ' ok=' + ok); } catch (eL) { /* ignore */ }
        if (ok) {
          try {
            if (prop === 'color' && els.spColor) els.spColor.value = value;
            if (prop === 'background-color' && els.spBackColor) els.spBackColor.value = value;
          } catch (e2) { /* ignore */ }
          markDirty();
          flushHistory();
          updateStylePanel();
          return;
        }
      } catch (e3) { /* ignore */ }
    }
    let host = wrapSelectionStyle(prop, value);
    if (!host) host = wrapRangeInSlices(prop, value);
    if (host) {
      // 让面板立即反映新值（computed style 可能还是继承值）
      try {
        if (prop === 'color' && els.spColor) els.spColor.value = value;
        if (prop === 'background-color' && els.spBackColor) els.spBackColor.value = value;
      } catch (e3) { /* ignore */ }
      return;
    }
    const el = state.styleTarget;
    if (!el) {
      try { api.debugLog('[style] no target, value dropped'); } catch (e4) { /* ignore */ }
      return;
    }
    try {
      if (value === '' || value == null) el.style.removeProperty(prop);
      else el.style.setProperty(prop, value);
      try { api.debugLog('[style] applied to element <' + el.tagName.toLowerCase() + '>'); } catch (e5) { /* ignore */ }
    } catch (e) { /* ignore */ }
    markDirty();
  }

  // ------------------------------------------------------------ 注音（ruby）

  function currentSelection() {
    const doc = els.iframe.contentDocument;
    if (!doc) return null;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    return { doc: doc, sel: sel, range: sel.getRangeAt(0) };
  }

  function rubyAncestorOf(node) {
    let el = node;
    while (el && el.nodeType !== 1) el = el.parentElement || el.parentNode;
    return el && el.closest ? el.closest('ruby.ng-ruby') : null;
  }

  // 注音浮在基础文字正上方（absolute），不参与行高计算，避免撑开行距破坏 AA
  function restyleExistingRubies(doc) {
    if (!doc || !doc.querySelectorAll) return;
    for (const ruby of Array.from(doc.querySelectorAll('ruby.ng-ruby'))) {
      const rt = ruby.querySelector('rt');
      if (!rt) continue;
      let size = 14;
      let color = '#000000';
      let align = 'center';
      try {
        const cs = doc.defaultView.getComputedStyle(rt);
        size = parseInt(cs.fontSize, 10) || 15;
        color = rgbToHex(cs.color, '#000000');
        if (rt.style.textAlign) align = rt.style.textAlign;
      } catch (e) { /* ignore */ }
      styleRuby(ruby, size, color, align);
    }
  }
  function cleanupBrokenTermMarkers(doc) {
    if (!doc || !doc.querySelectorAll) return;
    for (const sp of Array.from(doc.querySelectorAll('span.ng-term'))) {
      if (!sp.parentNode) continue;
      if (!String(sp.textContent || '').trim()) { sp.remove(); continue; }
      if (sp.querySelector('br,div,p,dd,dt,li,table,tr,td,th,h1,h2,h3,h4,h5,h6,blockquote,pre')) {
        const p = sp.parentNode;
        while (sp.firstChild) p.insertBefore(sp.firstChild, sp);
        sp.remove();
      }
    }
  }
  function styleRuby(ruby, sizePx, color, align) {
    ruby.style.position = 'relative';
    const rt = ruby.querySelector('rt');
    if (rt) {
      const al = (align === 'left' || align === 'right') ? align : 'center';
      rt.style.position = 'absolute';
      rt.style.top = '-1.05em';
      rt.style.whiteSpace = 'nowrap';
      rt.style.textAlign = al;
      if (al === 'center') {
        rt.style.left = '50%';
        rt.style.right = 'auto';
        rt.style.transform = 'translateX(-50%)';
      } else if (al === 'left') {
        rt.style.left = '0';
        rt.style.right = 'auto';
        rt.style.transform = 'none';
      } else {
        rt.style.left = 'auto';
        rt.style.right = '0';
        rt.style.transform = 'none';
      }
      rt.style.fontSize = (Number(sizePx) || 15) + 'px';
      rt.style.lineHeight = '1';
      rt.style.whiteSpace = 'nowrap';
      rt.style.color = color || '#000000';
      rt.style.pointerEvents = 'none';
    }
  }

  function addRubyToSelection(text, sizePx, color, align) {
    const ctx = currentSelection();
    if (!ctx || ctx.range.collapsed) return null;
    const doc = ctx.doc;
    const ruby = doc.createElement('ruby');
    ruby.className = 'ng-ruby';
    try {
      const frag = ctx.range.extractContents();
      ruby.appendChild(frag);
    } catch (e) { return null; }
    const rt = doc.createElement('rt');
    rt.textContent = text;
    ruby.appendChild(rt);
    ctx.range.insertNode(ruby);
    styleRuby(ruby, sizePx, color, align);
    markDirty();
    return ruby;
  }

  function removeRuby(ruby) {
    const parent = ruby.parentNode;
    if (!parent) return;
    const rt = ruby.querySelector('rt');
    if (rt) rt.remove();
    while (ruby.firstChild) parent.insertBefore(ruby.firstChild, ruby);
    parent.removeChild(ruby);
    markDirty();
  }

  async function promptRuby() {
    const ctx = currentSelection();
    try { api.debugLog('[ruby] ctx=' + !!ctx + ' collapsed=' + (ctx ? ctx.range.collapsed : '-') + ' sel=' + (ctx ? String(ctx.range) : '')); } catch (eR0) { /* ignore */ }
    if (!ctx) { showToast('先在正文里选中要注音的文字'); return; }
    const ruby = rubyAncestorOf(ctx.range.startContainer);
    if (!ruby && ctx.range.collapsed) { showToast('先在正文里选中要注音的文字'); return; }
    const current = ruby && ruby.querySelector('rt') ? ruby.querySelector('rt').textContent : '';
    let curSize = '';
    let curColor = '#000000';
    try {
      if (ruby && ruby.querySelector('rt')) {
        const rt0 = ruby.querySelector('rt');
        const cs = ruby.ownerDocument.defaultView.getComputedStyle(rt0);
        curSize = parseInt(cs.fontSize, 10) || '';
        curColor = rgbToHex(cs.color, '#000000');
      }
    } catch (e) { /* ignore */ }
    let curAlign = 'center';
    try {
      if (ruby) {
        const rtA = ruby.querySelector('rt');
        if (rtA && rtA.style && rtA.style.textAlign) curAlign = rtA.style.textAlign;
      }
    } catch (eA) { /* ignore */ }
    const values = await showModal({
      title: '注音',
      fields: [
        {
          name: 'anno',
          label: ruby ? '修改注音（留空则移除）' : '注音内容（浮在文字上方，不影响行距）',
          value: current,
          placeholder: '例如：かんじ'
        },
        {
          name: 'size',
          label: '注音字号（像素）',
          type: 'number',
          value: String(curSize || 15),
          min: 6,
          max: 40
        },
        {
          name: 'align',
          label: '注音对齐',
          type: 'select',
          value: curAlign,
          options: [
            { value: 'center', label: '居中（默认）' },
            { value: 'left', label: '左对齐' },
            { value: 'right', label: '右对齐' }
          ]
        },
        {
          name: 'color',
          label: '注音颜色',
          type: 'color',
          value: curColor
        }
      ],
      okText: ruby ? '更新' : '加上注音'
    });
    if (!values) return;
    const anno = String(values.anno || '').trim();
    const size = parseInt(values.size, 10) || 15;
    const color = String(values.color || '#000000');
    const align = String(values.align || 'center');
    if (ruby) {
      if (!anno) { removeRuby(ruby); showToast('已移除注音'); return; }
      let rt = ruby.querySelector('rt');
      if (!rt) { rt = ruby.ownerDocument.createElement('rt'); ruby.appendChild(rt); }
      rt.textContent = anno;
      styleRuby(ruby, size, color, align);
      markDirty();
      showToast('注音已更新');
      return;
    }
    if (!anno) return;
    if (addRubyToSelection(anno, size, color, align)) showToast('已加注音');
    else showToast('加注音失败：选区跨了多个元素，请缩小范围');
  }

  function bindStylePanel() {
    // 点样式面板前先记住编辑区选区（颜色选择器等操作会让编辑区失焦）
    els.stylePanel.addEventListener('mousedown', () => {
      try {
        const doc = els.iframe.contentDocument;
        const s = doc && doc.getSelection ? doc.getSelection() : null;
        if (s && s.rangeCount > 0 && !s.isCollapsed) savedRange = s.getRangeAt(0).cloneRange();
      } catch (e) { /* ignore */ }
      try { updateStylePanel(); } catch (e2) { /* ignore */ }
    }, true);
    if (!els.stylePanel) return;
    els.spClose.addEventListener('click', () => toggleStylePanel(false));

    // 标题栏拖动：可浮动；靠近左右边缘自动吸附为侧边栏
    let panelDrag = null;
    const header = els.stylePanel.querySelector('.sp-header');
    const onPanelDragMove = (e) => {
      if (!panelDrag) return;
      const dx = e.clientX - panelDrag.x;
      const dy = e.clientY - panelDrag.y;
      if (!panelDrag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      panelDrag.moved = true;
      const maxL = Math.max(0, (window.innerWidth || 0) - panelDrag.w);
      const maxT = Math.max(0, (window.innerHeight || 0) - panelDrag.h);
      const left = Math.min(Math.max(0, panelDrag.left + dx), maxL);
      const top = Math.min(Math.max(0, panelDrag.top + dy), maxT);
      floatPanelAt(left, top, panelDrag.w, panelDrag.h);
    };
    const onPanelDragEnd = () => {
      document.removeEventListener('mousemove', onPanelDragMove);
      if (!panelDrag) return;
      const moved = panelDrag.moved;
      panelDrag = null;
      if (!moved) return;
      const rect = els.stylePanel.getBoundingClientRect();
      if (rect.left <= 48) applyPanelLayout('left');
      else if (window.innerWidth - rect.right <= 48) applyPanelLayout('right');
      else {
        state.panelFloatLeft = Math.round(rect.left);
        state.panelFloatTop = Math.round(rect.top);
      }
    };
    if (header) {
      header.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.target.closest('.sp-close')) return;
        const rect = els.stylePanel.getBoundingClientRect();
        panelDrag = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, w: rect.width, h: rect.height, moved: false };
        document.addEventListener('mousemove', onPanelDragMove);
        document.addEventListener('mouseup', onPanelDragEnd, { once: true });
        e.preventDefault();
      });
    }

    const clampPanelInside = () => {
      if (!els.stylePanel || state.panelDock !== 'float') return;
      const r = els.stylePanel.getBoundingClientRect();
      const maxL = Math.max(0, (window.innerWidth || 0) - r.width);
      const maxT = Math.max(0, (window.innerHeight || 0) - r.height);
      if (r.left > maxL) els.stylePanel.style.left = maxL + 'px';
      if (r.top > maxT) els.stylePanel.style.top = maxT + 'px';
      if (r.left < 0) els.stylePanel.style.left = '0px';
      if (r.top < 0) els.stylePanel.style.top = '0px';
    };
    window.addEventListener('resize', clampPanelInside);
    // 默认左侧停靠并显示
    applyPanelLayout(state.panelDock || 'left');
    toggleStylePanel(true);
    const bindText = (input, prop) => {
      if (!input) return;
      input.addEventListener('change', () => {
        applyStyleValue(prop, normalizeCssValue(prop, input.value));
        updateStylePanel();
      });
    };
    if (els.spLoadStyle) els.spLoadStyle.addEventListener('click', loadStyleFromSelection);
    if (els.spApplyAllStyles) els.spApplyAllStyles.addEventListener('click', applyAllTextStyles);
    bindText(els.spFontSize, 'font-size');
    bindText(els.spLineHeight, 'line-height');
    const bindBox = (input, prop) => {
      if (!input) return;
      input.addEventListener('change', () => applyBoxToSelection(prop, input.value));
      input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); applyBoxToSelection(prop, input.value); } });
    };
    bindBox(els.spWidth, 'width');
    bindBox(els.spMargin, 'margin');
    bindBox(els.spPadding, 'padding');
    bindText(els.spRadius, 'border-radius');
    if (els.spBorderWidth) {
      els.spBorderWidth.addEventListener('change', () => applyBorderToSelection());
      els.spBorderWidth.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); applyBorderToSelection(); } });
    }
    els.spColor.addEventListener('input', () => applyStyleValue('color', els.spColor.value));
    els.spColor.addEventListener('change', () => applyStyleValue('color', els.spColor.value));
    if (els.spColorApply) els.spColorApply.addEventListener('click', () => applyStyleValue('color', els.spColor.value));
    els.spBackColor.addEventListener('input', () => applyStyleValue('background-color', els.spBackColor.value));
    els.spBackColor.addEventListener('change', () => applyStyleValue('background-color', els.spBackColor.value));
    if (els.spBackColorApply) els.spBackColorApply.addEventListener('click', () => applyStyleValue('background-color', els.spBackColor.value));
    els.spBorderColor.addEventListener('input', () => applyBorderToSelection());
    if (els.spBorderColorApply) els.spBorderColorApply.addEventListener('click', () => applyBorderToSelection());
    if (els.spBorderApply) els.spBorderApply.addEventListener('click', () => applyBorderToSelection());
    if (els.spFontApply) els.spFontApply.addEventListener('click', () => applyStyleValue('font-family', els.spFontFamily.value));
    els.spFontFamily.addEventListener('change', () => applyStyleValue('font-family', els.spFontFamily.value));
    els.spTextAlign.addEventListener('change', () => applyStyleValue('text-align', els.spTextAlign.value));
    els.spBorderStyle.addEventListener('change', () => applyBorderToSelection());
    els.spClass.addEventListener('change', () => {
      const el = state.styleTarget;
      if (!el) return;
      const v = els.spClass.value.trim();
      if (v) el.setAttribute('class', v); else el.removeAttribute('class');
      markDirty();
    });
    els.spClearInline.addEventListener('click', () => {
      const el = state.styleTarget;
      if (!el) return;
      el.removeAttribute('style');
      markDirty();
      updateStylePanel();
    });
  }

  // ------------------------------------------------------------ 样式表标签页

  function switchStyleTab(tab) {
    if (!els.spProps || !els.spCss) return;
    const isProps = tab === 'props';
    const isBox = tab === 'box';
    const isCss = tab === 'css';
    els.spProps.classList.toggle('hidden', !isProps);
    if (els.spBox) els.spBox.classList.toggle('hidden', !isBox);
    els.spCss.classList.toggle('hidden', !isCss);
    if (els.spTabProps) els.spTabProps.classList.toggle('active', isProps);
    if (els.spTabBox) els.spTabBox.classList.toggle('active', isBox);
    if (els.spTabCss) els.spTabCss.classList.toggle('active', isCss);
    if (isCss) els.spCssText.value = getDocumentStyles();
  }

  function getDocumentStyles() {
    const doc = els.iframe.contentDocument;
    if (!doc) return '';
    const styles = Array.from(doc.querySelectorAll('style')).filter((s) => !s.hasAttribute('data-ng'));
    return styles.map((s) => s.textContent).join('\n\n');
  }

  function applyDocumentStyles(css) {
    const doc = els.iframe.contentDocument;
    if (!doc) return false;
    let styles = Array.from(doc.querySelectorAll('style')).filter((s) => !s.hasAttribute('data-ng'));
    if (!styles.length) {
      const st = doc.createElement('style');
      (doc.head || doc.documentElement).appendChild(st);
      styles = [st];
    }
    styles[0].textContent = css;
    for (let i = 1; i < styles.length; i++) styles[i].remove();
    markDirty();
    return true;
  }

  function bindStyleTabs() {
    if (!els.spTabProps) return;
    els.spTabProps.addEventListener('click', () => switchStyleTab('props'));
    els.spTabCss.addEventListener('click', () => switchStyleTab('css'));
    if (els.spTabBox) els.spTabBox.addEventListener('click', () => switchStyleTab('box'));
    els.spCssApply.addEventListener('click', () => {
      applyDocumentStyles(els.spCssText.value);
      showToast('样式表已应用');
    });
  }

  // ------------------------------------------------------------ 表格右键菜单

  function showContextMenu(clientX, clientY, items) {
    const menu = els.contextMenu;
    if (!menu) return;
    menu.innerHTML = '';
    for (const item of items) {
      if (item === '-') {
        const sep = document.createElement('div');
        sep.className = 'cm-sep';
        menu.appendChild(sep);
        continue;
      }
      const btn = document.createElement('button');
      btn.textContent = item.label;
      if (item.disabled) {
        btn.disabled = true;
        btn.style.opacity = '0.45';
      } else {
        btn.addEventListener('click', () => { hideContextMenu(); item.action(); });
      }
      menu.appendChild(btn);
    }
    menu.classList.remove('hidden');
    menu.style.left = Math.max(4, Math.min(clientX, window.innerWidth - 230)) + 'px';
    menu.style.top = Math.max(4, Math.min(clientY, window.innerHeight - menu.offsetHeight - 10)) + 'px';
  }

  function hideContextMenu() {
    if (els.contextMenu) els.contextMenu.classList.add('hidden');
  }

  function tableInsertRow(cell, where) {
    const row = cell.parentElement;
    const newRow = row.cloneNode(true);
    Array.from(newRow.cells).forEach((c) => { c.innerHTML = '<br>'; });
    if (where < 0) row.parentNode.insertBefore(newRow, row);
    else row.parentNode.insertBefore(newRow, row.nextSibling);
    markDirty();
  }

  function tableInsertCol(cell, where) {
    const table = cell.closest('table');
    const idx = cell.cellIndex;
    Array.from(table.rows).forEach((row) => {
      const refCell = row.cells[idx];
      const tag = refCell && refCell.tagName.toLowerCase() === 'th' ? 'th' : 'td';
      const c = row.ownerDocument.createElement(tag);
      c.innerHTML = '<br>';
      if (refCell) {
        if (where < 0) row.insertBefore(c, refCell);
        else row.insertBefore(c, refCell.nextSibling);
      } else {
        row.appendChild(c);
      }
    });
    markDirty();
  }

  function tableDeleteRow(cell) {
    const row = cell.parentElement;
    const table = row.closest('table');
    row.remove();
    if (table && !table.querySelector('tr')) table.remove();
    markDirty();
  }

  function tableDeleteCol(cell) {
    const table = cell.closest('table');
    const idx = cell.cellIndex;
    Array.from(table.rows).forEach((row) => {
      if (row.cells[idx]) row.cells[idx].remove();
    });
    markDirty();
  }

  function sanitizePastedHtml(html) {
    return String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<meta[\s\S]*?>/gi, '')
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  function insertNodesAtSelection(nodes) {
    const doc = els.iframe.contentDocument;
    if (!doc) return false;
    try { focusEditor(); } catch (e) { /* ignore */ }
    const sel = doc.getSelection();
    let range = null;
    if (sel && sel.rangeCount > 0) range = sel.getRangeAt(0);
    if (!range && state.ctxCaretRange) {
      range = state.ctxCaretRange;
      try { sel.removeAllRanges(); sel.addRange(range); } catch (eSel) { /* ignore */ }
    }
    if (!range) return false;
    let last = null;
    try {
      range.deleteContents();
      const frag = doc.createDocumentFragment();
      for (const n of nodes) { frag.appendChild(n); last = n; }
      range.insertNode(frag);
      if (last) {
        const after = doc.createRange();
        after.setStartAfter(last);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }
    } catch (e2) {
      try { api.debugLog('[paste] insert failed: ' + ((e2 && e2.message) || e2)); } catch (e3) { /* ignore */ }
      return false;
    }
    return true;
  }

  // AA 模式粘贴：跨行圈选=按行替换；单行=替换选中/插入到当前圈选文字，不产生 <br>
  function aaPasteText(cb) {
    const doc = els.iframe.contentDocument;
    if (!doc) return false;
    let text = String((cb && cb.text) || '').replace(/\r\n?/g, '\n');
    if (!text) return false;
    if (state.aaCustomSel && state.aaCustomSel.length) {
      const entries = state.aaCustomSel.filter((en) => en.hit && en.hit.isConnected);
      if (!entries.length) return false;
      const before = entries.map((en) => String(en.hit.textContent || ''));
      const lines = text.split('\n');
      entries.forEach((en, i) => { en.hit.textContent = i < lines.length ? lines[i] : ''; });
      aaPushUndo({ hits: entries.map((en) => en.hit), before: before, after: entries.map((en) => String(en.hit.textContent || '')) });
      aaClearCustomSelection();
      markDirty();
      flushHistory();
      showToast('已粘贴到选中的 ' + entries.length + ' 行');
      return true;
    }
    let hit = null;
    try {
      const sel = doc.getSelection();
      const r = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      const node = r ? r.startContainer : null;
      const el = node && (node.nodeType === 1 ? node : node.parentElement);
      hit = el && el.closest ? el.closest('.ng-aa-hit') : null;
    } catch (e) { hit = null; }
    if (!hit) hit = state.aaLastHit;
    if (!hit || !hit.isConnected) { showToast('请先点击一处 AA 文字再粘贴'); return false; }
    const before = String(hit.textContent || '');
    const oneLine = text.replace(/\n+/g, ' ');
    try {
      const sel = doc.getSelection();
      const r = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      if (r && hit.contains(r.startContainer) && hit.contains(r.endContainer)) {
        r.deleteContents();
        r.insertNode(doc.createTextNode(oneLine));
      } else {
        hit.textContent = oneLine;
      }
    } catch (e2) { hit.textContent = oneLine; }
    aaPushUndo({ hits: [hit], before: [before], after: [String(hit.textContent || '')] });
    try {
      const sel = doc.getSelection();
      const rr = doc.createRange();
      rr.selectNodeContents(hit);
      rr.collapse(false);
      sel.removeAllRanges();
      sel.addRange(rr);
    } catch (e3) { /* ignore */ }
    markDirty();
    flushHistory();
    showToast('已粘贴');
    return true;
  }

  async function pasteFromClipboard(plain) {
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    let cb = { text: '', html: '' };
    try { cb = await api.readClipboard(); } catch (e) {
      try { api.debugLog('[paste] readClipboard error: ' + ((e && e.message) || e)); } catch (e2) { /* ignore */ }
    }
    let text = (cb && cb.text) || '';
    if (!text && !(cb && cb.html)) {
      try { text = (await navigator.clipboard.readText()) || ''; } catch (eNc) { /* ignore */ }
    }
    try { api.debugLog('[paste] plain=' + plain + ' textLen=' + text.length + ' htmlLen=' + String((cb && cb.html) || '').length); } catch (e3) { /* ignore */ }
    if (state.aaMode) {
      if (!text && cb && cb.html) {
        try {
          const box = els.iframe.contentDocument.createElement('div');
          box.innerHTML = cb.html;
          text = box.textContent || '';
        } catch (eH) { text = ''; }
      }
      if (aaPasteText({ text: text })) return;
      return;
    }
    let nodes = [];
    if (!plain && cb && cb.html) {
      const box = doc.createElement('div');
      box.innerHTML = sanitizePastedHtml(cb.html);
      nodes = Array.from(box.childNodes);
    }
    if (!nodes.length) {
      if (!text) { return; }
      // 纯文本：把 \r\n / \r / \n 统一成 \n 再转 <br>，并去掉末尾多余空行
      let norm = String(text).replace(/\r\n?/g, '\n');
      const parts = norm.split('\n');
      while (parts.length > 1 && parts[parts.length - 1] === '') parts.pop();
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) nodes.push(doc.createElement('br'));
        if (parts[i]) nodes.push(doc.createTextNode(parts[i]));
      }
    }
    flushHistory();
    const ok = insertNodesAtSelection(nodes);
    try { api.debugLog('[paste] inserted=' + ok + ' nodes=' + nodes.length); } catch (e4) { /* ignore */ }
    if (ok) { markDirty(); flushHistory(); }
  }

  function ctxHasSelection() {
    const doc = els.iframe.contentDocument;
    if (!doc) return false;
    if (state.aaCustomSel && state.aaCustomSel.length) return true;
    const sel = doc.getSelection();
    return !!sel && !sel.isCollapsed && String(sel).length > 0;
  }

  function ctxCopy() {
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    try { focusEditor(); } catch (e) { /* ignore */ }
    doc.execCommand('copy');
  }

  function ctxCut() {
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    try { focusEditor(); } catch (e) { /* ignore */ }
    flushHistory();
    doc.execCommand('cut');
    markDirty();
    flushHistory();
  }

  function ctxSelectAll() {
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    try { focusEditor(); } catch (e) { /* ignore */ }
    if (state.aaMode) {
      const hit = doc.querySelector('.ng-aa-hit');
      if (hit) {
        const sel = doc.getSelection();
        sel.removeAllRanges();
        const r = doc.createRange();
        r.selectNodeContents(hit);
        sel.addRange(r);
        return;
      }
    }
    doc.execCommand('selectAll');
  }

  function onFrameContextMenu(e) {
    e.preventDefault();
    hideContextMenu();
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    if (state.shotMode) {
      const line = e.target && e.target.closest ? e.target.closest('.ng-shot-line') : null;
      const idx = line ? parseInt(line.getAttribute('data-shot-index'), 10) : -1;
      const items = [];
      if (idx >= 0) items.push({ label: '删除这条分割线', action: () => removeShotLineAt(idx) });
      if (idx < 0) items.push({ label: '（在红线上右键可删除该分割线）', disabled: true, action: () => {} });
      items.push('-', { label: '退出分割截图', action: () => setShotMode(false) });
      const rect = els.iframe.getBoundingClientRect();
      showContextMenu(rect.left + e.clientX, rect.top + e.clientY, items);
      return;
    }
    try {
      const cr = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(e.clientX, e.clientY) : null;
      state.ctxCaretRange = cr ? cr.cloneRange() : null;
    } catch (eCaret) { state.ctxCaretRange = null; }
    const cell = e.target && e.target.closest ? e.target.closest('td,th') : null;
    const table = e.target && e.target.closest ? e.target.closest('table') : null;
    const hasSel = ctxHasSelection();
    const items = [
      { label: '撤销    Ctrl+Z', action: () => editorUndo() },
      { label: '重做    Ctrl+Y', action: () => editorRedo() },
      '-',
      { label: '剪切    Ctrl+X', action: ctxCut, disabled: !hasSel },
      { label: '复制    Ctrl+C', action: ctxCopy, disabled: !hasSel },
      { label: '粘贴    Ctrl+V', action: () => pasteFromClipboard(false) },
      { label: '无格式粘贴    Ctrl+Shift+V', action: () => pasteFromClipboard(true) },
      '-',
      { label: '全选    Ctrl+A', action: ctxSelectAll }
    ];
    if (hasSel) items.push('-', { label: '加注音…', action: () => promptRuby() });
    if (state.aaMode) {
      const aaHit = e.target && e.target.closest ? e.target.closest('.ng-aa-hit') : null;
      if (aaHit) {
        items.push('-', { label: '忽略此圈选（以后不再识别）', action: () => {
          aaIgnoreAdd(aaHit.textContent || '');
          try { highlightAllAa().catch(() => {}); } catch (e) { /* ignore */ }
          showToast('已忽略此行，可在「翻译工具 → 校对」里清除');
        } });
      }
    }
    if (cell && table) {
      items.push('-',
        { label: '在上面插入一行', action: () => tableInsertRow(cell, -1) },
        { label: '在下面插入一行', action: () => tableInsertRow(cell, 1) },
        { label: '在左边插入一列', action: () => tableInsertCol(cell, -1) },
        { label: '在右边插入一列', action: () => tableInsertCol(cell, 1) },
        '-',
        { label: '删除当前行', action: () => tableDeleteRow(cell) },
        { label: '删除当前列', action: () => tableDeleteCol(cell) },
        '-',
        { label: '删除整个表格', action: () => { table.remove(); markDirty(); } });
    }
    const rect = els.iframe.getBoundingClientRect();
    showContextMenu(rect.left + e.clientX, rect.top + e.clientY, items);
  }

  function bindContextMenu() {
    document.addEventListener('mousedown', (e) => {
      if (els.contextMenu && !els.contextMenu.contains(e.target)) hideContextMenu();
    });
    window.addEventListener('blur', hideContextMenu);
  }

  // ------------------------------------------------------------ 查找替换

  const findState = { matches: [], index: -1, query: '', caseSensitive: false };

  function findDoc() {
    return state.mode === 'wysiwyg' ? els.iframe.contentDocument : null;
  }

  function findCollect(query, caseSensitive) {
    const doc = findDoc();
    const out = [];
    if (!doc || !doc.body || !query) return out;
    const NF = doc.defaultView.NodeFilter;
    const allowed = new Set();
    const walker = doc.createTreeWalker(doc.body, NF.SHOW_TEXT, {
      acceptNode(node) {
        const el = node.parentElement;
        if (!el) return NF.FILTER_REJECT;
        const tag = el.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NF.FILTER_REJECT;
        if (el.closest('[data-ng]')) return NF.FILTER_REJECT;
        if (el.closest('.ng-shot-line, .ng-shot-vline')) return NF.FILTER_REJECT;
        if (!node.nodeValue) return NF.FILTER_REJECT;
        return NF.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) allowed.add(n);
    const BLOCK = /^(P|DIV|DD|DT|LI|TD|TH|H1|H2|H3|H4|H5|H6|BLOCKQUOTE|PRE|SECTION|ARTICLE|MAIN|HEADER|FOOTER|TR|UL|OL|DL|TABLE|BODY)$/;
    const tokens = [];
    let buf = '';
    const walk = (el) => {
      for (const ch of Array.from(el.childNodes || [])) {
        if (ch.nodeType === 3) {
          if (!allowed.has(ch)) continue;
          const t = ch.nodeValue || '';
          if (!t) continue;
          tokens.push({ node: ch, start: buf.length, end: buf.length + t.length });
          buf += t;
        } else if (ch.nodeType === 1) {
          const tag = ch.tagName;
          if (tag === 'BR') { buf += '\n'; continue; }
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
          if (ch.hasAttribute && ch.hasAttribute('data-ng')) continue;
          if (ch.classList && (ch.classList.contains('ng-shot-line') || ch.classList.contains('ng-shot-vline'))) continue;
          const isBlock = BLOCK.test(tag);
          if (isBlock) buf += '\n';
          walk(ch);
          if (isBlock) buf += '\n';
        }
      }
    };
    walk(doc.body);
    if (!tokens.length) return out;
    const hay = caseSensitive ? buf : buf.toLowerCase();
    const needle = caseSensitive ? query : query.toLowerCase();
    const qlen = query.length;
    const startAt = (pos) => {
      for (const t of tokens) {
        if (pos >= t.start && pos < t.end) return { node: t.node, offset: pos - t.start };
      }
      return null;
    };
    const endAt = (pos) => {
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (pos > t.start && pos <= t.end) return { node: t.node, offset: pos - t.start };
      }
      return null;
    };
    let from = 0;
    while (from < hay.length) {
      const idx = hay.indexOf(needle, from);
      if (idx < 0) break;
      const st = startAt(idx);
      const en = endAt(idx + qlen);
      if (st && en) {
        const single = st.node === en.node;
        out.push({
          node: st.node,
          start: st.offset,
          end: single ? en.offset : ((st.node.nodeValue || '').length),
          startNode: st.node,
          startOffset: st.offset,
          endNode: en.node,
          endOffset: en.offset
        });
      }
      from = idx + Math.max(1, qlen);
    }
    return out;
  }

  function findStatus(msg) {
    if (els.findStatus) els.findStatus.textContent = msg || '';
  }

  function findUpdateCounts() {
    const q = els.findText ? els.findText.value : '';
    const cs = !!(els.findCase && els.findCase.checked);
    if (!q) { findState.matches = []; findState.index = -1; findStatus(''); return; }
    findState.query = q;
    findState.caseSensitive = cs;
    findState.matches = findCollect(q, cs);
    if (!findState.matches.length) { findState.index = -1; findStatus('无匹配'); }
    else {
      if (findState.index >= findState.matches.length) findState.index = 0;
      findStatus(findState.index >= 0 ? ('第 ' + (findState.index + 1) + ' / ' + findState.matches.length + ' 个') : (findState.matches.length + ' 个匹配'));
    }
  }

  function findSelectCurrent() {
    const m = findState.matches[findState.index];
    if (!m) { findStatus('无匹配'); return; }
    const doc = findDoc();
    if (!doc) return;
    const sn = m.startNode || m.node;
    const en = m.endNode || m.node;
    if (!sn.isConnected || !en.isConnected) { findUpdateCounts(); return; }
    const r = doc.createRange();
    try { r.setStart(sn, m.startOffset != null ? m.startOffset : m.start); r.setEnd(en, m.endOffset != null ? m.endOffset : m.end); } catch (e) { return; }
    try { focusEditor(); } catch (e2) { /* ignore */ }
    const sel = doc.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(r);
    const el = sn.parentElement;
    if (el) {
      const rect = el.getBoundingClientRect();
      const vh = doc.defaultView.innerHeight || 0;
      if (rect.top < 0 || rect.bottom > vh) {
        try { el.scrollIntoView({ block: 'center' }); } catch (e3) { try { el.scrollIntoView(); } catch (e4) { /* ignore */ } }
      }
    }
    findStatus('第 ' + (findState.index + 1) + ' / ' + findState.matches.length + ' 个');
  }

  function findGo(forward) {
    if (state.mode === 'source') { findStatus('源代码模式暂不支持，按 F4 切回所见即所得'); return; }
    const q = els.findText.value;
    if (!q) { findUpdateCounts(); return; }
    const cs = !!(els.findCase && els.findCase.checked);
    if (q !== findState.query || cs !== findState.caseSensitive) {
      findState.matches = findCollect(q, cs);
      findState.query = q;
      findState.caseSensitive = cs;
      findState.index = -1;
    }
    if (!findState.matches.length) { findStatus('无匹配'); return; }
    const n = findState.matches.length;
    findState.index = ((findState.index + (forward ? 1 : -1)) % n + n) % n;
    findSelectCurrent();
  }

  function findReplaceOne() {
    if (state.mode === 'source') { findStatus('源代码模式暂不支持'); return; }
    const m = findState.matches[findState.index];
    const sn = m && (m.startNode || m.node);
    const en = m && (m.endNode || m.node);
    if (!m || !sn || !sn.isConnected || !en || !en.isConnected) { findGo(true); return; }
    const rep = els.replaceText ? els.replaceText.value : '';
    try {
      const doc = findDoc();
      const r = doc.createRange();
      r.setStart(sn, m.startOffset != null ? m.startOffset : m.start);
      r.setEnd(en, m.endOffset != null ? m.endOffset : m.end);
      r.deleteContents();
      if (rep) r.insertNode(doc.createTextNode(rep));
    } catch (eR) { findStatus('替换失败'); return; }
    markDirty();
    flushHistory();
    const q = els.findText.value;
    const cs = !!(els.findCase && els.findCase.checked);
    showToast('已替换 1 处');
    findState.matches = findCollect(q, cs);
    if (!findState.matches.length) { findState.index = -1; findStatus('已替换，无更多匹配'); return; }
    if (findState.index >= findState.matches.length) findState.index = findState.matches.length - 1;
    findSelectCurrent();
  }

  function findReplaceAll() {
    if (state.mode === 'source') { findStatus('源代码模式暂不支持'); return; }
    const q = els.findText.value;
    if (!q) { findStatus('请先输入查找内容'); return; }
    const cs = !!(els.findCase && els.findCase.checked);
    const matches = findCollect(q, cs);
    if (!matches.length) { findStatus('无匹配'); showToast('未找到匹配内容'); return; }
    const rep = els.replaceText ? els.replaceText.value : '';
    const doc = findDoc();
    let count = 0;
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i];
      const sn = m.startNode || m.node;
      const en = m.endNode || m.node;
      if (!sn || !sn.isConnected || !en || !en.isConnected) continue;
      try {
        const r = doc.createRange();
        r.setStart(sn, m.startOffset != null ? m.startOffset : m.start);
        r.setEnd(en, m.endOffset != null ? m.endOffset : m.end);
        r.deleteContents();
        if (rep) r.insertNode(doc.createTextNode(rep));
        count++;
      } catch (eA) { /* skip */ }
    }
    markDirty();
    flushHistory();
    findState.matches = [];
    findState.index = -1;
    findStatus('已替换 ' + count + ' 处');
    showToast('全部替换完成：共替换 ' + count + ' 处');
  }

  function showFindBar() {
    if (!els.findBar) return;
    try {
      const doc = findDoc();
      const sel = doc && doc.getSelection();
      if (sel && !sel.isCollapsed && String(sel).length < 60 && els.findText && !els.findText.value) {
        els.findText.value = String(sel);
      }
    } catch (e) { /* ignore */ }
    if (els.findText) { els.findText.focus(); els.findText.select(); }
    findUpdateCounts();
  }

  function bindFindBar() {
    if (!els.findBar) return;
    if (els.findPrev) els.findPrev.addEventListener('click', () => findGo(false));
    if (els.findNext) els.findNext.addEventListener('click', () => findGo(true));
    if (els.findReplaceOne) els.findReplaceOne.addEventListener('click', () => findReplaceOne());
    if (els.findReplaceAll) els.findReplaceAll.addEventListener('click', () => findReplaceAll());
    if (els.findText) {
      let findTimer = 0;
    els.findText.addEventListener('input', () => {
      findState.index = -1;
      clearTimeout(findTimer);
      findTimer = setTimeout(findUpdateCounts, 180);
    });
      els.findText.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); findGo(!ev.shiftKey); }
        else if (ev.key === 'Escape') { ev.preventDefault(); try { focusEditor(); } catch (e) { /* ignore */ } }
      });
    }
    if (els.replaceText) {
      els.replaceText.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') { ev.preventDefault(); try { focusEditor(); } catch (e) { /* ignore */ } }
      });
    }
    document.addEventListener('keydown', (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && String(ev.key).toLowerCase() === 'f') {
        ev.preventDefault();
        showFindBar();
      }
    });
  }
  // ------------------------------------------------------------ EPUB 导出

  function buildEpubPayload() {
    const doc = els.iframe.contentDocument;
    const clone = doc.documentElement.cloneNode(true);
    clone.querySelectorAll('.ng-aa-hit').forEach((el) => {
      const p = el.parentNode;
      if (!p) return;
      while (el.firstChild) p.insertBefore(el.firstChild, el);
      p.removeChild(el);
    });
    clone.querySelectorAll('[data-ng]').forEach((el) => el.remove());
    clone.querySelectorAll('script').forEach((el) => el.remove());
    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    const xhtml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
    const title = (doc.title || '').trim() || '未命名文档';
    return { title, xhtml };
  }

  async function exportEpub() {
    const payload = buildEpubPayload();
    const res = await api.exportEpub(payload.title, payload.xhtml);
    if (res) showToast('已导出 EPUB：' + res.filePath);
  }

  async function exportEpubTest() {
    const payload = buildEpubPayload();
    return api.testExportEpub(payload.title, payload.xhtml);
  }

  // ------------------------------------------------------------ AA 分割截图

  let shotDrag = null;

  function shotDoc() {
    return els.iframe.contentDocument;
  }

  function applyShotZoom(z) {
    state.shotZoom = z || 1;
    const iframe = els.iframe;
    const area = els.pageArea;
    if (state.shotZoom === 1) {
      iframe.style.transform = '';
      iframe.style.transformOrigin = '';
      iframe.style.width = '';
      iframe.style.height = '';
      if (area) area.style.overflow = '';
    } else {
      iframe.style.transformOrigin = 'top left';
      iframe.style.transform = 'scale(' + state.shotZoom + ')';
      iframe.style.width = (100 / state.shotZoom) + '%';
      iframe.style.height = (100 / state.shotZoom) + '%';
      if (area) area.style.overflow = 'hidden';
    }
    if (els.shotZoom) els.shotZoom.value = String(state.shotZoom);
    if (els.shotZoomLabel) els.shotZoomLabel.textContent = Math.round(state.shotZoom * 100) + '%';
  }

  function zoomShotByWheel(ev) {
    if (!state.shotMode) return;
    const step = ev.deltaY > 0 ? -0.1 : 0.1;
    const z = Math.max(0.3, Math.min(2, Math.round((state.shotZoom + step) * 100) / 100));
    applyShotZoom(z);
  }

  function shotBodyLeftX() {
    const doc = shotDoc();
    if (!doc || !doc.body) return 0;
    const win = els.iframe.contentWindow;
    return doc.body.getBoundingClientRect().left + (win.scrollX || 0);
  }

  function shotBodyTopY() {
    const doc = shotDoc();
    if (!doc || !doc.body) return 0;
    const win = els.iframe.contentWindow;
    return doc.body.getBoundingClientRect().top + (win.scrollY || 0);
  }

  function shotContentHeight() {
    const doc = shotDoc();
    if (!doc) return 0;
    return Math.max((doc.body && doc.body.scrollHeight) || 0, doc.documentElement.scrollHeight || 0, els.iframe.clientHeight || 0);
  }

  function removeShotLines() {
    const doc = shotDoc();
    if (!doc) return;
    const lines = doc.querySelectorAll('.ng-shot-line, .ng-shot-vline');
    for (const el of Array.from(lines)) el.remove();
  }

  function renderShotLines() {
    const doc = shotDoc();
    if (!doc || !doc.body) return;
    removeShotLines();
    doc.body.classList.add('ng-shot-on');
    const bodyTop = shotBodyTopY();
    const frag = doc.createDocumentFragment();
    const bodyLeft0 = shotBodyLeftX();
    const hLeft = Math.round(state.shotX[0] - bodyLeft0);
    const hWidth = Math.max(0, Math.round(state.shotX[1] - state.shotX[0]));
    state.shotLines.forEach((y, i) => {
      const line = doc.createElement('div');
      line.className = 'ng-shot-line';
      line.setAttribute('data-shot-index', String(i));
      line.style.top = Math.round(y - bodyTop) + 'px';
      line.style.left = hLeft + 'px';
      line.style.right = 'auto';
      line.style.width = hWidth + 'px';
      line.title = '右键可删除这条分割线';
      frag.appendChild(line);
    });
    const bodyLeft = shotBodyLeftX();
    [0, 1].forEach((k) => {
      const v = doc.createElement('div');
      v.className = 'ng-shot-vline';
      v.setAttribute('data-shot-vindex', String(k));
      v.style.left = Math.round(state.shotX[k] - bodyLeft) + 'px';
      frag.appendChild(v);
    });
    doc.body.appendChild(frag);
  }

  function removeShotLineAt(idx) {
    if (!state.shotMode) return;
    const n = state.shotLines.length;
    if (idx <= 0 || idx >= n - 1) { showToast('首尾两条分割线不能删除'); return; }
    if (n <= 2) return;
    state.shotLines.splice(idx, 1);
    renderShotLines();
    try { applyShotZoom(state.shotZoom || 1); } catch (e) { /* ignore */ }
    showToast('已删除一条分割线');
  }

  function setShotMode(on) {
    if (on && state.mode === 'source') { showToast('请先切回所见即所得视图'); return; }
    state.shotMode = !!on;
    const doc = shotDoc();
    if (state.shotMode) {
      if (state.aaMode) setAaMode(false);
      if (doc) { try { doc.designMode = 'off'; } catch (e) { /* ignore */ } }
      const h = shotContentHeight();
      const vh = Math.round(els.iframe.clientHeight) || 600;
      const lines = [0];
      for (let y = vh; y < h - 10; y += vh) lines.push(y);
      lines.push(h);
      state.shotLines = lines;
      const docW = Math.max((doc && doc.body && doc.body.scrollWidth) || 0, els.iframe.clientWidth || 0);
      const defRight = 1000;
      state.shotX = [0, defRight];
      void docW;
      renderShotLines();
      applyShotZoom(1);
      if (els.shotBar) els.shotBar.classList.remove('hidden');
      if (els.toggleShot) els.toggleShot.classList.add('on');
      showToast('分割截图：横向红线定上下分段，左右竖线定宽度，拖好后点「开始截图」');
    } else {
      removeShotLines();
      if (doc) {
        if (doc.body) doc.body.classList.remove('ng-shot-on');
        if (doc.body) doc.body.classList.remove('ng-shot-capturing');
        try { doc.designMode = state.aaMode ? 'off' : 'on'; } catch (e) { /* ignore */ }
      }
      applyShotZoom(1);
      state.shotLines = [];
      if (els.shotBar) els.shotBar.classList.add('hidden');
      if (els.toggleShot) els.toggleShot.classList.remove('on');
    }
  }

  function onShotMouseDown(ev) {
    if (!state.shotMode) return;
    const vline = ev.target && ev.target.closest ? ev.target.closest('.ng-shot-vline') : null;
    if (vline) {
      ev.preventDefault();
      const vi = parseInt(vline.getAttribute('data-shot-vindex'), 10);
      shotDrag = { type: 'v', index: vi, startPageX: ev.pageX, startX: state.shotX[vi] };
      vline.style.borderLeftColor = '#b71c1c';
      return;
    }
    const line = ev.target && ev.target.closest ? ev.target.closest('.ng-shot-line') : null;
    if (!line) return;
    ev.preventDefault();
    const idx = parseInt(line.getAttribute('data-shot-index'), 10);
    shotDrag = { type: 'h', index: idx, startPageY: ev.pageY, startTop: state.shotLines[idx] };
    line.style.borderTopColor = '#b71c1c';
  }

  function onShotMouseMove(ev) {
    if (!state.shotMode || !shotDrag) return;
    if ((ev.buttons & 1) === 0) { shotDrag = null; return; }
    const doc = shotDoc();
    if (!doc) return;
    if (shotDrag.type === 'v') {
      const docW = Math.max((doc.body && doc.body.scrollWidth) || 0, els.iframe.clientWidth || 0);
      const idx = shotDrag.index;
      const deltaX = ev.pageX - shotDrag.startPageX;
      let x = Math.round(shotDrag.startX + deltaX);
      const minGap = 20;
      if (idx === 0) x = Math.max(0, Math.min(state.shotX[1] - minGap, x));
      else x = Math.min(docW, Math.max(state.shotX[0] + minGap, x));
      state.shotX[idx] = x;
      const bodyLeft = shotBodyLeftX();
      const vline = doc.querySelector('.ng-shot-vline[data-shot-vindex="' + idx + '"]');
      if (vline) vline.style.left = Math.round(x - bodyLeft) + 'px';
      const hLeft = Math.round(state.shotX[0] - bodyLeft);
      const hWidth = Math.max(0, Math.round(state.shotX[1] - state.shotX[0]));
      for (const hl of Array.from(doc.querySelectorAll('.ng-shot-line'))) {
        hl.style.left = hLeft + 'px';
        hl.style.right = 'auto';
        hl.style.width = hWidth + 'px';
      }
      return;
    }
    const delta = ev.pageY - shotDrag.startPageY;
    const idx = shotDrag.index;
    const maxH = shotContentHeight();
    const prev = idx > 0 ? state.shotLines[idx - 1] + 2 : 0;
    const next = idx < state.shotLines.length - 1 ? state.shotLines[idx + 1] - 2 : maxH;
    let y = Math.round(shotDrag.startTop + delta);
    y = Math.max(prev, Math.min(next, Math.min(maxH, Math.max(0, y))));
    state.shotLines[idx] = y;
    const line = doc.querySelector('.ng-shot-line[data-shot-index="' + idx + '"]');
    if (line) line.style.top = Math.round(y - shotBodyTopY()) + 'px';
  }

  function onShotMouseUp() {
    if (!shotDrag) return;
    shotDrag = null;
    renderShotLines();
  }

  function addShotLine() {
    if (!state.shotMode) return;
    const win = els.iframe.contentWindow;
    const y = Math.round((win.scrollY || 0) + (els.iframe.clientHeight || 600) / 2);
    const h = shotContentHeight();
    const arr = state.shotLines.slice();
    arr.push(Math.max(1, Math.min(h - 1, y)));
    arr.sort((a, b) => a - b);
    state.shotLines = arr;
    renderShotLines();
  }

  async function equalSplitShot() {
    if (!state.shotMode) return;
    const values = await showModal({
      title: '自动等分',
      fields: [{ name: 'n', label: '分成几段', type: 'number', value: '4', min: 2, max: 200 }],
      okText: '等分'
    });
    if (!values) return;
    const n = Math.max(2, Math.min(200, parseInt(values.n, 10) || 4));
    const h = shotContentHeight();
    const lines = [];
    for (let i = 0; i <= n; i++) lines.push(Math.round((h * i) / n));
    state.shotLines = lines;
    renderShotLines();
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function runShotCapture() {
    if (!state.shotMode) return;
    let dir = null;
    try {
      dir = await api.pickShotDir();
    } catch (e0) {
      showToast('选择保存文件夹失败：' + ((e0 && e0.message) || e0));
      return;
    }
    if (!dir) return;
    try { api.debugLog('[shot] dir=' + dir); } catch (e) { /* ignore */ }
    const doc = shotDoc();
    if (!doc) return;
    let lines = state.shotLines.slice().sort((a, b) => a - b);
    // 页面可能在等分后继续加载（字体/图片），重测高度，末尾变高就延长最后一段
    try {
      const freshH = shotContentHeight();
      if (lines.length >= 2 && freshH > lines[lines.length - 1] + 2) {
        lines[lines.length - 1] = freshH;
      }
    } catch (eH) { /* ignore */ }
    const rect = els.iframe.getBoundingClientRect();
    try {
      api.debugLog('[shot] rect=' + Math.round(rect.left) + ',' + Math.round(rect.top) + ' ' + Math.round(rect.width) + 'x' + Math.round(rect.height)
        + ' shotX=' + state.shotX.join(',') + ' zoom=' + state.shotZoom + ' lines=' + state.shotLines.length);
    } catch (e) { /* ignore */ }
    const dpr = window.devicePixelRatio || 1;
    const leftX = Math.round(state.shotX[0]);
    const rightX = Math.round(state.shotX[1]);
    const width = Math.max(1, rightX - leftX);
    const viewH = Math.round(rect.height);
    const win = els.iframe.contentWindow;
    const oldScroll = win.scrollY || 0;
    const oldZoom = state.shotZoom;
    applyShotZoom(1);
    await new Promise((r) => setTimeout(r, 250));
    els.shotBar.classList.add('hidden');
    doc.body.classList.add('ng-shot-capturing');
    let idx = 0;
    let failed = false;
    let fatal = null;
    let savedPath = null;
    try {
      for (let i = 0; i < lines.length - 1; i++) {
        const y1 = Math.round(lines[i]);
        const y2 = Math.round(lines[i + 1]);
        if (y2 - y1 < 2) continue;
        idx++;
        try {
          api.debugLog('[shot] segment ' + idx + ' y=' + y1 + '..' + y2 + ' width=' + width);
        } catch (e) { /* ignore */ }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round((y2 - y1) * dpr));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        let pos = y1;
        while (pos < y2) {
          win.scrollTo(0, pos);
          await new Promise((r) => setTimeout(r, 160));
          const capH = Math.min(viewH, y2 - pos);
          // scrollTo 在接近底部时会被钳制，实际滚动位置可能小于 pos；
          // 用实际 scrollY 计算目标内容在视口内的偏移，避免最后一段截错/丢页尾
          const actualScrollY = Math.round(win.scrollY || win.pageYOffset || 0);
          const offsetY = Math.max(0, pos - actualScrollY);
          const shot = await api.captureRect({ x: Math.round(rect.left) + leftX - Math.round(win.scrollX || 0), y: Math.round(rect.top) + offsetY, width: width, height: capH });
          if (!shot || shot.error || !shot.dataUrl) {
            try { api.debugLog('[shot] capture failed: ' + JSON.stringify(shot && shot.error ? shot.error : shot)); } catch (e) { /* ignore */ }
            failed = true;
            break;
          }
          try { api.debugLog('[shot] captured h=' + capH + ' offset=' + offsetY + ' scroll=' + actualScrollY + ' urlLen=' + String(shot.dataUrl).length); } catch (e) { /* ignore */ }
          const img = await loadImageElement(shot.dataUrl);
          ctx.drawImage(img, 0, 0, img.width, img.height, 0, Math.round((pos - y1) * dpr), Math.round(width * dpr), Math.round(capH * dpr));
          pos += capH;
        }
        if (failed) break;
        const name = 'aa_shot_' + String(idx).padStart(2, '0') + '.png';
        try {
          const saved = await api.savePng({ dir: dir, name: name, dataUrl: canvas.toDataURL('image/png') });
          savedPath = saved || savedPath;
          api.debugLog('[shot] saved ' + name + ' => ' + saved);
        } catch (eSave) {
          api.debugLog('[shot] save error: ' + ((eSave && eSave.message) || eSave));
          failed = true;
          break;
        }
      }
    } catch (eFatal) {
      fatal = eFatal;
      try { api.debugLog('[shot] fatal: ' + ((eFatal && eFatal.stack) || eFatal)); } catch (e) { /* ignore */ }
    } finally {
      win.scrollTo(0, oldScroll);
      doc.body.classList.remove('ng-shot-capturing');
      applyShotZoom(oldZoom);
      if (els.shotBar) els.shotBar.classList.remove('hidden');
    }
    if (fatal) showToast('截图失败：' + ((fatal && fatal.message) || fatal));
    else if (failed) showToast('截图失败，请检查窗口是否被遮挡（详见 .userdata/aa-debug.log）');
    else {
      let where = dir;
      if (savedPath) { const m = String(savedPath).match(/^(.*)[\\/][^\\/]*$/); if (m) where = m[1]; }
      try { api.debugLog('[shot] done ' + idx + ' => ' + where); } catch (e) { /* ignore */ }
      const res = await showModal({
        title: '截图完成',
        okText: '打开文件夹',
        cancelText: '关闭',
        html: '<div style="line-height:1.8;font-size:13px;word-break:break-all">'
          + '<p style="margin:0 0 10px">已导出 <b>' + idx + '</b> 张图片。</p>'
          + '<p style="margin:0 0 6px"><b>保存位置：</b></p>'
          + '<p style="margin:0;padding:8px 10px;background:#f5f6f8;border:1px solid #e5e7eb;border-radius:6px;font-family:Consolas,monospace">'
          + String(where).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>'
          + '</div>'
      });
      if (res && api.openShotDir) api.openShotDir(where);
    }
  }

  function bindShotBar() {
    if (!els.shotBar) return;
    if (els.shotZoom) els.shotZoom.addEventListener('change', () => applyShotZoom(parseFloat(els.shotZoom.value) || 1));
    els.shotAdd.addEventListener('click', addShotLine);
    els.shotEqual.addEventListener('click', equalSplitShot);
    els.shotClear.addEventListener('click', () => { state.shotLines = [0, shotContentHeight()]; renderShotLines(); });
    els.shotRun.addEventListener('click', runShotCapture);
    els.shotExit.addEventListener('click', () => setShotMode(false));
  }
  // ------------------------------------------------------------ 命令

  function execCommand(command, value) {
    const doc = els.iframe.contentDocument;
    if (!doc) return false;
    try { els.iframe.contentWindow.focus(); } catch (e) { /* ignore */ }
    try {
      if (!doc.hasFocus() && savedRange) restoreSelection();
      ensureEditorSelection();
    } catch (e) { /* ignore */ }
    let ok = false;
    try {
      ok = doc.execCommand(command, false, value == null ? null : value);
    } catch (e) {
      console.warn('execCommand 失败:', command, e);
    }
    markDirty();
    updateToolbarState();
    return ok;
  }

  // 没有选区时把光标放到正文末尾，保证 insertHTML / 插入类命令总有落点
  function ensureEditorSelection() {
    const doc = els.iframe.contentDocument;
    if (!doc || !doc.body) return false;
    const sel = doc.getSelection ? doc.getSelection() : null;
    if (sel && sel.rangeCount > 0) return true;
    if (savedRange) { restoreSelection(); return true; }
    try {
      const range = doc.createRange();
      range.selectNodeContents(doc.body);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
      return true;
    } catch (e) {
      return false;
    }
  }

  function setBlockFormat(tag) {
    // Chromium 对 'h1' 和 '<h1>' 都能接受，双保险
    let ok = execCommand('formatBlock', '<' + tag + '>');
    if (!ok) ok = execCommand('formatBlock', tag);
    return ok;
  }

  function updateToolbarState() {
    // 默认不自动载入格式：B/I/U/S、列表、对齐按钮不再随光标位置自动高亮。
    // 需要读取当前格式时，用样式面板里的「载入格式」按钮。
  }

  // ------------------------------------------------------------ 源代码视图

  function initCodeMirror() {
    state.cm = CodeMirror.fromTextArea(els.source, {
      mode: 'htmlmixed',
      lineNumbers: true,
      lineWrapping: true,
      indentUnit: 2,
      tabSize: 2,
      viewportMargin: Infinity
    });
    state.cm.on('change', () => {
      if (state.mode === 'source') markDirty();
    });
  }

  let lastSourceToggleAt = 0;
  function toggleSource() {
    const now = Date.now();
    if (now - lastSourceToggleAt < 250) return;
    lastSourceToggleAt = now;
    try { api.debugLog('[src] click mode=' + state.mode + ' file=' + (state.filePath || '') + ' title=' + (els.iframe.contentDocument ? els.iframe.contentDocument.title : '')); } catch (eS0) { /* ignore */ }
    if (state.mode === 'wysiwyg') {
      try {
        const picked = htmlWithCaretMarker();
        const html = picked.html;
        // 先切换可见区域，再初始化 CodeMirror：在隐藏容器里初始化会得到 0 高度、显示空白
        state.mode = 'source';
        els.pageArea.classList.add('hidden');
        els.sourceArea.classList.remove('hidden');
        if (!state.cm) initCodeMirror();
        state.cm.setValue(html);
        if (picked.index >= 0) {
          try {
            state.cm.setCursor(state.cm.posFromIndex(picked.index));
            state.cm.scrollIntoView(state.cm.getCursor(), 80);
          } catch (ePos) { /* ignore */ }
        }
        els.toggleSource.classList.add('on');
        els.toggleSource.textContent = '源代码';
        els.toggleSource.title = '当前是源代码视图，点击返回所见即所得 (F4)';
        updateStatus();
        const refreshCm = () => {
          try {
            const el = els.sourceArea.getBoundingClientRect();
            state.cm.setSize('100%', (el.height > 40 ? el.height - 2 : 400) + 'px');
            state.cm.refresh();
            state.cm.focus();
            try { api.debugLog('[src] refresh pageDisplay=' + getComputedStyle(els.pageArea).display + ' srcH=' + els.sourceArea.clientHeight + ' cmH=' + state.cm.getWrapperElement().offsetHeight); } catch (eL) { /* ignore */ }
          } catch (eR) { /* ignore */ }
        };
        requestAnimationFrame(refreshCm);
        setTimeout(refreshCm, 80);
        setTimeout(refreshCm, 300);
        try {
          api.debugLog('[src] switched htmlLen=' + html.length + ' pageDisplay=' + getComputedStyle(els.pageArea).display + ' srcDisplay=' + getComputedStyle(els.sourceArea).display + ' cmH=' + (state.cm.getWrapperElement().offsetHeight));
        } catch (eS1) { /* ignore */ }
      } catch (eT) {
        try { api.debugLog('[src] error: ' + ((eT && eT.stack) || eT)); } catch (eS2) { /* ignore */ }
        showToast('切换到源代码失败：' + ((eT && eT.message) || eT));
      }
    } else {
      try {
        let html = state.cm.getValue();
        try {
          const cur = state.cm.getCursor();
          let idx = state.cm.indexFromPos(cur);
          idx = safeHtmlInsertIndex(html, idx);
          const id = '__NG_CARET_' + Date.now() + '_' + Math.random().toString(36).slice(2) + '__';
          html = html.slice(0, idx) + '<!--' + id + '-->' + html.slice(idx);
          state.pendingCaretMarker = id;
        } catch (eCur) { state.pendingCaretMarker = null; }
        loadDocument(html, state.baseHref);
        try { api.debugLog('[src] back to wysiwyg, htmlLen=' + html.length); } catch (eS3) { /* ignore */ }
      } catch (eB) {
        try { api.debugLog('[src] back error: ' + ((eB && eB.stack) || eB)); } catch (eS4) { /* ignore */ }
        showToast('切换回所见即所得失败：' + ((eB && eB.message) || eB));
      }
    }
  }

  // ------------------------------------------------------------ 模态框

  function showModal({ title, fields = [], okText = '确定', html = null }) {
    return new Promise((resolve) => {
      els.modalTitle.textContent = title;
      els.modalBody.innerHTML = html || '';
      const inputs = {};
      fields.forEach((f) => {
        const label = document.createElement('label');
        label.textContent = f.label;
        let input;
        if (f.type === 'select') {
          input = document.createElement('select');
          for (const opt of (f.options || [])) {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.label;
            input.appendChild(o);
          }
        } else {
          input = document.createElement('input');
          input.type = f.type || 'text';
          if (f.placeholder) input.placeholder = f.placeholder;
          if (f.min != null) input.min = f.min;
          if (f.max != null) input.max = f.max;
        }
        if (f.value != null) input.value = f.value;
        label.appendChild(input);
        els.modalBody.appendChild(label);
        inputs[f.name] = input;
      });
      els.modalOk.textContent = okText;

      const cleanup = () => {
        els.modalBackdrop.classList.add('hidden');
        els.modalOk.removeEventListener('click', onOk);
        els.modalCancel.removeEventListener('click', onCancel);
        els.modalBackdrop.removeEventListener('mousedown', onBackdrop);
        document.removeEventListener('keydown', onKey, true);
      };
      const onOk = () => {
        const values = {};
        for (const k of Object.keys(inputs)) values[k] = inputs[k].value;
        cleanup();
        resolve(values);
      };
      const onCancel = () => { cleanup(); resolve(null); };
      const onBackdrop = (e) => { if (e.target === els.modalBackdrop) onCancel(); };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
        else if (e.key === 'Enter') { e.preventDefault(); onOk(); }
      };

      els.modalOk.addEventListener('click', onOk);
      els.modalCancel.addEventListener('click', onCancel);
      els.modalBackdrop.addEventListener('mousedown', onBackdrop);
      document.addEventListener('keydown', onKey, true);
      els.modalBackdrop.classList.remove('hidden');

      const first = Object.values(inputs)[0];
      if (first) setTimeout(() => { first.focus(); first.select(); }, 20);
    });
  }

  // ------------------------------------------------------------ 文件操作

  async function newDocument() {
    state.filePath = null;
    state.sourceUrl = null;
    loadDocument(NEW_DOC, null);
    state.dirty = false;
    updateTitle();
  }

  async function openDocument() {
    const res = await api.openFile();
    if (!res) return;
    state.filePath = res.filePath;
    state.sourceUrl = null;
    loadDocument(res.content, res.baseHref);
    markClean();
  }

  async function openUrl() {
    const values = await showModal({
      title: '打开网址',
      fields: [
        { name: 'url', label: '网址（http / https）', placeholder: 'https://example.com' },
        { name: 'proxy', label: '代理（可选，例如 http://127.0.0.1:10809）', placeholder: '留空则用系统代理' }
      ],
      okText: '打开'
    });
    if (!values || !values.url.trim()) return;
    showToast('正在抓取页面…');
    const res = await api.fetchUrl(values.url.trim(), (values.proxy || '').trim());
    if (!res || res.error) {
      const msg = String((res && res.error) || '未知错误').replace(/</g, '&lt;');
      await showModal({ title: '打开失败', okText: '知道了', html: '<div style="line-height:1.8">' + msg + '</div>' });
      return;
    }
    state.filePath = null;
    state.sourceUrl = res.url;
    loadDocument(res.content, res.url);
    markClean();
    showToast('已打开：' + res.url);
  }

  async function saveDocument(saveAs) {
    const content = state.mode === 'source' && state.cm ? state.cm.getValue() : getDocumentHtml();
    const res = await api.saveFile(content, !!saveAs);
    if (!res) return;
    state.filePath = res.filePath;
    state.sourceUrl = null;
    markClean();
    try { api.autosaveClear(); } catch (eA) { /* ignore */ }
  }

  async function openPath(filePath) {
    try {
      const res = await api.readFile(filePath);
      if (!res) return;
      state.filePath = res.filePath;
      state.sourceUrl = null;
        loadDocument(res.content, res.baseHref);
      markClean();
    } catch (e) {
      showToast('打开失败：' + filePath);
    }
  }

  // ------------------------------------------------------------ 插入

  async function insertLink() {
    const values = await showModal({
      title: '插入链接',
      fields: [
        { name: 'url', label: '链接地址', placeholder: 'https://example.com' },
        { name: 'text', label: '显示文字（留空则用选中文字）', placeholder: '' }
      ],
      okText: '插入'
    });
    if (!values || !values.url) return;
    const url = values.url.trim();
    if (!url) return;

    const doc = els.iframe.contentDocument;
    const sel = doc && doc.getSelection ? doc.getSelection() : null;
    const hasSelection = sel && !sel.isCollapsed && String(sel).length > 0;

    if (hasSelection) {
      execCommand('createLink', url);
    } else {
      const text = (values.text || url).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const href = url.replace(/"/g, '&quot;');
      insertHtmlAtCaret('<a href="' + href + '">' + (values.text ? text : url) + '</a>');
    }
  }

  async function insertImage() {
    const dataUrl = await api.pickImage();
    if (!dataUrl) return;
    insertHtmlAtCaret('<img src="' + dataUrl + '" alt="">');
  }

  async function insertTable() {
    const values = await showModal({
      title: '插入表格',
      fields: [
        { name: 'rows', label: '行数', type: 'number', value: '3', min: 1, max: 50 },
        { name: 'cols', label: '列数', type: 'number', value: '3', min: 1, max: 20 }
      ],
      okText: '插入'
    });
    if (!values) return;
    const rows = Math.max(1, Math.min(50, parseInt(values.rows, 10) || 1));
    const cols = Math.max(1, Math.min(20, parseInt(values.cols, 10) || 1));
    let html = '<table border="1" style="border-collapse:collapse">';
    for (let r = 0; r < rows; r++) {
      html += '<tr>';
      for (let c = 0; c < cols; c++) {
        html += r === 0 ? '<th>&nbsp;</th>' : '<td>&nbsp;</td>';
      }
      html += '</tr>';
    }
    html += '</table><p><br></p>';
    insertBlockHtml(html);
  }


  // ------------------------------------------------------------ 提示条

  let toastTimer = null;
  function showToast(text) {
    let el = document.getElementById('ngToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ngToast';
      el.style.cssText = 'position:fixed;left:50%;bottom:46px;transform:translateX(-50%);background:rgba(30,30,28,.88);color:#fff;padding:8px 16px;border-radius:6px;font-size:13px;z-index:200;pointer-events:none;transition:opacity .2s';
      document.body.appendChild(el);
    }
    el.textContent = text;
    // 分割截图栏显示时，把提示抬到栏上方，避免被挡住
    try {
      const bar = document.getElementById('shotBar');
      if (bar && !bar.classList.contains('hidden')) {
        const r = bar.getBoundingClientRect();
        el.style.bottom = Math.max(46, Math.round(window.innerHeight - r.top + 10)) + 'px';
      } else {
        el.style.bottom = '46px';
      }
      el.style.zIndex = '900';
    } catch (eT) { /* ignore */ }
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 1600);
  }

  // ------------------------------------------------------------ 帮助

  async function showAbout() {
    let info = { name: 'NeoGriffon', version: '0.1.0', electron: '?', chromium: '?', node: '?' };
    try { info = await api.appInfo(); } catch (e) { /* ignore */ }
    await showModal({
      title: '关于 NeoGriffon',
      okText: '知道了',
      html: '<div style="line-height:1.85;font-size:13px;max-width:560px">'
        + '<p style="margin:0 0 8px"><b>NeoGriffon</b> — 现代内核的 BlueGriffon 式 HTML / AA 编辑器 · 版本 <b>1.31</b></p>'
        + '<p style="margin:0 0 8px;color:#666">渲染引擎：Chromium ' + info.chromium + '（Electron ' + info.electron + '）· Node ' + info.node + '</p>'
        + '<hr style="border:none;border-top:1px solid #e5e7eb;margin:10px 0">'
        + '<p style="margin:0 0 6px"><b>与 BlueGriffon 的关系</b></p>'
        + '<p style="margin:0 0 10px;color:#555">本程序的界面与使用方式参考 BlueGriffon（由 Daniel Glazman 发起的开源 HTML 编辑器项目，Gecko 内核），'
        + '但代码为独立重写，<b>不包含 BlueGriffon 源码</b>，与原作者及 Disruptive Innovations 没有隶属或背书关系。</p>'
        + '<p style="margin:0 0 6px"><b>AA 库的数据来源</b></p>'
        + '<p style="margin:0 0 10px;color:#555">AA 库数据来自「やる夫スレ用MLT収集所」v32.0（经 AAHub 分发的まとめZIP）：完整数据约 1.5 万个 MLT 文件、120 万条 AA；'
        + 'AA 库为外置完整版（约 657MB：14984 个组、120.9 万条 AA、153 万条识别签名，另含库模板匹配索引）。'
        + '这些 AA 由日本 AA 社区匿名创作与整理，没有明确的授权协议，仅供研究与个人使用，请遵守 AA 社区的复用惯例。</p>'
        + '<p style="margin:0 0 6px"><b>开源许可</b></p>'
        + '<p style="margin:0 0 10px;color:#555">本项目以 <b>MPL-2.0</b> 许可发布（见 package.json）。'
        + '使用的第三方组件：Electron（MIT）、CodeMirror 5（MIT）、JSZip（MIT）。'
        + '字体使用系统自带的 MS PGothic 等，不随程序分发。</p>'
        + '<p style="margin:0;color:#888;font-size:12px">BlueGriffon 是其各自权利人的商标/名称，此处仅作来源说明。</p>'
        + '</div>'
    });
  }

  // ------------------------------------------------------------ AA 识别替换

  const aaReplaceState = { image: null };

  function aaReplaceStatus(msg) {
    if (els.aaReplaceStatus) els.aaReplaceStatus.textContent = msg || '';
  }

  function aaReplaceSetImage(dataUrl) {
    aaReplaceState.image = dataUrl || null;
    if (els.aaReplacePreviewWrap && els.aaReplacePreview) {
      if (dataUrl) {
        els.aaReplacePreview.src = dataUrl;
        els.aaReplacePreviewWrap.classList.remove('hidden');
        if (els.aaReplaceImgInfo) els.aaReplaceImgInfo.textContent = '已选择图片（将覆盖字符画区域）';
      } else {
        els.aaReplacePreview.removeAttribute('src');
        els.aaReplacePreviewWrap.classList.add('hidden');
        if (els.aaReplaceImgInfo) els.aaReplaceImgInfo.textContent = '未选择图片';
      }
    }
  }

  let aaReplaceCands = [];
  let aaReplaceIdx = -1;

  // 从页面块里估计“纯字符画”模板：找“2+ 空格 + 正文”的分界，取最小分界作为画宽
  function aaReplaceTemplateFromLines(lines) {
    let minTextStart = Infinity;
    for (const line of lines) {
      const re = /[\s\u3000]{2,}/g;
      let m = null;
      while ((m = re.exec(line)) !== null) {
        const after = line.slice(m.index + m[0].length);
        const compact = after.replace(/[\s\u3000]/g, '');
        if (!compact) continue;
        const kana = (compact.match(/[\u3041-\u309f\u30a0-\u30ff]/g) || []).length;
        const cjk = (compact.match(/[\u3400-\u9fff]/g) || []).length;
        if (kana + cjk >= 2 && m.index < minTextStart) minTextStart = m.index;
        break;
      }
    }
    const width = (minTextStart !== Infinity) ? minTextStart : 0;
    const out = lines.map((line) => {
      let s = width > 0 ? line.slice(0, width) : line;
      return s.replace(/[\s\u3000]+$/g, '');
    });
    while (out.length && out[out.length - 1] === '') out.pop();
    return out;
  }

  function aaReplaceCollect() {
    const doc = els.iframe.contentDocument;
    aaReplaceCands = [];
    aaReplaceIdx = -1;
    if (!doc) return;
    const blocks = findAaBlocksAll();
    const seen = new Set();
    for (const block of blocks) {
      const lines = aaReplaceBlockLines(block);
      if (lines.length < 2) continue;
      if (!(AA.isAaLikeBlock(lines) || aaLibBlockLooksArt(lines))) continue;
      const tpl = aaReplaceTemplateFromLines(lines);
      const compact = tpl.join('').replace(/[\s\u3000]/g, '');
      if (compact.length < 10) continue;
      const key = tpl.join('\n').replace(/\s+/g, ' ');
      if (seen.has(key)) continue;
      seen.add(key);
      aaReplaceCands.push({ block: block, template: tpl });
    }
    try { api.debugLog('[aa-replace] candidates=' + aaReplaceCands.length); } catch (e) { /* ignore */ }
  }

  function aaReplaceGoto(delta) {
    if (!aaReplaceCands.length) {
      aaReplaceStatus('页面里没有识别到 AA（请先打开带字符画的页面，或手动粘贴原AA）');
      if (els.aaReplaceNavInfo) els.aaReplaceNavInfo.textContent = '页面 AA：0 个';
      return;
    }
    const n = aaReplaceCands.length;
    aaReplaceIdx = ((aaReplaceIdx + delta) % n + n) % n;
    const c = aaReplaceCands[aaReplaceIdx];
    if (els.aaReplaceFrom) els.aaReplaceFrom.value = c.template.join('\n');
    if (els.aaReplaceNavInfo) {
      els.aaReplaceNavInfo.textContent = '页面 AA：第 ' + (aaReplaceIdx + 1) + ' / ' + n + ' 个（↑/↓ 切换）';
    }
    aaReplaceStatus('已载入页面第 ' + (aaReplaceIdx + 1) + ' 个 AA；按「确定」执行替换');
    try {
      const doc = els.iframe.contentDocument;
      for (const el of doc.querySelectorAll('.ng-aa-cand')) el.classList.remove('ng-aa-cand');
      c.block.classList.add('ng-aa-cand');
      c.block.scrollIntoView({ block: 'center' });
    } catch (e) { /* ignore */ }
  }

  function aaReplaceOpen() {
    if (!els.aaReplaceBackdrop) return;
    aaReplaceStatus('会扫描全文，按行匹配原 AA（忽略右侧追加的文字），并替换为替换内容。');
    els.aaReplaceBackdrop.classList.remove('hidden');
    aaReplaceCollect();
    if (aaReplaceCands.length) {
      if (!(els.aaReplaceFrom && els.aaReplaceFrom.value.trim())) aaReplaceGoto(0);
      else if (els.aaReplaceNavInfo) els.aaReplaceNavInfo.textContent = '页面 AA：' + aaReplaceCands.length + ' 个（↑/↓ 切换）';
    } else if (els.aaReplaceNavInfo) {
      els.aaReplaceNavInfo.textContent = '页面里没有识别到 AA，请手动粘贴';
    }
    if (els.aaReplaceFrom) { try { els.aaReplaceFrom.focus(); } catch (e) { /* ignore */ } }
  }

  function aaReplaceClose() {
    if (els.aaReplaceBackdrop) els.aaReplaceBackdrop.classList.add('hidden');
  }

  function aaReplaceTemplateLines(text) {
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    const out = lines.map((l) => l.replace(/[\s\u3000]+$/g, ''));
    while (out.length && out[out.length - 1] === '') out.pop();
    while (out.length && out[0] === '') out.shift();
    return out;
  }

  function aaReplaceCleanLine(line) {
    let s = String(line == null ? '' : line);
    s = s.replace(/\r/g, '');
    const nl = s.lastIndexOf('\n');
    if (nl >= 0) s = s.slice(nl + 1);
    return s.replace(/[\s\u3000]+$/g, '');
  }

  function aaReplaceBlockLines(block) {
    let lines = [];
    try { lines = AA.extractBlockLines(block); } catch (e) { return []; }
    return lines.map(aaReplaceCleanLine);
  }

  // 最小编辑距离（用于模糊匹配，字符串都不长）
  function aaReplaceLev(a, b) {
    const s = String(a);
    const t = String(b);
    const n = s.length;
    const m = t.length;
    if (!n) return m;
    if (!m) return n;
    let prev = new Array(m + 1);
    let cur = new Array(m + 1);
    for (let j = 0; j <= m; j++) prev[j] = j;
    for (let i = 1; i <= n; i++) {
      cur[0] = i;
      const ca = s.charCodeAt(i - 1);
      for (let j = 1; j <= m; j++) {
        const cost = ca === t.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev;
      prev = cur;
      cur = tmp;
    }
    return prev[m];
  }

  function aaReplaceLineMatches(cand, tpl, tolerance) {
    const t = String(tpl).replace(/[\s\u3000]+$/g, '');
    if (!t) return true;
    const c = String(cand).replace(/[\s\u3000]+$/g, '');
    if (c === t) return true;
    if (c.indexOf(t) === 0) return true; // 右侧追加了文字
    const cs = c.replace(/^[ \t\u3000]+/, '');
    const ts = t.replace(/^[ \t\u3000]+/, '');
    if (ts && cs.indexOf(ts) === 0) return true; // 忽略前导空白差异
    const tol = Math.max(0, Number(tolerance) || 0);
    if (!tol) return false;
    // 短行的允许差异按比例收紧，避免 5 个差异把短行匹配成任意内容
    const tolLine = Math.min(tol, Math.floor(t.length * 0.4));
    if (!tolLine) return false;
    // 模糊：允许插入/删除/替换，总差异 <= tolerance
    const tLen = t.length;
    const from = Math.max(0, tLen - tol);
    const to = Math.min(c.length, tLen + tol);
    let best = Infinity;
    for (let len = from; len <= to; len++) {
      const d = aaReplaceLev(c.slice(0, len), t);
      if (d < best) best = d;
      if (best === 0) break;
    }
    return best <= tolLine;
  }

  function aaReplaceFindRanges(lines, template, tolerance) {
    if (!template.length || !lines.length) return [];
    const ranges = [];
    for (let s = 0; s + template.length <= lines.length; s++) {
      let ok = true;
      for (let k = 0; k < template.length; k++) {
        if (template[k] === '') continue;
        if (!aaReplaceLineMatches(lines[s + k], template[k], tolerance)) { ok = false; break; }
      }
      if (ok) ranges.push({ start: s, end: s + template.length });
    }
    const merged = [];
    for (const r of ranges) {
      const prev = merged[merged.length - 1];
      if (prev && r.start <= prev.end) prev.end = Math.max(prev.end, r.end);
      else merged.push({ start: r.start, end: r.end });
    }
    return merged;
  }

  function aaReplaceEscapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function aaReplaceSetBlockLines(block, lines) {
    block.innerHTML = lines.map(aaReplaceEscapeHtml).join('<br>');
  }

  function aaReplaceMeasure(doc, block) {
    const win = doc.defaultView;
    const cs = win.getComputedStyle(block);
    const span = doc.createElement('span');
    span.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-family:' + cs.fontFamily
      + ';font-size:' + cs.fontSize + ';letter-spacing:' + (cs.letterSpacing || 'normal') + ';';
    span.textContent = '＿＿＿＿＿＿＿＿＿＿';
    block.appendChild(span);
    const w = span.getBoundingClientRect().width || (parseFloat(cs.fontSize) || 16) * 10;
    span.remove();
    let lineH = parseFloat(cs.lineHeight);
    if (!lineH || isNaN(lineH)) lineH = (parseFloat(cs.fontSize) || 16) * 1.2;
    let padTop = parseFloat(cs.paddingTop) || 0;
    return { charW: w / 10, lineH: lineH, padTop: padTop };
  }

  function aaReplaceOverlayImage(doc, block, range, template, imageUrl, fill) {
    const m = aaReplaceMeasure(doc, block);
    const firstTpl = template.filter((l) => l !== '')[0] || '';
    const indentStr = (firstTpl.match(/^[ \t\u3000]+/) || [''])[0];
    const indent = indentStr.length;
    let maxLen = 0;
    let minLen = Infinity;
    for (const l of template) {
      const len = l.length;
      if (len > maxLen) maxLen = len;
      if (l !== '' && len < minLen) minLen = len;
    }
    const artW = Math.max(1, maxLen - indent);
    const left = indent * m.charW;
    const top = m.padTop + range.start * m.lineH;
    const width = artW * m.charW;
    const height = (range.end - range.start) * m.lineH;
    const pos = doc.defaultView.getComputedStyle(block).position;
    if (pos === 'static' || !pos) block.style.position = 'relative';
    const img = doc.createElement('img');
    img.src = imageUrl;
    img.setAttribute('data-ng', 'aa-replace-img');
    img.style.cssText = 'position:absolute;pointer-events:none;z-index:2;left:' + left + 'px;top:' + top
      + 'px;width:' + width + 'px;height:' + height + 'px;object-fit:' + (fill ? 'fill' : 'contain') + ';';
    block.appendChild(img);
  }

  function aaReplaceRun() {
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    const template = aaReplaceTemplateLines(els.aaReplaceFrom ? els.aaReplaceFrom.value : '');
    if (!template.length) { aaReplaceStatus('请先粘贴原 AA 字符画'); return; }
    const tolEl = els.aaReplaceTolerance;
    const tolerance = tolEl ? Math.max(0, parseInt(tolEl.value, 10) || 0) : 5;
    const image = aaReplaceState.image;
    const toLines = aaReplaceTemplateLines(els.aaReplaceTo ? els.aaReplaceTo.value : '');
    if (!image && !toLines.length) { aaReplaceStatus('请填写替换 AA，或选择图片'); return; }
    if (state.aaMode) { try { unwrapAaHighlights(); } catch (e) { /* ignore */ } }
    const blocks = findAaBlocksAll();
    let matchedBlocks = 0;
    let matchedRanges = 0;
    flushHistory();
    for (const block of blocks) {
      const lines = aaReplaceBlockLines(block);
      if (!lines.length) continue;
      const ranges = aaReplaceFindRanges(lines, template, tolerance);
      if (!ranges.length) continue;
      matchedBlocks++;
      const newLines = lines.slice();
      for (let ri = ranges.length - 1; ri >= 0; ri--) {
        const r = ranges[ri];
        matchedRanges++;
        if (image) {
          for (let li = r.start; li < r.end; li++) {
            const tplLine = template[li - r.start] || '';
            const tplLen = tplLine.length;
            if (!tplLen) continue;
            const src = newLines[li];
            const cut = Math.min(tplLen, src.length);
            newLines[li] = ' '.repeat(cut) + src.slice(cut);
          }
        } else {
          newLines.splice(r.start, r.end - r.start, ...toLines);
        }
      }
      aaReplaceSetBlockLines(block, newLines);
      if (image) {
        for (let ri = ranges.length - 1; ri >= 0; ri--) {
          aaReplaceOverlayImage(doc, block, ranges[ri], template, image, els.aaReplaceFill && els.aaReplaceFill.checked);
        }
      }
    }
    markDirty();
    flushHistory();
    try {
      api.debugLog('[aa-replace] blocks=' + matchedBlocks + ' ranges=' + matchedRanges + ' tol=' + tolerance + ' image=' + (image ? 'yes' : 'no'));
    } catch (e) { /* ignore */ }
    if (!matchedBlocks) { aaReplaceStatus('没有找到匹配的原 AA'); return; }
    aaReplaceClose();
    showToast('AA 替换完成：' + matchedBlocks + ' 处（' + matchedRanges + ' 段）');
  }

  function bindAaReplace() {
    if (!els.aaReplaceBackdrop) return;
    if (els.aaReplaceCancel) els.aaReplaceCancel.addEventListener('click', aaReplaceClose);
    if (els.aaReplaceOk) els.aaReplaceOk.addEventListener('click', aaReplaceRun);
    if (els.aaReplacePrev) els.aaReplacePrev.addEventListener('click', () => aaReplaceGoto(-1));
    if (els.aaReplaceNext) els.aaReplaceNext.addEventListener('click', () => aaReplaceGoto(1));
    els.aaReplaceBackdrop.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
      const t = ev.target;
      if (t === els.aaReplaceTo) return; // 替换栏里保留光标移动
      if (t === els.aaReplaceFrom && !ev.ctrlKey) return; // 原AA栏内用 Ctrl+↑/↓
      ev.preventDefault();
      aaReplaceGoto(ev.key === 'ArrowDown' ? 1 : -1);
    });
    if (els.aaReplacePickImg) {
      els.aaReplacePickImg.addEventListener('click', async () => {
        try {
          const url = await api.pickImage();
          if (url) aaReplaceSetImage(url);
        } catch (e) { /* ignore */ }
      });
    }
    if (els.aaReplacePasteImg) {
      els.aaReplacePasteImg.addEventListener('click', async () => {
        try {
          const url = await api.readClipboardImage();
          if (url) aaReplaceSetImage(url);
          else aaReplaceStatus('剪贴板里没有图片');
        } catch (e) { /* ignore */ }
      });
    }
    if (els.aaReplaceClearImg) els.aaReplaceClearImg.addEventListener('click', () => aaReplaceSetImage(null));
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (els.aaReplaceBackdrop && !els.aaReplaceBackdrop.classList.contains('hidden')) aaReplaceClose();
    });
  }

  // ------------------------------------------------------------ 翻译工具（对照/术语/校对/总览）
  function aaHashText(t) {
    let h = 2166136261 >>> 0;
    const s = String(t).replace(/[\s\u3000]/g, '');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return (h >>> 0).toString(16);
  }
  function aaIgnoreRead() {
    try { return JSON.parse(localStorage.getItem('ng.aaIgnore') || '[]'); } catch (e) { return []; }
  }
  function aaIgnoreWrite(list) {
    try { localStorage.setItem('ng.aaIgnore', JSON.stringify(list)); } catch (e) { /* ignore */ }
  }
  function aaIgnoreAdd(text) {
    const key = aaHashText(text);
    const list = aaIgnoreRead();
    if (list.indexOf(key) < 0) { list.push(key); aaIgnoreWrite(list); }
  }
  function aaIgnoredText(text) {
    return aaIgnoreRead().indexOf(aaHashText(text)) >= 0;
  }

  // 未进入 AA 模式时：直接扫描页面，按识别规则得出 AA 文字（不修改 DOM）
  function transFindBlocks(root) {
    const stats = new WeakMap();
    const blocks = [];
    const stack = [{ node: root, phase: 0, textLen: 0 }];
    while (stack.length) {
      const it = stack[stack.length - 1];
      const el = it.node;
      if (it.phase === 0) {
        it.phase = 1;
        for (const ch of Array.from(el.childNodes || [])) if (ch.nodeType === 3) it.textLen += (ch.nodeValue || '').length;
        const kids = Array.from(el.children || []);
        for (let i = kids.length - 1; i >= 0; i--) {
          const ch = kids[i];
          if (ch.tagName === 'BR' || ch.tagName === 'SCRIPT' || ch.tagName === 'STYLE' || ch.tagName === 'NOSCRIPT' || ch.tagName === 'TEMPLATE') continue;
          stack.push({ node: ch, phase: 0, textLen: 0 });
        }
        continue;
      }
      stack.pop();
      let br = 0, textLen = it.textLen, childBlock = false;
      for (const ch of Array.from(el.children || [])) {
        if (ch.tagName === 'BR') { br++; continue; }
        const st = stats.get(ch);
        if (!st) continue;
        br += st.br; textLen += st.textLen;
        if (st.br >= 2) childBlock = true;
      }
      stats.set(el, { br: br, textLen: textLen });
      if (br >= 2 && textLen > 0 && !childBlock) blocks.push(el);
    }
    return blocks;
  }
  function transLineParts(block) {
    const lines = [];
    let cur = { text: '', parts: [] };
    const walk = (el) => {
      for (const ch of Array.from(el.childNodes || [])) {
        if (ch.nodeType === 3) {
          const v = ch.nodeValue || '';
          if (v) { cur.parts.push({ node: ch, start: cur.text.length, end: cur.text.length + v.length }); cur.text += v; }
        } else if (ch.nodeType === 1) {
          if (ch.tagName === 'BR') { lines.push(cur); cur = { text: '', parts: [] }; }
          else walk(ch);
        }
      }
    };
    walk(block);
    lines.push(cur);
    return lines;
  }
  function transHash(s) {
    let h = 2166136261 >>> 0;
    const str = String(s);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return (h >>> 0).toString(16);
  }
  let transStructCache = null;
  function transInvalidateStructure() { transStructCache = null; }
  function transScanStructure() {
    if (transStructCache) {
      let ok = true;
      for (const it of transStructCache) { if (!it.block || !it.block.isConnected) { ok = false; break; } }
      if (ok) return transStructCache;
    }
    const doc = els.iframe ? els.iframe.contentDocument : null;
    const core = window.NGAaCore;
    if (!doc || !doc.body || !core) return [];
    const out = [];
    for (const block of transFindBlocks(doc.body)) {
      let raw;
      try { raw = core.extractBlockLines(block); } catch (e) { continue; }
      if (!raw.length) continue;
      if (raw.filter((l) => l.indexOf('http') >= 0).length > raw.length * 0.3) continue;
      let aaLike = false;
      try { aaLike = core.isAaLikeBlock(raw); } catch (e) { aaLike = false; }
      if (!aaLike) continue;
      out.push({ block: block, lineCount: raw.length });
    }
    transStructCache = out;
    return out;
  }
  function transScanBlocks() {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    const core = window.NGAaCore;
    if (!doc || !doc.body || !core) return [];
    const blocks = [];
    for (const block of transFindBlocks(doc.body)) {
      let raw;
      try { raw = core.extractBlockLines(block); } catch (e) { continue; }
      if (!raw.length) continue;
      if (raw.filter((l) => l.indexOf('http') >= 0).length > raw.length * 0.3) continue;
      let aaLike = false;
      try { aaLike = core.isAaLikeBlock(raw); } catch (e) { aaLike = false; }
      if (!aaLike) continue;
      let runs = [];
      try { runs = core.detectRuns(raw, { relaxedPrefix: true }); } catch (e) { runs = []; }
      const lines = transLineParts(block);
      const entries = [];
      const artLines = raw.slice();
      const firstTextStart = new Map();
      for (const r of runs) {
        if (!firstTextStart.has(r.lineIndex) || r.start < firstTextStart.get(r.lineIndex)) firstTextStart.set(r.lineIndex, r.start);
      }
      for (const [li, st] of firstTextStart) { const ln = artLines[li]; if (typeof ln === 'string') artLines[li] = ln.slice(0, st); }
      for (const r of runs) {
        const line = lines[r.lineIndex];
        if (!line) continue;
        let pi = -1;
        for (let k = 0; k < line.parts.length; k++) { const p = line.parts[k]; if (r.start >= p.start && r.start < p.end) { pi = k; break; } }
        if (pi < 0) continue;
        const startPart = line.parts[pi];
        const startOffset = r.start - startPart.start;
        let remain = String(r.text).length;
        let endNode = startPart.node;
        let endOffset = startOffset + remain;
        if (endOffset > startPart.node.nodeValue.length) {
          endOffset = startPart.node.nodeValue.length;
          remain -= (endOffset - startOffset);
          let k = pi + 1;
          while (remain > 0 && k < line.parts.length) {
            const p = line.parts[k];
            const len = p.node.nodeValue.length;
            if (remain <= len) { endNode = p.node; endOffset = remain; remain = 0; }
            else { remain -= len; k++; }
          }
          if (remain > 0) continue;
        }
        entries.push({ text: String(r.text), node: startPart.node, offset: startOffset, endNode: endNode, endOffset: endOffset, block: block, lineIndex: r.lineIndex, startCol: r.start });
      }
      blocks.push({ block: block, key: transHash(artLines.join('\n')), entries: entries, lineCount: raw.length, rawLines: raw });
    }
    return blocks;
  }
  function transScanEntries() {
    const out = [];
    for (const b of transScanBlocks()) for (const e of b.entries) out.push(e);
    return out;
  }
  function buildAaRecord() {
    const blocks = transScanBlocks();
    return {
      v: 6,
      at: Date.now(),
      blocks: blocks.map((b) => ({ key: b.key, lineCount: b.lineCount, entries: b.entries.map((e) => ({ text: e.text, lineIndex: e.lineIndex, start: e.startCol })) }))
    };
  }
  function transRecordSig(rec) {
    if (!rec || !rec.blocks) return '';
    return rec.blocks.map((b) => b.key + ':' + b.texts.length).join('|');
  }
  function transCurrentSig(blocks) {
    return blocks.map((b) => b.key + ':' + b.entries.length).join('|');
  }
  function transEntryFromRecord(block, lineIndex, startCol, presetLines) {
    let lines = presetLines || null;
    if (!lines) { try { lines = transLineParts(block); } catch (e) { return null; } }
    const line = lines[lineIndex];
    if (!line || !line.parts.length) return null;
    const start = Math.max(0, Math.min(startCol || 0, line.text.length));
    let part = null;
    for (const p of line.parts) { if (start >= p.start && start < p.end) { part = p; break; } }
    if (!part) part = line.parts[line.parts.length - 1];
    const offset = Math.max(0, Math.min(part.node.nodeValue.length, start - part.start));
    const last = line.parts[line.parts.length - 1];
    const cur = line.text.slice(start).replace(/[\s\u3000]+$/, '');
    return { text: cur, node: part.node, offset: offset, endNode: last.node, endOffset: last.node.nodeValue.length, block: block, lineIndex: lineIndex, startCol: startCol };
  }
  function transPairs() {
    const rec = state.aaRecord;
    const structMode = !!(rec && rec.blocks && rec.blocks.length);
    const blocks = structMode ? transScanStructure() : transScanBlocks();
    const rows = [];
    let mismatch = false;
    if (rec && rec.blocks && rec.blocks.length) {
      for (let bi = 0; bi < blocks.length; bi++) { if (blocks[bi]) blocks[bi]._lines = null; }
      mismatch = rec.blocks.length !== blocks.length || rec.blocks.some((rb, i) => rb.lineCount != null && blocks[i] && rb.lineCount !== blocks[i].lineCount);
      if (mismatch) {
        try {
          const bad = rec.blocks.map((rb, i) => (rb.lineCount != null && blocks[i] && rb.lineCount !== blocks[i].lineCount) ? ('#' + i + ' ' + rb.lineCount + 'vs' + blocks[i].lineCount) : '').filter(Boolean).slice(0, 5);
          api.debugLog('[trans] mismatch rec=' + rec.blocks.length + ' cur=' + blocks.length + ' lines=' + bad.join(', '));
        } catch (eM) { /* ignore */ }
      }
      for (let bi = 0; bi < rec.blocks.length; bi++) {
        const rb = rec.blocks[bi];
        const cb = blocks[bi] || null;
        const items = rb.entries || (rb.texts ? rb.texts.map((t) => ({ text: t })) : []);
        for (const it of items) {
          let hit = null;
          let cur = '';
          if (cb && it.lineIndex != null) {
            if (!cb._lines) { try { cb._lines = transLineParts(cb.block); } catch (eL) { cb._lines = null; } }
            hit = transEntryFromRecord(cb.block, it.lineIndex, it.start || 0, cb._lines);
            if (hit) cur = hit.text;
          }
          rows.push({ orig: it.text, cur: cur, hit: hit, missing: !hit });
        }
      }
      for (let bi = rec.blocks.length; bi < blocks.length; bi++) {
        rows.push({ orig: '', cur: '（记录之后新增的 AA 块）', hit: null, extra: true });
      }
    } else {
      for (const b of blocks) for (const en of b.entries) rows.push({ orig: en.text, cur: en.text, hit: en });
    }
    state.aaRecordMismatch = mismatch;
    state.aaStats = {
      recordCount: rec && rec.blocks ? rec.blocks.reduce((n, b) => n + ((b.entries || b.texts || []).length), 0) : rows.length,
      currentCount: blocks.reduce((n, b) => n + ((b.entries && b.entries.length) || 0), 0)
    };
    return rows;
  }

  let transSel = new Set();
  let transLastIdx = -1;
  let transRefreshTimer = 0;
  let transRowsCache = [];

  function scheduleTransRefresh() {
    if (!els.transFloat || els.transFloat.classList.contains('hidden')) return;
    const active = els.transFloat.querySelector('.trans-tab.active');
    if (!active || active.getAttribute('data-tab') !== 'compare') return;
    clearTimeout(transRefreshTimer);
    const delay = transRowsCache.length > 300 ? 600 : 350;
    transRefreshTimer = setTimeout(() => {
      const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      try { renderTransCompare(); } catch (e) { /* ignore */ }
      const dt = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
      if (dt > 80) { try { api.debugLog('[perf] trans render ' + Math.round(dt) + 'ms rows=' + transRowsCache.length); } catch (eP) { /* ignore */ } }
    }, delay);
  }
  function transActivateTab(name) {
    if (!els.transFloat) return;
    for (const t of Array.from(els.transFloat.querySelectorAll('.trans-tab'))) t.classList.toggle('active', t.getAttribute('data-tab') === name);
    for (const pane of Array.from(els.transFloat.querySelectorAll('.trans-pane'))) pane.classList.add('hidden');
    const pane = els.transFloat.querySelector('#transPane' + name.charAt(0).toUpperCase() + name.slice(1));
    if (pane) pane.classList.remove('hidden');
    if (name === 'compare') renderTransCompare();
    if (name === 'terms') {
      renderTerms();
      try {
        const nTerms = termsRead().length;
        const nHits = nTerms ? termCollect().ranges.length : 0;
        if (els.transStatus) {
          els.transStatus.classList.remove('trans-warn');
          els.transStatus.textContent = nTerms ? ('术语 ' + nTerms + ' 条，全文命中 ' + nHits + ' 处') : '术语表为空';
        }
      } catch (eT) { /* ignore */ }
    }
    updateTransButtons();
  }

  function transText(h) {
    if (!h) return '';
    if (h.node) return String(h.text || '');
    return String(h.textContent || '');
  }
  function transSetText(h, val) {
    if (!h) return false;
    if (h.node) {
      try {
        const r = els.iframe.contentDocument.createRange();
        r.setStart(h.node, h.offset);
        const en = h.endNode || h.node;
        const eo = h.endOffset != null ? h.endOffset : Math.min(en.nodeValue.length, h.offset + String(h.text).length);
        r.setEnd(en, eo);
        r.deleteContents();
        r.insertNode(els.iframe.contentDocument.createTextNode(String(val)));
        return true;
      } catch (e) { return false; }
    }
    h.textContent = String(val);
    return true;
  }

  function transHits() {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    if (!doc) return [];
    const hits = Array.from(doc.querySelectorAll('.ng-aa-hit'));
    if (hits.length) return hits;
    return transScanEntries();
  }
  function transJump(hit) {
    try {
      const doc = els.iframe ? els.iframe.contentDocument : null;
      if (!doc) return;
      const win = doc.defaultView;
      if (!win) return;
      let rect = null;
      let targetEl = null;
      if (hit && hit.node) {
        const r = doc.createRange();
        r.setStart(hit.node, hit.offset || 0);
        const en = hit.endNode || hit.node;
        r.setEnd(en, hit.endOffset != null ? hit.endOffset : (en.nodeValue || '').length);
        rect = r.getBoundingClientRect();
        targetEl = hit.block || hit.node.parentElement;
      } else {
        const el = (hit && (hit.block || hit)) || null;
        if (!el) return;
        if (el.getBoundingClientRect) rect = el.getBoundingClientRect();
        targetEl = el;
      }
      if (!rect) return;
      // 固定把目标行滚到视口正中央（即使当前已可见也重新居中）
      const viewH = win.innerHeight || 0;
      const docEl = doc.documentElement || doc.body;
      const maxScroll = Math.max(0, ((docEl && docEl.scrollHeight) || 0) - viewH);
      const targetCenter = (win.scrollY || win.pageYOffset || 0) + rect.top + rect.height / 2;
      let top = targetCenter - viewH / 2;
      top = Math.max(0, Math.min(top, maxScroll));
      try { win.scrollTo(0, top); } catch (eS) { try { win.scrollTo({ top: top }); } catch (eS2) { /* ignore */ } }
      if (targetEl && targetEl.classList) {
        targetEl.classList.add('ng-flash');
        setTimeout(() => { try { targetEl.classList.remove('ng-flash'); } catch (eF) { /* ignore */ } }, 1200);
      }
    } catch (e) { /* ignore */ }
  }
  function transRow(label, text, hit) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'trans-item';
    const lab = document.createElement('span');
    lab.className = 'trans-label';
    lab.textContent = label;
    const txt = document.createElement('span');
    txt.className = 'trans-text';
    txt.textContent = text;
    row.appendChild(lab);
    row.appendChild(txt);
    if (hit) row.addEventListener('click', () => transJump(hit));
    return row;
  }
  function transFill(box, rows) {
    if (!box) return;
    box.innerHTML = '';
    for (const r of rows) box.appendChild(r);
    if (!rows.length) { const p = document.createElement('div'); p.className = 'trans-empty'; p.textContent = '没有内容'; box.appendChild(p); }
  }
  function transHitIssues(t) {
    const out = [];
    // 只保留真正需要人工确认的项：未翻译假名、引号/括号不配对
    if (/[\u3041-\u309f\u30a0-\u30ff]/.test(t)) out.push('未翻译假名');
    const op = (t.match(/[「『【（(]/g) || []).length;
    const cl = (t.match(/[」』】）)]/g) || []).length;
    if (op !== cl) out.push('括号不配对');
    return out;
  }
  function renderTransCompare() {
    try { renderTransCompareBody(); } catch (eRender) {
      try { api.debugLog('[trans] render error: ' + ((eRender && eRender.stack) || eRender)); } catch (eL2) { /* ignore */ }
    }
  }
  function renderTransCompareBody() {
    let rows;
    try { rows = transPairs(); } catch (ePairs) { try { api.debugLog('[trans] pairs error: ' + ((ePairs && ePairs.stack) || ePairs)); } catch (eL) { /* ignore */ } rows = []; }
    transRowsCache = rows;
    const onlyProblem = !!(els.transOnlyProblem && els.transOnlyProblem.checked);
    const box = els.transCompareList;
    if (!box) return;
    box.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'trans-row-head';
    head.innerHTML = '<span></span><span>#</span><span>原文</span><span>译文</span>';
    box.appendChild(head);
    let totalIssues = 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const cur = row.cur || '';
      const issues = cur ? transHitIssues(cur) : [];
      totalIssues += issues.length;
      if (onlyProblem && !issues.length && !row.missing) continue;
      const div = document.createElement('div');
      div.className = 'trans-row2' + (issues.length ? ' trans-problem' : '') + (transSel.has(i) ? ' trans-selected' : '') + (row.missing ? ' trans-missing' : '') + (row.extra ? ' trans-extra' : '');
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = transSel.has(i);
      chk.addEventListener('mousedown', (ev) => {
        if (ev.shiftKey) {
          ev.preventDefault();
          ev.stopPropagation();
          if (transLastIdx >= 0) {
            const lo = Math.min(transLastIdx, i), hi = Math.max(transLastIdx, i);
            for (let k = lo; k <= hi; k++) transSel.add(k);
            transLastIdx = i;
            renderTransCompare();
          }
        }
      });
      chk.addEventListener('click', (ev) => ev.stopPropagation());
      chk.addEventListener('change', () => {
        if (chk.checked) transSel.add(i); else transSel.delete(i);
        div.classList.toggle('trans-selected', chk.checked);
        transLastIdx = i;
      });
      const idx = document.createElement('span');
      idx.className = 'trans-idx';
      idx.textContent = '#' + (i + 1);
      const o = document.createElement('span');
      o.className = 'trans-cell trans-orig';
      o.textContent = row.orig || '（新增）';
      const c = document.createElement('span');
      c.className = 'trans-cell trans-cur';
      c.title = '点击编辑译文';
      c.addEventListener('click', (ev) => {
        if (ev.shiftKey) return;
        ev.stopPropagation();
        startTransCellEdit(c, row);
      });
      let curText;
      if (row.missing) curText = '（记录中有，当前未识别）';
      else curText = cur + (issues.length ? '（' + issues.join('、') + '）' : '');
      c.textContent = curText;
      div.appendChild(chk); div.appendChild(idx); div.appendChild(o); div.appendChild(c);
      if (issues.length) div.classList.add('trans-bad');
      div.addEventListener('mousedown', (ev) => {
        if (ev.shiftKey) ev.preventDefault();
      });
      div.addEventListener('click', (ev) => {
        if (ev.shiftKey && transLastIdx >= 0) {
          const lo = Math.min(transLastIdx, i), hi = Math.max(transLastIdx, i);
          for (let k = lo; k <= hi; k++) transSel.add(k);
          transLastIdx = i;
          renderTransCompare();
          return;
        }
        transLastIdx = i;
        if (row.hit) transJump(row.hit);
      });
      box.appendChild(div);
    }
    if (els.transStatus) {
      const st = state.aaStats || { recordCount: rows.length, currentCount: rows.length };
      if (state.aaRecordMismatch) {
        els.transStatus.textContent = '⚠ AA识别与记录不一致（记录 ' + st.recordCount + ' 处 / 当前 ' + st.currentCount + ' 处）→ 点「记录/刷新」重新识别';
        els.transStatus.classList.add('trans-warn');
      } else {
        els.transStatus.textContent = '记录 ' + st.recordCount + ' 处，' + totalIssues + ' 处问题（红底）；勾选后 Ctrl+C 或「复制」';
        els.transStatus.classList.remove('trans-warn');
      }
    }
  }
  async function refreshAaRecord() {
    if (!state.filePath) { showToast('请先保存文件，识别记录写在 HTML 同目录'); return; }
    const ok = await showModal({
      title: '记录当前 AA 识别与原文',
      html: '<div style="line-height:1.8;font-size:13px">将重新扫描当前页面的 AA 识别结果与右侧原文，<b>覆盖</b>原记录。以后对照窗按新记录显示。<br>继续吗？</div>',
      okText: '记录',
      cancelText: '取消'
    });
    if (!ok) return;
    const rec = buildAaRecord();
    try { transInvalidateStructure(); } catch (eSI3) { /* ignore */ }
    state.aaRecord = rec;
    try { await api.recordWrite(state.filePath, rec); } catch (e) { /* ignore */ }
    try { state.aaOriginals = transScanEntries().map((en) => en.text); } catch (e2) { state.aaOriginals = null; }
    renderTransCompare();
    showToast('已记录当前识别与原文（' + (rec.blocks.reduce((n, b) => n + ((b.entries || b.texts || []).length), 0)) + ' 处）');
  }
  function startTransCellEdit(cell, row) {
    if (!row || !row.hit) { showToast('这条当前没有识别到文字，无法编辑'); return; }
    if (cell.querySelector('.trans-edit-input')) return;
    const old = transText(row.hit);
    const block = row.hit.block;
    const lineIndex = row.hit.lineIndex;
    const startCol = row.hit.startCol || 0;
    cell.textContent = '';
    cell.classList.add('trans-editing');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'trans-edit-input';
    input.value = old;
    cell.appendChild(input);
    input.focus();
    input.select();
    flushHistory();
    let last = old;
    const applyNow = (val) => {
      const fresh = transEntryFromRecord(block, lineIndex, startCol, null);
      if (!fresh) return false;
      row.hit = fresh;
      const ok = transSetText(fresh, val);
      if (ok) { last = val; markDirty(); }
      return ok;
    };
    // 输入即刻生效，无需回车
    input.addEventListener('input', () => { applyNow(input.value); });
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const val = input.value;
      if (val !== last) applyNow(val);
      if (last !== old) flushHistory();
      try { renderTransCompare(); } catch (e) { /* ignore */ }
    };
    input.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); finish(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); finish(); }
    });
    input.addEventListener('blur', () => finish());
  }

  function applyPanelStylesToCheckedRows() {
    const rows = transRowsCache;
    const picked = Array.from(transSel).sort((x, y) => x - y).filter((i) => rows[i] && rows[i].hit);
    if (!picked.length) { showToast('先在右侧勾选要应用样式的行'); return; }
    const styles = collectPanelTextStyles();
    if (!styles.length) { showToast('左侧栏没有可应用的文字样式'); return; }
    const doc = els.iframe ? els.iframe.contentDocument : null;
    if (!doc) return;
    let n = 0;
    // 从后往前处理，避免同一文本节点中前面行的偏移失效
    for (let k = picked.length - 1; k >= 0; k--) {
      const hit = rows[picked[k]].hit;
      let sn = hit.node || hit.startNode;
      let so = hit.offset != null ? hit.offset : (hit.startOffset || 0);
      let en = hit.endNode || hit.node;
      let eo = hit.endOffset != null ? hit.endOffset : ((en && en.nodeValue) ? en.nodeValue.length : 0);
      if (hit.offset != null && hit.text && !hit.endNode) eo = Math.min((en.nodeValue || '').length, hit.offset + String(hit.text).length);
      if (!sn || !en) continue;
      try {
        const r = doc.createRange();
        r.setStart(sn, so);
        r.setEnd(en, eo);
        if (wrapRangeWithStyleSpans(doc, r, styles) > 0) n++;
      } catch (e) {
        try { api.debugLog('[style-checked] row ' + picked[k] + ' error: ' + ((e && e.message) || e)); } catch (e2) { /* ignore */ }
      }
    }
    if (n) {
      markDirty();
      flushHistory();
      try { renderTransCompare(); } catch (eR) { /* ignore */ }
      showToast('已对 ' + n + ' 行应用文字样式' + (styles.length ? '（' + styles.length + ' 项）' : ''));
    } else {
      showToast('没有可应用样式的行');
    }
  }

  function transCopySelected() {
    const picked = Array.from(transSel).sort((x, y) => x - y).filter((i) => i >= 0 && i < transRowsCache.length);
    if (!picked.length) { showToast('先勾选要复制的行'); return false; }
    const text = picked.map((i) => transRowsCache[i].cur || '').join('\n');
    try {
      navigator.clipboard.writeText(text);
      showToast('已复制 ' + picked.length + ' 行');
      return true;
    } catch (e) { showToast('复制失败'); return false; }
  }

  function termsRead() {
    return Array.isArray(state.terms) ? state.terms.slice() : [];
  }
  function termsWrite(list) {
    state.terms = Array.isArray(list) ? list.slice() : [];
    try { if (api.termsWrite && state.termsLib) api.termsWrite(state.termsLib, state.terms).catch(() => {}); } catch (e) { /* ignore */ }
  }
  function updateTermsLibUI() {
    if (els.transTermsLibName) els.transTermsLibName.textContent = state.termsLib || '默认';
    const menu = els.transTermsLibMenu;
    if (!menu) return;
    for (const row of Array.from(menu.querySelectorAll('.ng-lib-row'))) {
      row.classList.toggle('trans-selected', row.getAttribute('data-lib') === state.termsLib);
    }
  }
  async function fillTermsLibSelect(selected) {
    let names = [];
    try { names = await api.termsList(); } catch (e) { names = []; }
    if (!names.length) names = [state.termsLib || '默认'];
    const want = (selected && names.indexOf(selected) >= 0) ? selected : names[0];
    state.termsLib = want;
    if (els.transTermsLibName) els.transTermsLibName.textContent = want;
    const menu = els.transTermsLibMenu;
    if (menu) {
      menu.innerHTML = '';
      for (const n of names) {
        const row = document.createElement('div');
        row.className = 'trans-item ng-lib-row';
        row.setAttribute('data-lib', n);
        const nm = document.createElement('span');
        nm.className = 'trans-label';
        nm.style.flex = '1 1 auto';
        nm.style.cursor = 'pointer';
        nm.textContent = n;
        nm.addEventListener('click', () => { closeTermsLibMenu(); switchTermsLib(n); });
        const actions = document.createElement('span');
        actions.className = 'ng-lib-actions';
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'btn';
        rb.textContent = '重命名';
        rb.addEventListener('click', (ev) => { ev.stopPropagation(); closeTermsLibMenu(); renameTermsLib(n); });
        const db = document.createElement('button');
        db.type = 'button';
        db.className = 'btn';
        db.textContent = '删除';
        db.addEventListener('click', (ev) => { ev.stopPropagation(); closeTermsLibMenu(); deleteTermsLib(n); });
        actions.appendChild(rb);
        actions.appendChild(db);
        row.appendChild(nm);
        row.appendChild(actions);
        menu.appendChild(row);
      }
      updateTermsLibUI();
    }
  }
  function toggleTermsLibMenu() {
    if (!els.transTermsLibMenu) return;
    const willShow = els.transTermsLibMenu.classList.contains('hidden');
    els.transTermsLibMenu.classList.toggle('hidden', !willShow);
    if (willShow) updateTermsLibUI();
  }
  function closeTermsLibMenu() {
    if (els.transTermsLibMenu) els.transTermsLibMenu.classList.add('hidden');
  }
  async function switchTermsLib(name, options) {
    if (!name) return;
    const skipFlush = !!(options && options.skipFlush);
    try {
      clearTimeout(state.termsSaveTimer);
      if (!skipFlush && els.transTermsText && els.transTermsText.value.trim() && state.termsLib) {
        const cur = termsFromText(els.transTermsText.value);
        try { await api.termsWrite(state.termsLib, cur); } catch (eW) { /* ignore */ }
      }
    } catch (eFlush) { /* ignore */ }
    state.termsLib = name;
    try { localStorage.setItem('ng.termsLib', name); } catch (e) { /* ignore */ }
    let list = null;
    try { list = await api.termsRead(name); } catch (e) { list = null; }
    state.terms = Array.isArray(list) ? list : [];
    updateTermsLibUI();
    renderTerms();
  }
  async function initTermLibs() {
    if (!api.termsList) return;
    let names = [];
    try { names = await api.termsList(); } catch (e) { names = []; }
    if (!names.length) {
      let migrated = [];
      try { migrated = JSON.parse(localStorage.getItem('ng.terms') || '[]'); } catch (e) { migrated = []; }
      const first = '默认';
      try { await api.termsWrite(first, Array.isArray(migrated) ? migrated : []); } catch (e) { /* ignore */ }
      names = [first];
      try { localStorage.removeItem('ng.terms'); } catch (e) { /* ignore */ }
    }
    let want = null;
    try { want = localStorage.getItem('ng.termsLib'); } catch (e) { want = null; }
    if (!want || names.indexOf(want) < 0) want = names[0];
    await fillTermsLibSelect(want);
    await switchTermsLib(want);
    try {
      if (els.transFloat && !els.transFloat.classList.contains('hidden')) {
        const active = els.transFloat.querySelector('.trans-tab.active');
        if (active && active.getAttribute('data-tab') === 'terms') renderTerms();
        else renderTermsViews();
      }
    } catch (eR) { /* ignore */ }
  }
  async function renameTermsLib(oldName) {
    const res = await showModal({
      title: '重命名术语库',
      fields: [{ name: 'name', label: '新名称', value: oldName }],
      okText: '重命名'
    });
    if (!res) return;
    const name = String(res.name || '').trim();
    if (!name) { showToast('名称不能为空'); return; }
    if (name === oldName) return;
    const names = await api.termsList().catch(() => []);
    if (names.indexOf(name) >= 0) { showToast('已存在同名术语库'); return; }
    let terms = null;
    try { terms = await api.termsRead(oldName); } catch (e) { terms = null; }
    try { await api.termsWrite(name, Array.isArray(terms) ? terms : []); } catch (e) { /* ignore */ }
    try { await api.termsDelete(oldName); } catch (e) { /* ignore */ }
    const wasCurrent = state.termsLib === oldName;
    if (wasCurrent) { state.termsLib = name; try { localStorage.setItem('ng.termsLib', name); } catch (e) { /* ignore */ } }
    await fillTermsLibSelect(state.termsLib);
    showToast('已重命名术语库');
  }
  async function deleteTermsLib(nameArg) {
    const name = nameArg || state.termsLib;
    if (!name) return;
    const ok = await showModal({
      title: '删除术语库',
      html: '<div style="line-height:1.8;font-size:13px">确定删除术语库 <b>' + String(name).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b> 吗？<br>该库文件会被删除，无法撤销。</div>',
      okText: '删除',
      cancelText: '取消'
    });
    if (!ok) return;
    try { clearTimeout(state.termsSaveTimer); } catch (e) { /* ignore */ }
    try { await api.termsDelete(name); } catch (e) { /* ignore */ }
    let names = [];
    try { names = await api.termsList(); } catch (e) { names = []; }
    if (!names.length) {
      try { await api.termsWrite('默认', []); } catch (e) { /* ignore */ }
      names = ['默认'];
    }
    const deletingCurrent = state.termsLib === name;
    const next = deletingCurrent ? names[0] : state.termsLib;
    if (deletingCurrent && els.transTermsText) els.transTermsText.value = '';
    await fillTermsLibSelect(next);
    await switchTermsLib(next, { skipFlush: deletingCurrent });
    showToast('已删除术语库：' + name);
  }
  async function createTermsLib() {
    const res = await showModal({
      title: '新建术语库',
      fields: [{ name: 'name', label: '库名称', value: '新术语库' }],
      okText: '创建'
    });
    if (!res) return;
    const name = String(res.name || '').trim();
    if (!name) { showToast('名称不能为空'); return; }
    const existing = await api.termsList().catch(() => []);
    if (existing.indexOf(name) >= 0) { showToast('已存在同名术语库'); return; }
    try { await api.termsWrite(name, []); } catch (e) { /* ignore */ }
    if (els.transTermsText) els.transTermsText.value = '';
    await fillTermsLibSelect(name);
    await switchTermsLib(name, { skipFlush: true });
    showToast('已创建术语库：' + name);
  }
  function termsFromText(txt) {
    const out = [];
    String(txt).split('\n').forEach((ln) => {
      const idx = ln.indexOf('=');
      if (idx <= 0) return;
      const jp = ln.slice(0, idx).trim();
      const zh = ln.slice(idx + 1).trim();
      if (jp) out.push({ jp: jp, zh: zh });
    });
    return out;
  }
  function renderTerms() {
    if (els.transTermsText) els.transTermsText.value = termsRead().map((t) => t.jp + '=' + t.zh).join('\n');
    renderTermsViews();
  }
  function renderTermsViews() {
    renderTermsHits();
    // 术语高亮自动开启：有术语就高亮，没有就清除
    if (termsRead().length) applyTermHighlights();
    else clearTermHighlights();
  }
  function termSorted() {
    return termsRead().filter((t) => t.jp).slice().sort((x, y) => y.jp.length - x.jp.length);
  }
  function docTextNodes() {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    const out = [];
    if (!doc || !doc.body) return out;
    const NF = doc.defaultView.NodeFilter;
    const walker = doc.createTreeWalker(doc.body, NF.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NF.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return NF.FILTER_REJECT;
        if (p.closest && p.closest('[data-ng]')) return NF.FILTER_REJECT;
        if (p.closest && p.closest('span.ng-term')) return NF.FILTER_REJECT;
        return NF.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }
  function termCollect() {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    const res = { ranges: [], counts: {}, first: {} };
    if (!doc) return res;
    const terms = termSorted();
    for (const t of terms) res.counts[t.jp] = 0;
    for (const node of docTextNodes()) {
      const text = node.nodeValue || '';
      if (!text) continue;
      const used = new Uint8Array(text.length);
      for (const t of terms) {
        const jp = t.jp;
        let from = 0;
        while (true) {
          const idx = text.indexOf(jp, from);
          if (idx < 0) break;
          let ok = true;
          for (let k = idx; k < idx + jp.length; k++) { if (used[k]) { ok = false; break; } }
          if (ok) {
            for (let k = idx; k < idx + jp.length; k++) used[k] = 1;
            res.counts[jp]++;
            const r = doc.createRange();
            r.setStart(node, idx);
            r.setEnd(node, idx + jp.length);
            res.ranges.push(r);
            if (!res.first[jp]) res.first[jp] = r;
          }
          from = idx + jp.length;
        }
      }
    }
    return res;
  }
  function updateTermsHlButton() {
    if (!els.transTermsHighlight) return;
    els.transTermsHighlight.textContent = state.termsHighlight ? '取消高亮' : '高亮术语';
    els.transTermsHighlight.classList.toggle('primary', !!state.termsHighlight);
  }
  function applyTermHighlights() {
    if (!termsRead().length) { clearTermHighlights(); return 0; }
    const doc = els.iframe ? els.iframe.contentDocument : null;
    const win = doc && doc.defaultView;
    if (!win || !win.CSS || !win.CSS.highlights || !win.Highlight) {
      showToast('当前环境不支持术语高亮');
      state.termsHighlight = false;
      updateTermsHlButton();
      return 0;
    }
    const info = termCollect();
    try { win.CSS.highlights.delete('ng-term'); } catch (e0) { /* ignore */ }
    if (info.ranges.length) {
      try { win.CSS.highlights.set('ng-term', new win.Highlight(...info.ranges)); } catch (e1) { /* ignore */ }
    }
    state.termsHighlightCount = info.ranges.length;
    return info.ranges.length;
  }
  function clearTermHighlights() {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    try { doc.defaultView.CSS.highlights.delete('ng-term'); } catch (e) { /* ignore */ }
    state.termsHighlightCount = 0;
  }
  function jumpToTerm(term) {
    const info = termCollect();
    const r = info.first[term];
    if (!r) { showToast('全文没有找到「' + term + '」'); return; }
    try {
      const doc = els.iframe.contentDocument;
      const win = doc.defaultView;
      const rect = r.getBoundingClientRect();
      const top = Math.max(0, win.scrollY + rect.top - win.innerHeight / 2);
      win.scrollTo(0, top);
    } catch (e) { /* ignore */ }
  }
  function restoreTermMarkers(filterFn) {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    if (!doc) return 0;
    let n = 0;
    for (const sp of Array.from(doc.querySelectorAll('span.ng-term'))) {
      if (filterFn && !filterFn(sp)) continue;
      const parent = sp.parentNode;
      if (!parent) continue;
      const jp = sp.getAttribute('data-term') || '';
      parent.replaceChild(doc.createTextNode(jp), sp);
      n++;
    }
    return n;
  }
  async function restoreSpecificTerm() {
    const res = await showModal({
      title: '还原特定术语',
      fields: [{ name: 'shown', label: '当前显示的文字', placeholder: '例如：呀' }],
      okText: '还原'
    });
    if (!res) return;
    const shown = String(res.shown || '');
    if (!shown) { showToast('请输入要还原的显示文字'); return; }
    const n = restoreTermMarkers((sp) => sp.textContent === shown);
    if (n) { markDirty(); flushHistory(); renderTermsViews(); showToast('已还原 ' + n + ' 处「' + shown + '」'); }
    else showToast('没有找到显示为「' + shown + '」的术语替换');
  }
  function restoreAllTerms() {
    const n = restoreTermMarkers(null);
    if (n) { markDirty(); flushHistory(); renderTermsViews(); showToast('已还原 ' + n + ' 处术语'); }
    else showToast('当前文件没有术语替换记录');
  }
  function replaceTermsInDocument() {
    const doc = els.iframe ? els.iframe.contentDocument : null;
    if (!doc) return 0;
    const terms = termSorted();
    let changed = 0;
    for (const node of docTextNodes()) {
      const text = node.nodeValue || '';
      if (!text) continue;
      const edits = [];
      const used = new Uint8Array(text.length);
      for (const t of terms) {
        const jp = t.jp;
        let from = 0;
        while (true) {
          const idx = text.indexOf(jp, from);
          if (idx < 0) break;
          let ok = true;
          for (let k = idx; k < idx + jp.length; k++) { if (used[k]) { ok = false; break; } }
          if (ok) {
            for (let k = idx; k < idx + jp.length; k++) used[k] = 1;
            edits.push({ start: idx, end: idx + jp.length, jp: jp, zh: t.zh || '' });
          }
          from = idx + jp.length;
        }
      }
      if (!edits.length) continue;
      edits.sort((x, y) => x.start - y.start);
      const frag = doc.createDocumentFragment();
      let pos = 0;
      for (const ed of edits) {
        if (ed.start > pos) frag.appendChild(doc.createTextNode(text.slice(pos, ed.start)));
        const sp = doc.createElement('span');
        sp.className = 'ng-term';
        sp.setAttribute('data-term', ed.jp);
        sp.setAttribute('style', 'display:inline;color:inherit;background:transparent;font:inherit;line-height:inherit;letter-spacing:inherit;vertical-align:baseline;');
        sp.textContent = ed.zh;
        frag.appendChild(sp);
        pos = ed.end;
      }
      if (pos < text.length) frag.appendChild(doc.createTextNode(text.slice(pos)));
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
      changed += edits.length;
    }
    if (changed) { markDirty(); flushHistory(); }
    if (state.termsHighlight) applyTermHighlights();
    return changed;
  }
  function replaceTermObject(oldObj, newObj) {
    const idx = state.terms.indexOf(oldObj);
    if (idx < 0) return false;
    if (newObj) {
      for (let i = 0; i < state.terms.length; i++) {
        if (i !== idx && state.terms[i].jp === newObj.jp) { showToast('已存在相同的日文条目'); return false; }
      }
      state.terms[idx] = newObj;
    } else {
      state.terms.splice(idx, 1);
    }
    termsWrite(state.terms);
    renderTerms();
    return true;
  }
  async function renameTermEntry(t) {
    const res = await showModal({
      title: '重命名术语',
      fields: [
        { name: 'jp', label: '日文', value: t.jp },
        { name: 'zh', label: '中文', value: t.zh || '' }
      ],
      okText: '保存'
    });
    if (!res) return;
    const jp = String(res.jp || '').trim();
    const zh = String(res.zh || '').trim();
    if (!jp) { showToast('日文不能为空'); return; }
    replaceTermObject(t, { jp: jp, zh: zh });
    showToast('术语已更新');
  }
  function deleteTermEntry(t) {
    replaceTermObject(t, null);
    showToast('已删除术语：' + t.jp);
  }
  function renderTermsHits() {
    const info = termCollect();
    const terms = termsRead();
    const rows = [];
    for (const t of terms) {
      const n = info.counts[t.jp] || 0;
      const row = transRow(t.jp + ' → ' + (t.zh || '（空）'), '命中 ' + n + ' 处', null);
      row.addEventListener('click', () => jumpToTerm(t.jp));
      rows.push(row);
    }
    transFill(els.transTermsList, rows);
    if (els.transStatus) {
      els.transStatus.classList.remove('trans-warn');
      if (!terms.length) els.transStatus.textContent = '术语表为空';
      else {
        const total = Object.keys(info.counts).reduce((n, k) => n + (info.counts[k] || 0), 0);
        els.transStatus.textContent = '术语 ' + terms.length + ' 条，全文命中 ' + total + ' 处';
      }
    }
  }

  function runProof() { renderTransCompare(); }

  function updateTransButtons() {
    const visible = els.transFloat && !els.transFloat.classList.contains('hidden');
    const activeTab = visible ? (els.transFloat.querySelector('.trans-tab.active') || null) : null;
    const tab = activeTab ? activeTab.getAttribute('data-tab') : '';
    const b1 = document.getElementById('toggleTrans');
    if (b1) b1.classList.toggle('on', !!visible && tab === 'compare');
    const b2 = document.getElementById('toggleTransTerms');
    if (b2) b2.classList.toggle('on', !!visible && tab === 'terms');
  }
  function openTransPanel() {
    if (!els.transFloat) return;
    els.transFloat.classList.remove('hidden');
    try {
      const r = els.transFloat.getBoundingClientRect();
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      if (r.right < 40 || r.left > vw - 40 || r.bottom < 40 || r.top > vh - 40) {
        els.transFloat.style.left = 'auto';
        els.transFloat.style.right = '24px';
        els.transFloat.style.top = '84px';
      }
    } catch (eR) { /* ignore */ }
    try {
      const r = els.transFloat.getBoundingClientRect();
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      if (r.right < 40 || r.left > vw - 40 || r.bottom < 40 || r.top > vh - 40) {
        els.transFloat.style.left = 'auto';
        els.transFloat.style.right = '24px';
        els.transFloat.style.top = '84px';
      }
    } catch (eR) { /* ignore */ }
    transActivateTab('compare');
    updateTransButtons();
  }
  function openCompareTab() {
    if (!els.transFloat) return;
    const visible = !els.transFloat.classList.contains('hidden');
    const active = els.transFloat.querySelector('.trans-tab.active');
    const tab = active ? active.getAttribute('data-tab') : '';
    if (visible && tab === 'compare') { closeTransPanel(); return; }
    els.transFloat.classList.remove('hidden');
    transActivateTab('compare');
    updateTransButtons();
  }
  function openTermsTab() {
    if (!els.transFloat) return;
    const visible = !els.transFloat.classList.contains('hidden');
    const active = els.transFloat.querySelector('.trans-tab.active');
    const tab = active ? active.getAttribute('data-tab') : '';
    if (visible && tab === 'terms') { closeTransPanel(); return; }
    els.transFloat.classList.remove('hidden');
    transActivateTab('terms');
  }
  function closeTransPanel() {
    if (els.transFloat) els.transFloat.classList.add('hidden');
    updateTransButtons();
  }
  function bindTransPanel() {
    if (!els.transFloat) return;
    if (els.transFloatClose) els.transFloatClose.addEventListener('click', closeTransPanel);
    for (const tab of Array.from(els.transFloat.querySelectorAll('.trans-tab'))) {
      tab.addEventListener('click', () => transActivateTab(tab.getAttribute('data-tab')));
    }
    if (els.transFloatHead) {
      let drag = null;
      let dragShield = null;
      els.transFloatHead.addEventListener('mousedown', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('button')) return;
        const r = els.transFloat.getBoundingClientRect();
        drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
        // 盖一层透明遮罩：拖动经过 iframe 时父窗口仍能收到 mousemove，避免窗口卡住
        if (!dragShield) {
          dragShield = document.createElement('div');
          dragShield.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:99998;cursor:move;background:transparent;';
          document.body.appendChild(dragShield);
        }
        ev.preventDefault();
      });
      window.addEventListener('mousemove', (ev) => {
        if (!drag) return;
        const w = els.transFloat.offsetWidth || 360;
        const h = els.transFloat.offsetHeight || 300;
        const maxL = Math.max(0, (window.innerWidth || 0) - w);
        const maxT = Math.max(0, (window.innerHeight || 0) - h);
        const nl = Math.min(Math.max(0, ev.clientX - drag.dx), maxL);
        const nt = Math.min(Math.max(0, ev.clientY - drag.dy), maxT);
        els.transFloat.style.left = nl + 'px';
        els.transFloat.style.top = nt + 'px';
        els.transFloat.style.right = 'auto';
      });
      window.addEventListener('resize', () => {
        if (!els.transFloat || els.transFloat.classList.contains('hidden')) return;
        const r = els.transFloat.getBoundingClientRect();
        const w = r.width, h = r.height;
        const maxL = Math.max(0, (window.innerWidth || 0) - w);
        const maxT = Math.max(0, (window.innerHeight || 0) - h);
        if (r.left > maxL) { els.transFloat.style.right = 'auto'; els.transFloat.style.left = maxL + 'px'; }
        if (r.top > maxT) { els.transFloat.style.top = maxT + 'px'; }
      });
      window.addEventListener('mouseup', () => {
        drag = null;
        if (dragShield) { try { dragShield.remove(); } catch (e) { /* ignore */ } dragShield = null; }
      });
      window.addEventListener('blur', () => {
        drag = null;
        if (dragShield) { try { dragShield.remove(); } catch (e) { /* ignore */ } dragShield = null; }
      });
    }
    if (els.transTermsLibBtn) els.transTermsLibBtn.addEventListener('click', (ev) => { ev.stopPropagation(); toggleTermsLibMenu(); });
    document.addEventListener('mousedown', (ev) => {
      if (!els.transTermsLibBox) return;
      if (!els.transTermsLibBox.contains(ev.target)) closeTermsLibMenu();
    });
    if (els.transTermsNewLib) els.transTermsNewLib.addEventListener('click', () => { createTermsLib(); });
    if (els.transTermsDelLib) els.transTermsDelLib.addEventListener('click', () => { deleteTermsLib(); });
    if (els.transTermsSave) els.transTermsSave.addEventListener('click', () => {
      termsWrite(termsFromText(els.transTermsText ? els.transTermsText.value : ''));
      renderTermsViews();
      showToast('术语表已保存');
    });
    if (els.transTermsHighlight) els.transTermsHighlight.addEventListener('click', () => {
      state.termsHighlight = !state.termsHighlight;
      if (state.termsHighlight) {
        const n = applyTermHighlights();
        showToast('已高亮 ' + n + ' 处术语');
      } else {
        clearTermHighlights();
        showToast('已取消术语高亮');
      }
      updateTermsHlButton();
    });
    if (els.transTermsEditInputGuard) { /* noop */ }
    if (els.transTermsText) {
      let tt = 0;
      els.transTermsText.addEventListener('input', () => {
        clearTimeout(tt);
        const libAtEdit = state.termsLib;
        tt = setTimeout(() => {
          if (state.termsLib !== libAtEdit) return;
          termsWrite(termsFromText(els.transTermsText.value));
          renderTermsViews();
        }, 500);
        state.termsSaveTimer = tt;
      });
    }
    if (els.transTermsCheck) els.transTermsCheck.addEventListener('click', () => {
      termsWrite(termsFromText(els.transTermsText ? els.transTermsText.value : ''));
      renderTermsViews();
      showToast('已检查术语命中');
    });
    if (els.transTermsApply) els.transTermsApply.addEventListener('click', () => {
      termsWrite(termsFromText(els.transTermsText ? els.transTermsText.value : ''));
      renderTermsViews();
      const n = replaceTermsInDocument();
      renderTermsHits();
      showToast(n ? ('已替换 ' + n + ' 处') : '全文没有可替换的术语');
    });
    if (els.transTermsRestoreOne) els.transTermsRestoreOne.addEventListener('click', () => { restoreSpecificTerm(); });
    if (els.transTermsRestoreAll) els.transTermsRestoreAll.addEventListener('click', () => { restoreAllTerms(); });
    if (els.transCompareRun) els.transCompareRun.addEventListener('click', renderTransCompare);
    if (els.transOnlyProblem) els.transOnlyProblem.addEventListener('change', renderTransCompare);
    if (els.transSelectAll) els.transSelectAll.addEventListener('click', () => {
      const n = transHits().length;
      transSel = new Set();
      for (let i = 0; i < n; i++) transSel.add(i);
      renderTransCompare();
    });
    if (els.transSelectClear) els.transSelectClear.addEventListener('click', () => {
      transSel = new Set();
      renderTransCompare();
    });
    if (els.transCopySel) els.transCopySel.addEventListener('click', transCopySelected);
    if (els.transApplyTextStyle) els.transApplyTextStyle.addEventListener('click', applyPanelStylesToCheckedRows);
    if (els.transRecordRefresh) els.transRecordRefresh.addEventListener('click', refreshAaRecord);
    if (els.transFloat) {
      els.transFloat.addEventListener('keydown', (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'c') {
          if (transCopySelected()) ev.preventDefault();
        }
      });
    }
    if (els.transIgnoreClear) els.transIgnoreClear.addEventListener('click', () => {
      aaIgnoreWrite([]);
      showToast('已清除误圈忽略列表');
      try { highlightAllAa().catch(() => {}); } catch (e) { /* ignore */ }
    });
  }

  // ------------------------------------------------------------ AA 库（浏览 / 复制 / 插入 / 识别辅助）

  let aaLibSigs = null;
  const aaLibState = { offset: 0, total: 0, selected: null, pieces: [] };

  function aaLibHash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function aaLibSigHas(hash) {
    if (!aaLibSigs) return false;
    let lo = 0;
    let hi = aaLibSigs.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const v = aaLibSigs[mid];
      if (v === hash) return true;
      if (v < hash) lo = mid + 1;
      else hi = mid - 1;
    }
    return false;
  }

  function aaLibLooksUrl(line) {
    return /(https?|ttps?):\/\/|www\.|\.(com|jp|org|net)\b/i.test(String(line || ''));
  }

  function aaLibLineLooksArt(line, strict) {
    if (!aaLibSigs) return false;
    if (aaLibLooksUrl(line)) return false;
    const t = String(line || '').replace(/^[\s\u3000]+/, '').replace(/[\s\u3000]+$/, '');
    if (!t) return false;
    let hit = false;
    for (const len of [6, 10, 16]) {
      if (t.length < len) break;
      if (aaLibSigHas(aaLibHash32(t.slice(0, len)))) { hit = true; break; }
    }
    if (!hit) return false;
    if (strict) {
      // 块级辅助：命中行本身要有足够画符，避免 URL/说明行误判
      const compact = t.replace(/[\s\u3000]/g, '');
      const strong = (compact.match(/[／＼｜＿￣｀´\u2500-\u257f\u2580-\u259f]/g) || []).length;
      if (strong < 2) return false;
    }
    return true;
  }

  function aaLibBlockLooksArt(lines) {
    if (!aaLibSigs || !lines) return false;
    let hit = 0;
    for (const line of lines) {
      if (aaLibLineLooksArt(line, true)) {
        hit++;
        if (hit >= 2) return true;
      }
    }
    return false;
  }

  // ---- 库模板对齐（触发式）：启发式可疑时，用库中同一幅 AA 的画宽精确切正文 ----
  function aaLibArtRatio(compact) {
    if (!compact.length) return 1;
    const art = (compact.match(/[\/\\\|\u2500-\u257f\u2580-\u259f\uFF3C\uFF0F\uFF5C\uFFE3\uFF40\u00B4\u0060]/g) || []).length
      + (compact.match(AA.AA_SYMBOLS || /[]/g) || []).length;
    return art / compact.length;
  }

  function aaLibRunsSuspicious(runs, rawLines) {
    const lines = rawLines.filter((l) => String(l).trim());
    if (!runs.length) return lines.length >= 6;
    for (const r of runs) {
      const c = String(r.text).replace(/[\s\u3000]/g, '');
      if (c.length <= 2) return true;
      if (aaLibArtRatio(c) >= 0.35) return true;
      const hiraN = (c.match(/[\u3041-\u309f]/g) || []).length;
      const kataN = (c.match(/[\u30a0-\u30ff]/g) || []).length;
      // 生僻字（常用字表外）且几乎无假名 → 可能是用汉字拼的画；日文长句不触发
      if (hiraN <= 1 && AA && AA.isCommonProse && !AA.isCommonProse(c)) return true;
      const cjkN = (c.match(/[\u3400-\u9fff]/g) || []).length;
      const punct = /[\u3001\u3002\uff01\uff1f\u2026\u300c\u300d\u300e\u300f\u3010\u3011\uff08\uff09]/.test(c);
      if (!punct && hiraN <= 1 && kataN >= 1 && cjkN >= 3 && c.length <= 12) return true;
      // 半角假名笔画
      if (/[\uff61-\uff9f]/.test(c) && hiraN + cjkN <= 2) return true;
    }
    return false;
  }

  function aaLibTextFromLine(line, width) {
    if (line.length <= width) return null;
    let st = width;
    while (st < line.length && /[\s\u3000]/.test(line[st])) st++;
    if (st >= line.length) return null;
    const rest = line.slice(st);
    const re = /[\s\u3000]{2,}/g;
    let m = null;
    let last = null;
    while ((m = re.exec(rest)) !== null) last = m;
    const cand = (last ? rest.slice(last.index + last[0].length) : rest).replace(/[\s\u3000]+$/, '');
    if (!cand.trim()) return null;
    const c = cand.replace(/[\s\u3000]/g, '');
    if (aaLibArtRatio(c) >= 0.4) return null;
    const letterColon = (c.match(/[A-Za-z][:;]/g) || []).length + (c.match(/[:;][A-Za-z]/g) || []).length;
    const lettersN = (c.match(/[A-Za-z]/g) || []).length;
    const colonsN = (c.match(/[:;]/g) || []).length;
    if (/(?:^|[^A-Za-z])[A-Za-z]:[A-Za-z](?:[^A-Za-z]|$)/.test(c)) return null;
    if (letterColon >= 2 && colonsN >= 2 && lettersN <= 4) return null;
    if (/[\u2501-\u257f\u2580-\u259f]/.test(c)) return null;
    const hira2 = (c.match(/[\u3041-\u309f]/g) || []).length;
    if (hira2 === 0 && AA && AA.isCommonProse && !AA.isCommonProse(c)) return null;
    const prose = hira2 + (c.match(/[\u3400-\u9fff]/g) || []).length;
    const bracket = /^[「『【（(]/.test(c);
    if (!(prose >= 2 || (bracket && c.length >= 2) || (prose >= 1 && c.length >= 4))) return null;
    const start = line.length - rest.length + (last ? last.index + last[0].length : 0);
    return { start: start, text: cand };
  }

  function aaLibKeyOf(line) {
    const t = String(line).replace(/^[\s\u3000]+/, '').replace(/[\s\u3000]+$/, '');
    return t.length > 8 ? t.slice(0, 8) : t;
  }

  async function aaLibTemplateRuns(rawLines) {
    if (!api || !api.aalibMatchCandidates || !api.aalibMatchPiece) return null;
    const page = [];
    for (let i = 0; i < rawLines.length; i++) { if (String(rawLines[i]).trim()) page.push({ i: i, text: String(rawLines[i]) }); }
    if (page.length < 4) return null;
    const runs = [];
    const covered = new Set();
    let matchedAny = false;
    let idx = 0;
    let guard = 0;
    while (idx < page.length && guard++ < 40) {
      if (idx + 2 >= page.length) break;
      const k1 = aaLibKeyOf(page[idx].text);
      const k2 = aaLibKeyOf(page[idx + 1].text);
      const k3 = aaLibKeyOf(page[idx + 2].text);
      let cands = [];
      try {
        cands = await api.aalibMatchCandidates({ h1: aaLibHash32(k1), h2: aaLibHash32(k2), h3: aaLibHash32(k3), limit: 2 });
      } catch (e) { return matchedAny ? { runs: runs, covered: covered } : null; }
      let best = null;
      for (const c of cands || []) {
        let piece = null;
        try { piece = await api.aalibMatchPiece(c); } catch (e2) { piece = null; }
        if (!piece || !piece.lines) continue;
        const tpl = piece.lines.map((l) => String(l).replace(/[\s\u3000]+$/, '')).filter((l) => l.trim());
        if (tpl.length < 4) continue;
        if (!aaLibNorm(page[idx].text).startsWith(aaLibNorm(tpl[0]))) continue;
        let m = 0;
        let strict = 0;
        while (m < tpl.length && idx + m < page.length) {
          if (!aaLibTemplateLineMatch(page[idx + m].text, tpl[m])) break;
          if (aaLibNorm(page[idx + m].text).startsWith(aaLibNorm(tpl[m]))) strict++;
          m++;
        }
        const need = Math.max(4, Math.ceil(tpl.length * 0.8));
        const strictNeed = Math.max(3, Math.ceil(m * 0.7));
        if (m >= need && strict >= strictNeed && (m >= tpl.length || idx + m >= page.length)) { best = { tpl: tpl, m: m }; break; }
      }
      if (!best) { idx++; continue; }
      matchedAny = true;
      for (let k = 0; k < best.m; k++) {
        const p = page[idx + k];
        covered.add(p.i);
        const t = aaLibTextFromLine(p.text, best.tpl[k].length);
        if (t) runs.push({ lineIndex: p.i, start: t.start, text: t.text, width: t.text.length });
      }
      idx += best.m;
    }
    return matchedAny ? { runs: runs, covered: covered } : null;
  }

  function aaLibNorm(s) {
    return String(s).replace(/^[\s\u3000]+/, '').replace(/[\s\u3000]+$/, '');
  }

  // 页面行与库模板行匹配（允许 state.aaDiffLimit 个字符差异）
  function aaLibTemplateLineMatch(pageLine, tplLine) {
    const a = aaLibNorm(pageLine);
    const b = aaLibNorm(tplLine);
    if (!b) return true;
    const limit = Math.max(0, parseInt(state.aaDiffLimit, 10) || 0);
    if (a.startsWith(b)) return true;
    if (limit <= 0) return false;
    if (a.length >= b.length) {
      return aaReplaceLev(a.slice(0, b.length), b) <= limit;
    }
    return aaReplaceLev(a, b.slice(0, a.length)) <= limit;
  }

  let aaLibSigsLoading = false;
  async function ensureAaLibSigs() {
    if (aaLibSigs || aaLibSigsLoading) return;
    aaLibSigsLoading = true;
    try { await loadAaLibSigs(); } finally { aaLibSigsLoading = false; }
  }

  async function loadAaLibSigs() {
    try {
      const buf = await api.aalibSigs();
      if (!buf) return;
      const bytes = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
      aaLibSigs = new Uint32Array(bytes.buffer, bytes.byteOffset || 0, Math.floor((bytes.byteLength || bytes.length * 4) / 4));
      try { api.debugLog('[aalib] sigs=' + aaLibSigs.length); } catch (e) { /* ignore */ }
    } catch (e) { /* ignore */ }
  }

  function renderAaLibList(items) {
    const box = els.aaLibList;
    if (!box) return;
    for (const it of items) {
      const row = document.createElement('div');
      row.className = 'aa-lib-item';
      row.setAttribute('data-id', it.id);
      const name = document.createElement('span');
      name.className = 'aa-lib-name';
      name.textContent = it.name || '(未命名)';
      name.title = it.name || '';
      const count = document.createElement('span');
      count.className = 'aa-lib-count';
      count.textContent = (it.count || 0) + ' 条';
      const ren = document.createElement('button');
      ren.type = 'button';
      ren.className = 'aa-lib-rename';
      ren.textContent = '✎';
      ren.title = '重命名分组';
      ren.addEventListener('click', (ev) => { ev.stopPropagation(); renameAaLibGroup(it); });
      row.appendChild(name);
      row.appendChild(count);
      row.appendChild(ren);
      row.addEventListener('click', () => selectAaLibGroup(it.id));
      box.appendChild(row);
    }
  }

  async function renameAaLibGroup(it) {
    const res = await showModal({
      title: '重命名分组',
      fields: [{ name: 'v', label: '新名称（留空恢复为完整路径名）', value: it.renamed ? it.name : '' }],
      okText: '保存'
    });
    if (!res) return;
    const ok = await api.aalibRenameGroup({ id: it.id, name: res.v });
    if (!ok || !ok.ok) { showToast('重命名失败'); return; }
    await loadAaLibPage(true);
    await selectAaLibGroup(it.id);
  }

  async function loadAaLibPage(reset) {
    if (!els.aaLibList) return;
    if (reset) {
      aaLibState.offset = 0;
      aaLibState.selected = null;
      aaLibState.pieces = [];
      els.aaLibList.innerHTML = '';
      if (els.aaLibPreview) els.aaLibPreview.value = '';
      if (els.aaLibPieces) els.aaLibPieces.innerHTML = '';
    }
    const q = els.aaLibSearch ? els.aaLibSearch.value.trim() : '';
    const cat = els.aaLibCat ? els.aaLibCat.value : '';
    try {
      const res = await api.aalibList({ q: q, cat: cat, offset: aaLibState.offset, limit: 100 });
      aaLibState.total = res.total || 0;
      aaLibState.offset += (res.items || []).length;
      renderAaLibList(res.items || []);
      if (els.aaLibProgress) {
        els.aaLibProgress.textContent = '共 ' + aaLibState.total + ' 组，已显示 ' + aaLibState.offset + ' 组' + (cat ? '（分类：' + cat + '）' : '');
      }
    } catch (e) {
      if (els.aaLibProgress) els.aaLibProgress.textContent = '加载失败：' + ((e && e.message) || e);
    }
  }

  function renderAaLibPieces(items) {
    const box = els.aaLibPieces;
    if (!box) return;
    box.innerHTML = '';
    items.forEach((item, idx) => {
      const b = document.createElement('div');
      b.className = 'aa-lib-piece';
      b.setAttribute('data-idx', String(idx));
      const idEl = document.createElement('span');
      idEl.className = 'aa-lib-piece-idx';
      idEl.textContent = '#' + (idx + 1);
      const prevEl = document.createElement('span');
      prevEl.className = 'aa-lib-piece-prev';
      const first = String(item.text || '').split('\n').find((l) => l.trim()) || '';
      prevEl.textContent = (item.name ? '【' + item.name + '】' : '') + first.trim().slice(0, 36);
      const ren = document.createElement('button');
      ren.type = 'button';
      ren.className = 'aa-lib-rename';
      ren.textContent = '✎';
      ren.title = '重命名此 AA';
      ren.addEventListener('click', (ev) => { ev.stopPropagation(); renameAaLibPiece(item); });
      b.appendChild(idEl);
      b.appendChild(prevEl);
      b.appendChild(ren);
      b.addEventListener('click', () => selectAaLibPiece(idx));
      box.appendChild(b);
    });
  }

  function selectAaLibPiece(idx) {
    if (!aaLibState.pieces || !aaLibState.pieces.length) return;
    const i = Math.max(0, Math.min(aaLibState.pieces.length - 1, idx));
    aaLibState.pieceIndex = i;
    const item = aaLibState.pieces[i];
    if (els.aaLibPreview) els.aaLibPreview.value = item.text || '';
    if (els.aaLibPieces) {
      for (const el of els.aaLibPieces.querySelectorAll('.aa-lib-piece')) {
        el.classList.toggle('active', el.getAttribute('data-idx') === String(i));
      }
    }
    if (els.aaLibProgress) {
      els.aaLibProgress.textContent = '第 ' + (i + 1) + ' / ' + aaLibState.pieces.length + ' 条'
        + (item.name ? '（' + item.name + '）' : '') + '（↑/↓ 也可切换）';
    }
  }

  async function renameAaLibPiece(item) {
    const res = await showModal({
      title: '重命名此 AA',
      fields: [{ name: 'v', label: '新名称（留空恢复为编号）', value: item.name || '' }],
      okText: '保存'
    });
    if (!res) return;
    const ok = await api.aalibRenamePiece({ id: aaLibState.selected, index: item.index, name: res.v });
    if (!ok || !ok.ok) { showToast('重命名失败'); return; }
    await selectAaLibGroup(aaLibState.selected);
  }

  async function selectAaLibGroup(id) {
    aaLibState.selected = id;
    if (els.aaLibList) {
      for (const el of els.aaLibList.querySelectorAll('.aa-lib-item')) {
        el.classList.toggle('active', el.getAttribute('data-id') === id);
      }
    }
    try {
      const res = await api.aalibPieces({ id: id, limit: 300 });
      const items = res.items || [];
      aaLibState.pieces = items;
      aaLibState.pieceIndex = 0;
      renderAaLibPieces(items);
      selectAaLibPiece(0);
      if (!items.length && els.aaLibProgress) {
        els.aaLibProgress.textContent = '0 条' + (res.error ? '（' + res.error + '）' : '');
      }
    } catch (e) { /* ignore */ }
  }
  function insertAaLibText(text) {
    if (!text) return;
    const doc = els.iframe.contentDocument;
    if (!doc) return;
    const parts = String(text).replace(/\r\n?/g, '\n').split('\n');
    const nodes = [];
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) nodes.push(doc.createElement('br'));
      if (parts[i]) nodes.push(doc.createTextNode(parts[i]));
    }
    if (insertNodesAtSelection(nodes)) {
      markDirty();
      flushHistory();
      showToast('已插入 AA');
    }
  }

  async function newAaLibGroup() {
    try { api.debugLog('[aalib] newGroup click'); } catch (e) { /* ignore */ }
    const input = els.aaLibNewGroupName;
    const name = input ? input.value.trim() : '';
    let r = null;
    try {
      r = await api.aalibAddGroup({ name: name });
    } catch (e) {
      try { api.debugLog('[aalib] addGroup error: ' + ((e && e.message) || e)); } catch (e2) { /* ignore */ }
      showToast('新建失败：' + ((e && e.message) || e));
      return;
    }
    try { api.debugLog('[aalib] addGroup result ' + JSON.stringify(r)); } catch (e) { /* ignore */ }
    if (!r || !r.ok) { showToast('新建失败'); return; }
    if (input) input.value = '';
    await refreshAaLibInfo();
    await loadAaLibPage(true);
    await selectAaLibGroup(r.group.id);
    showToast('已新建分组：' + (r.group.name || ''));
  }

  async function addAaLibPiece() {
    if (!aaLibState.selected) { showToast('请先在左侧选中一个自建分组（可先点「新建分组」）'); return; }
    if (!String(aaLibState.selected).startsWith('usr-')) { showToast('只能添加到自建分组：请先点「新建分组」'); return; }
    let text = els.aaLibNewText ? els.aaLibNewText.value : '';
    if (!text.trim()) {
      try { text = await navigator.clipboard.readText(); } catch (e) { text = ''; }
    }
    if (!text.trim()) { showToast('请把 AA 粘贴到新增框里，或先复制 AA 到剪贴板'); return; }
    const r = await api.aalibAddPiece({ id: aaLibState.selected, text: text });
    if (!r || !r.ok) { showToast('添加失败：' + ((r && r.error) || '')); return; }
    if (els.aaLibNewText) els.aaLibNewText.value = '';
    await selectAaLibGroup(aaLibState.selected);
    showToast('已添加 AA（该组共 ' + (r.count || '') + ' 条）');
  }

  async function pickAaLibDir() {
    try {
      const r = await api.aalibChooseDir();
      if (!r || !r.ok) return;
      await refreshAaLibInfo();
      if (!r.hasIndex) showToast('目录里没有 index.json（请选择包含 aa-lib/index.json 的目录）');
      else showToast('已切换 AA 库目录');
    } catch (e) { showToast('选择目录失败'); }
  }

  async function loadAaLibCats() {
    if (!els.aaLibCat) return;
    try {
      const cats = await api.aalibCats();
      const cur = els.aaLibCat.value;
      els.aaLibCat.innerHTML = '<option value="">全部分类</option>';
      for (const c of cats || []) {
        const opt = document.createElement('option');
        opt.value = c.name;
        opt.textContent = c.name + '（' + c.count + '）';
        els.aaLibCat.appendChild(opt);
      }
      els.aaLibCat.value = cur || '';
    } catch (e) { /* ignore */ }
  }

  async function refreshAaLibInfo() {
    if (!els.aaLibProgress) return;
    try {
      const info = await api.aalibInfo();
      if (!info || !info.available) {
        let hint = 'AA 库未安装：缺少 aa-lib 目录（可点「选择库目录」，或直接自建分组）';
        const cands = (info && info.candidates) || [];
        const hit = cands.filter((x) => x.index).map((x) => x.path);
        if (hit.length) hint += '（已找到 index.json：' + hit[0] + '，请重启程序）';
        else if (cands.length) hint += '（查找过：' + cands.map((x) => x.path).join('；') + '）';
        els.aaLibProgress.textContent = hint;
        return;
      }
      const parts = ['库：' + info.groups + ' 组 / ' + info.pieces + ' 条'];
      if (info.customGroups) parts.push('自建 ' + info.customGroups + ' 组');
      if (info.dir) parts.push(info.dir);
      else parts.push('（未加载内置库，可「选择库目录」或「新建分组」）');
      els.aaLibProgress.textContent = parts.join(' · ');
      await loadAaLibCats();
      if (aaLibState.total === 0) await loadAaLibPage(true);
    } catch (e) { /* ignore */ }
  }

  function openAaLibDialog() {
    ensureAaLibSigs();
    if (els.aaLibBackdrop) els.aaLibBackdrop.classList.remove('hidden');
    refreshAaLibInfo();
  }

  function closeAaLibDialog() {
    if (els.aaLibBackdrop) els.aaLibBackdrop.classList.add('hidden');
  }

  function bindAaLib() {
    if (!els.aaLibBackdrop) return;
    if (els.aaLibCloseBtn) els.aaLibCloseBtn.addEventListener('click', closeAaLibDialog);
    if (els.aaLibX) els.aaLibX.addEventListener('click', closeAaLibDialog);
    els.aaLibBackdrop.addEventListener('mousedown', (ev) => { if (ev.target === els.aaLibBackdrop) closeAaLibDialog(); });
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (els.aaLibBackdrop && !els.aaLibBackdrop.classList.contains('hidden')) { ev.preventDefault(); ev.stopPropagation(); closeAaLibDialog(); }
    }, true);
    if (els.aaLibSearchBtn) els.aaLibSearchBtn.addEventListener('click', () => loadAaLibPage(true));
    if (els.aaLibSearch) {
      els.aaLibSearch.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); loadAaLibPage(true); }
      });
    }
    if (els.aaLibMoreBtn) els.aaLibMoreBtn.addEventListener('click', () => loadAaLibPage(false));
    if (els.aaLibCat) els.aaLibCat.addEventListener('change', () => loadAaLibPage(true));
    if (els.aaLibNewGroupBtn) els.aaLibNewGroupBtn.addEventListener('click', newAaLibGroup);
    if (els.aaLibAddAaBtn) els.aaLibAddAaBtn.addEventListener('click', addAaLibPiece);
    if (els.aaLibPickDirBtn) els.aaLibPickDirBtn.addEventListener('click', pickAaLibDir);
    els.aaLibBackdrop.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
      const tag = ev.target && ev.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      ev.preventDefault();
      selectAaLibPiece((aaLibState.pieceIndex || 0) + (ev.key === 'ArrowDown' ? 1 : -1));
    });
    if (els.aaLibCopyBtn) {
      els.aaLibCopyBtn.addEventListener('click', async () => {
        const text = els.aaLibPreview ? els.aaLibPreview.value : '';
        if (!text) return;
        try { await navigator.clipboard.writeText(text); showToast('已复制 AA'); }
        catch (e) { showToast('复制失败'); }
      });
    }
    if (els.aaLibInsertBtn) {
      els.aaLibInsertBtn.addEventListener('click', () => insertAaLibText(els.aaLibPreview ? els.aaLibPreview.value : ''));
    }
    if (els.aaDiffLimit) {
      const saved = parseInt(localStorage.getItem('ng.aaDiffLimit'), 10);
      if (Number.isFinite(saved)) {
        state.aaDiffLimit = Math.max(0, Math.min(999, saved));
        els.aaDiffLimit.value = String(state.aaDiffLimit);
      } else {
        state.aaDiffLimit = 10;
        els.aaDiffLimit.value = '10';
      }
      els.aaDiffLimit.addEventListener('change', () => {
        const n = Math.max(0, Math.min(999, parseInt(els.aaDiffLimit.value, 10) || 0));
        state.aaDiffLimit = n;
        els.aaDiffLimit.value = String(n);
        try { localStorage.setItem('ng.aaDiffLimit', String(n)); } catch (e) { /* ignore */ }
        if (state.aaMode) highlightAllAa().catch(() => {});
      });
    }
    setTimeout(() => { ensureAaLibSigs(); }, 2500);
  }

  // ------------------------------------------------------------ 命令分发

  const commands = {
    'file.new': () => newDocument(),
    'file.open': () => openDocument(),
    'file.openUrl': () => openUrl(),
    'file.save': () => saveDocument(false),
    'file.saveAs': () => saveDocument(true),
    'file.exportEpub': () => exportEpub(),
    'edit.find': () => showFindBar(),
    'edit.undo': () => editorUndo(),
    'edit.redo': () => editorRedo(),
    'edit.cut': () => { if (state.mode === 'wysiwyg') execCommand('cut'); },
    'edit.copy': () => { if (state.mode === 'wysiwyg') execCommand('copy'); },
    'edit.paste': () => { if (state.mode === 'wysiwyg') execCommand('paste'); },
    'edit.selectAll': () => {
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) { try { ae.select(); } catch (e) { /* ignore */ } return; }
      if (state.mode === 'wysiwyg') execCommand('selectAll');
    },
    'format.bold': () => { if (state.mode === 'wysiwyg') execCommand('bold'); },
    'format.italic': () => { if (state.mode === 'wysiwyg') execCommand('italic'); },
    'format.underline': () => { if (state.mode === 'wysiwyg') execCommand('underline'); },
    'format.strike': () => { if (state.mode === 'wysiwyg') execCommand('strikeThrough'); },
    'format.p': () => { if (state.mode === 'wysiwyg') setBlockFormat('p'); },
    'format.h1': () => { if (state.mode === 'wysiwyg') setBlockFormat('h1'); },
    'format.h2': () => { if (state.mode === 'wysiwyg') setBlockFormat('h2'); },
    'format.h3': () => { if (state.mode === 'wysiwyg') setBlockFormat('h3'); },
    'format.ul': () => { if (state.mode === 'wysiwyg') execCommand('insertUnorderedList'); },
    'format.ol': () => { if (state.mode === 'wysiwyg') execCommand('insertOrderedList'); },
    'format.left': () => { if (state.mode === 'wysiwyg') execCommand('justifyLeft'); },
    'format.center': () => { if (state.mode === 'wysiwyg') execCommand('justifyCenter'); },
    'format.right': () => { if (state.mode === 'wysiwyg') execCommand('justifyRight'); },
    'format.justify': () => { if (state.mode === 'wysiwyg') execCommand('justifyFull'); },
    'format.remove': () => { if (state.mode === 'wysiwyg') execCommand('removeFormat'); },
    'format.ruby': () => { if (state.mode === 'wysiwyg') promptRuby(); },
    'insert.link': () => insertLink(),
    'insert.image': () => insertImage(),
    'insert.table': () => insertTable(),
    'insert.hr': () => { if (state.mode === 'wysiwyg') execCommand('insertHorizontalRule'); },
    'view.toggleStylePanel': () => toggleStylePanel(),
    'view.aaLib': () => openAaLibDialog(),
    'view.transTerms': () => openTermsTab(),
    'view.transPanel': () => openCompareTab(),
    'view.aaReplace': () => aaReplaceOpen(),
    'view.toggleShot': () => setShotMode(!state.shotMode),
    'view.toggleAaFont': () => setAaFont(!state.aaFont),
    'view.setAaLineHeight': () => promptAaLineHeight(),
    'view.standardizeAA': () => standardizeAA(),
    'view.toggleSource': () => toggleSource(),
    'view.reload': () => { if (state.mode === 'source') loadDocument(state.cm.getValue(), state.baseHref); },
    'help.about': () => showAbout()
  };

  function dispatch(command) {
    const fn = commands[command];
    if (fn) fn();
    else { try { api.debugLog('[cmd] unknown: ' + command); } catch (eD) { /* ignore */ } }
  }

  // ------------------------------------------------------------ 事件绑定

  els.iframe.addEventListener('load', onFrameLoad);

  els.toggleSource.addEventListener('click', () => dispatch('view.toggleSource'));

  // 工具栏按钮：mousedown 阻止默认，保证点击时编辑区焦点/选区不丢
  const tbEl = document.getElementById('toolbar');
  if (tbEl) {
    tbEl.addEventListener('mousedown', (e) => {
      if (e.target.closest && e.target.closest('button')) e.preventDefault();
    });
  }
  // 所有带 data-cmd 的按钮：直接绑定（不再只靠事件委托）
  const bindDataCmdButtons = () => {
    const list = document.querySelectorAll('button[data-cmd]');
    for (const btn of Array.from(list)) {
      if (btn.__ngCmdBound) continue;
      btn.__ngCmdBound = true;
      btn.addEventListener('click', (ev) => {
        if (btn.id === 'toggleSource') return; // 已单独处理
        ev.__ngCmdHandled = true;
        try { api.debugLog('[cmd] ' + (btn.dataset.cmd || '') + ' panel=' + !!(btn.closest && btn.closest('#stylePanel'))); } catch (eC) { /* ignore */ }
        dispatch(btn.dataset.cmd);
      });
    }
  };
  bindDataCmdButtons();
  // 兜底：动态出现的 data-cmd 按钮
  document.addEventListener('click', (e) => {
    if (e.__ngCmdHandled) return;
    const btn = e.target.closest ? e.target.closest('button[data-cmd]') : null;
    if (!btn) return;
    if (btn.__ngCmdBound) return;
    if (btn.id === 'toggleSource') return;
    dispatch(btn.dataset.cmd);
  });

  els.blockFormat.addEventListener('change', () => {
    if (state.mode !== 'wysiwyg') return;
    setBlockFormat(els.blockFormat.value);
  });

  if (els.foreColor) {
    els.foreColor.addEventListener('input', () => {
      if (state.mode === 'wysiwyg') execCommand('foreColor', els.foreColor.value);
    });
  }
  if (els.hiliteColor) {
    els.hiliteColor.addEventListener('input', () => {
      if (state.mode === 'wysiwyg') execCommand('hiliteColor', els.hiliteColor.value);
    });
  }

  api.onCommand((cmd) => dispatch(cmd));

  // ------------------------------------------------------------ 对外测试接口

  window.__ng = {
    ready: true,
    newDocument: () => newDocument(),
    loadDocument: (html) => loadDocument(html, null),
    styleSelection: (prop, value) => !!wrapSelectionStyle(prop, value),
    addRuby: (text, size, color) => !!addRubyToSelection(text, size, color),
    rubyCount: () => { const d = els.iframe.contentDocument; return d ? d.querySelectorAll('ruby.ng-ruby').length : 0; },
    setBodyHtml: (html) => {
      const doc = els.iframe.contentDocument;
      if (doc && doc.body) doc.body.innerHTML = html;
      markDirty();
      return true;
    },
    getBodyHtml: () => {
      const doc = els.iframe.contentDocument;
      return doc && doc.body ? doc.body.innerHTML : '';
    },
    getDocumentHtml,
    exec: (cmd, val) => execCommand(cmd, val),
    insertHtmlAtCaret: (html) => insertHtmlAtCaret(html),
    insertBlockHtml: (html) => insertBlockHtml(html),
    setBlockFormat: (tag) => setBlockFormat(tag),
    getMode: () => state.mode,
    toggleSource: () => toggleSource(),
    toggleStylePanel: (show) => toggleStylePanel(show),
    setStylePanel: (show) => toggleStylePanel(show),
    panelDock: () => state.panelDock,
    refreshStylePanel: () => updateStylePanel(),
    applyStyle: (prop, value) => applyStyleValue(prop, value),
    getStyleSheetText: () => getDocumentStyles(),
    setStyleSheetText: (css) => applyDocumentStyles(css),
    switchStyleTab: (tab) => switchStyleTab(tab),
    setAaMode: (on) => setAaMode(on),
    setAaFont: (on) => setAaFont(on),
    setAaLineHeight: (px) => applyAaLineHeight(px),
    standardizeAA: () => standardizeAA(),
    aaLineHeightActive: () => { const d = els.iframe.contentDocument; return !!(d && d.getElementById('ng-line-height')); },
    isAaFontForced: () => { const d = els.iframe.contentDocument; return !!(d && d.body && d.body.classList.contains('ng-aa-font')); },
    setShotMode: (on) => setShotMode(on),
    setShotZoom: (z) => applyShotZoom(z),
    shotXValue: () => state.shotX.slice(),
    shotZoomValue: () => state.shotZoom,
    shotLineCount: () => {
      const doc = els.iframe.contentDocument;
      return doc ? doc.querySelectorAll('.ng-shot-line').length : 0;
    },
    shotVLineCount: () => {
      const doc = els.iframe.contentDocument;
      return doc ? doc.querySelectorAll('.ng-shot-vline').length : 0;
    },
    aaFindRun: (line) => { const r = findTextRun(line); return r ? r.text : ''; },
    aaFindAll: (line, opts) => findTextRuns(line, opts).map((r) => r.text),
    aaCustomSelCount: () => (state.aaCustomSel ? state.aaCustomSel.length : 0),
    styleApply: (prop, value) => applyStyleValue(prop, value),
    styleSelectionInfo: () => {
      try {
        const doc = els.iframe.contentDocument;
        const s = doc ? doc.getSelection() : null;
        const live = s && !s.isCollapsed ? String(s).length : 0;
        const saved = savedRange && !savedRange.collapsed ? String(savedRange).length : 0;
        return { live, saved, target: state.styleTarget ? state.styleTarget.tagName.toLowerCase() : null };
      } catch (e) { return { live: 0, saved: 0, target: null }; }
    },
    aaHighlightForTest: (sel, lineIdx) => {
      const doc = els.iframe.contentDocument;
      const el = doc && doc.querySelector(sel);
      if (!el) return 0;
      return highlightAaSegment(el, lineIdx == null ? 0 : lineIdx);
    },
    aaGetHits: () => {
      const doc = els.iframe.contentDocument;
      if (!doc) return [];
      return Array.from(doc.querySelectorAll('.ng-aa-hit')).map((s) => s.textContent);
    },
    aaUnwrapHits: () => { unwrapAaHighlights(); return true; },
    aaOpenForTest: (sel) => {
      const doc = els.iframe.contentDocument;
      const el = doc && doc.querySelector(sel);
      if (!el) return false;
      openAaEditor(el, 0);
      return true;
    },
    aaOpenForTestAt: (sel, lineIdx) => {
      const doc = els.iframe.contentDocument;
      const el = doc && doc.querySelector(sel);
      if (!el) return false;
      openAaEditor(el, lineIdx);
      return true;
    },
    aaGetText: () => (els.aaText ? els.aaText.value : ''),
    aaGetMerged: () => (els.aaTextMerged ? els.aaTextMerged.value : ''),
    aaSetMerged: (t) => { if (els.aaTextMerged) { els.aaTextMerged.value = t; if (aaState) aaState.edited = 'merged'; } },
    aaApply: () => applyAaEdit(),
    aaClose: () => closeAaEditor(),
    exportEpubTest: () => exportEpubTest(),
    getSourceText: () => (state.cm ? state.cm.getValue() : ''),
    isDirty: () => state.dirty,
    selectText: (selector) => {
      const doc = els.iframe.contentDocument;
      if (!doc) return false;
      const el = doc.querySelector(selector);
      if (!el) return false;
      const range = doc.createRange();
      range.selectNodeContents(el);
      const sel = doc.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      els.iframe.contentWindow.focus();
      return true;
    },
    placeCaretAtEnd: (selector) => {
      const doc = els.iframe.contentDocument;
      if (!doc) return false;
      const el = selector ? doc.querySelector(selector) : doc.body;
      if (!el) return false;
      const range = doc.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = doc.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      els.iframe.contentWindow.focus();
      return true;
    }
  };

  // 初始化
  bindStylePanel();
  bindAaReplace();
  bindAaLib();
  bindTransPanel();
  initTermLibs().catch(() => { /* ignore */ });
  bindStyleTabs();
  window.addEventListener('wheel', (ev) => {
    if (!ev.ctrlKey) return;
    const t = ev.target;
    if (!(t && t.closest && t.closest('#pageArea'))) return;
    ev.preventDefault();
    zoomShotByWheel(ev);
  }, { passive: false });
  document.addEventListener('mousedown', () => { if (historyState.timer) flushHistory(); }, true);
  bindShotBar();
  if (els.aaApply) {
    els.aaApply.addEventListener('click', applyAaEdit);
    els.aaCancel.addEventListener('click', closeAaEditor);
    els.aaReDetect.addEventListener('click', reDetectAa);
    els.aaText.addEventListener('input', () => { if (aaState) aaState.edited = 'raw'; });
    els.aaTextMerged.addEventListener('input', () => { if (aaState) aaState.edited = 'merged'; });
    els.aaMergeAll.addEventListener('click', () => {
      if (!aaState) return;
      els.aaTextMerged.value = els.aaTextMerged.value.split('\n').map((s) => s.trim()).join('');
      aaState.edited = 'merged';
      showToast('已合并为一段，应用时会按原宽度回填');
    });
    els.aaBackdrop.addEventListener('mousedown', (e) => { if (e.target === els.aaBackdrop) closeAaEditor(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aaState) { e.preventDefault(); closeAaEditor(); }
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (aaState) return;
    if (!state.aaMode) return;
    setAaMode(false);
  });
  bindContextMenu();
  bindFindBar();
  document.addEventListener('keydown', (ev) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const k = String(ev.key).toLowerCase();
    if (k === 'z' && !ev.shiftKey) {
      ev.preventDefault();
      editorUndo();
      lastUndoKeyAt = Date.now();
      return;
    }
    if (k === 'y' || (k === 'z' && ev.shiftKey)) {
      ev.preventDefault();
      editorRedo();
      lastUndoKeyAt = Date.now();
    }
  }, true);
  try { openTransPanel(); } catch (eOpenTrans) { /* ignore */ }
  setInterval(() => {
    if (!state.dirty || state.mode !== 'wysiwyg' || state.loading) return;
    try {
      api.autosaveWrite({ path: state.filePath, baseHref: state.baseHref || null, html: getDocumentHtml(), at: Date.now() });
    } catch (eAs) { /* ignore */ }
  }, 20000);
  setTimeout(async () => {
    try {
      const d = await api.autosaveRead();
      if (!d || !d.html) return;
      if (d.html === NEW_DOC) { api.autosaveClear(); return; }
      let label = d.path ? String(d.path) : '未命名文档';
      const res = await showModal({
        title: '恢复自动保存',
        html: '<div style="line-height:1.8;font-size:13px;word-break:break-all"><p style="margin:0 0 8px">发现上次未保存的编辑内容：</p><p style="margin:0 0 10px;padding:8px 10px;background:#f5f6f8;border:1px solid #e5e7eb;border-radius:6px;font-family:Consolas,monospace">' + String(label).replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</p><p style="margin:0">要恢复吗？</p></div>',
        okText: '恢复',
        cancelText: '丢弃'
      });
      if (res) {
        loadDocument(d.html, d.baseHref || null);
        state.filePath = d.path || null;
        markDirty();
        updateTitle();
        showToast('已恢复自动保存内容');
      }
      api.autosaveClear();
    } catch (eRec) { /* ignore */ }
  }, 900);
  api.onOpenPath((p) => openPath(p));
  api.onSaveAndQuit(async () => {
    await saveDocument(false);
    if (!state.dirty) api.quit();
  });
  loadDocument(NEW_DOC, null);
  updateTitle();
})();
