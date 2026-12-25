'use strict';

/**
 * NeoGriffon 自动化自检
 * 由 `electron . --selftest` 触发：跑一组编辑/模式切换/序列化检查，
 * 截图输出到 test-output/，全部通过退出码 0。
 */

const fs = require('node:fs');
const path = require('node:path');

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function runSelftest(win, app, info = {}) {
  const outDir = path.join(__dirname, '..', 'test-output');
  fs.mkdirSync(outDir, { recursive: true });

  const results = [];
  const js = (code) => win.webContents.executeJavaScript(code, true);

  const check = async (name, code) => {
    try {
      const value = await js(code);
      results.push({ name, ok: value === true, value });
    } catch (e) {
      results.push({ name, ok: false, error: String((e && e.message) || e) });
    }
  };

  await delay(1500);

  await check('渲染器已初始化', 'typeof window.__ng === "object"');
  await check('预加载桥 ngApi 可用', 'typeof window.ngApi === "object" && typeof window.ngApi.openFile === "function"');
  await check('CodeMirror 已加载', 'typeof window.CodeMirror === "function"');
  await check('AA 识别核心已加载', 'typeof window.NGAaCore === "object" && typeof window.NGAaCore.findTextRun === "function"');
  await check('编辑区就绪（designMode 已开启）', `(() => {
    const d = document.getElementById('editor').contentDocument;
    return !!d && d.designMode === 'on' && !!d.body;
  })()`);

  await check('新建文档模板', `(() => {
    window.__ng.newDocument();
    return true;
  })()`);
  await delay(600);
  await check('新建后正文包含标题', `window.__ng.getBodyHtml().includes('未命名文档')`);

  await check('写入正文', `(() => {
    window.__ng.setBodyHtml('<p>Hello NeoGriffon</p>');
    return window.__ng.getBodyHtml().includes('Hello NeoGriffon');
  })()`);

  await check('加粗命令生效', `(() => {
    window.__ng.setBodyHtml('<p>测试文本</p>');
    const selected = window.__ng.selectText('p');
    window.__ng.exec('bold');
    const html = window.__ng.getBodyHtml();
    return selected && /<(b|strong)[\\s>]/i.test(html);
  })()`);

  await check('标题格式命令生效', `(() => {
    window.__ng.setBodyHtml('<p>标题测试</p>');
    window.__ng.selectText('p');
    window.__ng.setBlockFormat('h1');
    return /<h1[\\s>]/i.test(window.__ng.getBodyHtml());
  })()`);

  await check('序列化包含 DOCTYPE 且剔除注入节点', `(() => {
    const html = window.__ng.getDocumentHtml();
    return html.startsWith('<!DOCTYPE') && !html.includes('data-ng');
  })()`);

  await check('切换到源代码视图', `(() => { window.__ng.setBodyHtml('<p>源码测试</p>'); window.__ng.toggleSource(); return true; })()`);
  await delay(700);
  await check('源代码视图内容正确', `window.__ng.getMode() === 'source' && window.__ng.getSourceText().includes('源码测试')`);

  await check('切回所见即所得', `(() => { window.__ng.toggleSource(); return true; })()`);
  await delay(900);
  await check('切回后内容保留', `window.__ng.getMode() === 'wysiwyg' && window.__ng.getBodyHtml().includes('源码测试')`);

  await check('插入表格 HTML 结构', `(() => {
    window.__ng.setBodyHtml('<p>表格前</p>');
    window.__ng.placeCaretAtEnd('p');
    window.__ng.insertBlockHtml('<table border="1"><tr><td>甲</td><td>乙</td></tr></table>');
    return window.__ng.getBodyHtml().includes('<table');
  })()`);

  await check('样式面板可打开', `(() => {
    window.__ng.toggleStylePanel(true);
    const panel = document.getElementById('stylePanel');
    return panel && !panel.classList.contains('hidden');
  })()`);

  await check('样式面板识别选中元素', `(() => {
    window.__ng.setBodyHtml('<p>样式测试</p>');
    window.__ng.selectText('p');
    window.__ng.refreshStylePanel();
    const hint = document.getElementById('spSelection');
    return !!hint && hint.textContent.indexOf('p') >= 0;
  })()`);

  await check('样式面板改样式生效', `(() => {
    window.__ng.selectText('p');
    window.__ng.refreshStylePanel();
    window.__ng.applyStyle('color', '#ff0000');
    const html = window.__ng.getBodyHtml();
    return html.indexOf('color') >= 0 && (html.indexOf('rgb(255, 0, 0)') >= 0 || html.indexOf('#ff0000') >= 0);
  })()`);

  await check('样式面板可关闭', `(() => {
    window.__ng.toggleStylePanel(false);
    const panel = document.getElementById('stylePanel');
    return panel && panel.classList.contains('hidden');
  })()`);

  await check('AA 模式可切换', `(() => {
    window.__ng.setAaMode(true);
    const on = document.body.classList.contains('aa-mode');
    window.__ng.setAaMode(false);
    const off = !document.body.classList.contains('aa-mode');
    return on && off;
  })()`);

  await check('AA 文字识别', `(() => {
    const P = '／＼／＼／＼／＼／＼／＼　';
    const r1 = window.__ng.aaFindRun(P + '普通ならできないだろうね。');
    const r2 = window.__ng.aaFindRun('／＼＿|＿|／');
    const r3 = window.__ng.aaFindRun(P + '無惨様の回避【1D100:11】');
    const r4 = window.__ng.aaFindRun(P + 'ヴィンテド・ファイヤ');
    const r5 = window.__ng.aaFindRun(P + '『多元重奏飽和砲撃』！！');
    const r6 = window.__ng.aaFindRun(P + '…………っ！！');
    const r7 = window.__ng.aaFindRun(P + '死ね。');
    const r8 = window.__ng.aaFindRun(P + '【そうして無惨が狙ったのは――――】');
    const r9 = window.__ng.aaFindRun(P + '魔王の力【10D100:510(68+97+49+13+64+17+13+90+8+91)】');
    const r10 = window.__ng.aaFindRun(P + '今も寝たきりであるという”嘘”を信じ込んでいたのです。');
    const r11 = window.__ng.aaFindRun('・雑談は基本自由ですが、>4900 を超えたら、次スレが立つまで自重して下さい');
    const r12 = window.__ng.aaFindRun('　　　　　　　　　　　　　でもそうやって自分より弱い相手に執着しては伴侶にし、');
    const r13 = window.__ng.aaFindRun(P + '欲望に負けた貴様の落ちる場所は俺と同じ地獄のみ。なれど――――');
    const r14 = window.__ng.aaFindRun(P + '――――あ。す、すみません。私も、知らぬこととはいえ……懐かしさから嬉々として');
    const r15 = window.__ng.aaFindRun(P + '意識：ディエゴっぶ！はざあ');
    const r16 = window.__ng.aaFindRun(P + 'ゴハッ！？');
    const r17 = window.__ng.aaFindRun(P + '　　　　！！！！！！！？？？？？？？');
    const r18 = window.__ng.aaFindRun(P + 'i:i:i二二二二二二二二i:ij{二二二');
    const r19 = window.__ng.aaFindRun(P + '真名、凍結展開。これは多くの道、多くの願いを受けた幻想の城───呼応せよ！');
    const r20 = window.__ng.aaFindRun(P + '事象・照準固定 ───私は、それが輝くさまを視ない！');
    const r21 = window.__ng.aaFindRun(P + 'ニニニニニニニニニ');
    return r1 === '普通ならできないだろうね。'
      && r2 === ''
      && r3 === '無惨様の回避【1D100:11】'
      && r4 === 'ヴィンテド・ファイヤ'
      && r5 === '『多元重奏飽和砲撃』！！'
      && r6 === '…………っ！！'
      && r7 === '死ね。'
      && r8 === '【そうして無惨が狙ったのは――――】'
      && r9 === '魔王の力【10D100:510(68+97+49+13+64+17+13+90+8+91)】'
      && r10 === '今も寝たきりであるという”嘘”を信じ込んでいたのです。';
  })()`);

  await check('AA 原地高亮识别文字', `(() => {
    window.__ng.setAaMode(true);
    window.__ng.setBodyHtml('<div id="aatest">／＼／＼／＼／＼／＼　普通ならできない<br>＿＿＿＿＿＿＿＿＿＿　だろうね。そして<br>＼＼／／＼＼／／＼＼／／　可能になる。</div>');
    const n = window.__ng.aaHighlightForTest('#aatest', 0);
    const all = window.__ng.aaGetHits().join('');
    return n >= 2 && all.indexOf('普通ならできない') >= 0 && all.indexOf('可能になる') >= 0;
  })()`);

  await check('AA 只允许编辑圈选文字', `(() => {
    const doc = document.getElementById('editor').contentDocument;
    const body = doc.body;
    const hits = Array.from(doc.querySelectorAll('.ng-aa-hit'));
    return doc.designMode === 'off'
      && body.classList.contains('aa-lock')
      && hits.length > 0
      && hits.every((s) => s.getAttribute('contenteditable') === 'true');
  })()`);

  await check('AA 自动圈出纯文字段', `(() => {
    window.__ng.setAaMode(false);
    window.__ng.setBodyHtml('<div id="aatextonly">　　　　　　　　　　長い文章です<br>　　　　　　　　　　続きの文章です<br>　　　　　　　　　　最後の文章です</div>');
    window.__ng.setAaMode(true);
    const hits = window.__ng.aaGetHits().join('');
    window.__ng.setAaMode(false);
    return hits.indexOf('長い文章です') >= 0
      && hits.indexOf('続きの文章です') >= 0
      && hits.indexOf('最後の文章です') >= 0;
  })()`);
  await check('注音默认字号 14px', `(() => {
    window.__ng.setBodyHtml('<div id="rubydef">默认字号测试</div>');
    const doc = document.getElementById('editor').contentDocument;
    const tn = doc.getElementById('rubydef').firstChild;
    const r = doc.createRange();
    r.setStart(tn, 0);
    r.setEnd(tn, 2);
    const sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    window.__ng.addRuby('でふぉると');
    const rt = doc.querySelector('ruby.ng-ruby rt');
    return !!rt && rt.style.fontSize === '14px';
  })()`);
  await check('注音颜色可设置', `(() => {
    window.__ng.setBodyHtml('<div id="rubycolor">颜色测试文字</div>');
    const doc = document.getElementById('editor').contentDocument;
    const div = doc.getElementById('rubycolor');
    const tn = div.firstChild;
    const r = doc.createRange();
    r.setStart(tn, 0);
    r.setEnd(tn, 2);
    const sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    window.__ng.addRuby('いみ', 10, '#ff0000');
    const rt = doc.querySelector('ruby.ng-ruby rt');
    return !!rt && rt.style.color === 'rgb(255, 0, 0)';
  })()`);
  await check('AA 段内碎片不误圈', `(() => {
    window.__ng.setAaMode(false);
    const A = '／＼';
    const frag = A.repeat(6) + '\u3000' + 'でしょ';
    const t1 = A.repeat(20) + '\u3000' + '不可能です。体の病なら論理、切除すれば治療できます。';
    const t2 = A.repeat(20) + '\u3000' + 'しかし心の病はそうではない。残酷なことですが、';
    window.__ng.setBodyHtml('<div id="aafrag">' + frag + '<br>' + t1 + '<br>' + t2 + '</div>');
    window.__ng.setAaMode(true);
    const hits = window.__ng.aaGetHits();
    window.__ng.setAaMode(false);
    return hits.length === 2 && hits.join('').indexOf('でしょ') < 0;
  })()`);
  await check('AA 跨行选择不出圈', `(() => {
    window.__ng.setAaMode(false);
    window.__ng.setBodyHtml('<div id="aasel">／＼／＼／＼／＼／＼　第一行文字<br>＿＿＿＿＿＿＿＿＿＿　第二行文字<br>＼＼／／＼＼／／＼＼／／　第三行文字</div>');
    window.__ng.setAaMode(true);
    const doc = document.getElementById('editor').contentDocument;
    const hits = Array.from(doc.querySelectorAll('.ng-aa-hit'));
    if (hits.length < 2) return false;
    const r = doc.createRange();
    r.setStart(hits[0].firstChild, 0);
    const last = hits[hits.length - 1];
    r.setEnd(last.lastChild, last.lastChild.nodeValue.length);
    const sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    doc.dispatchEvent(new doc.defaultView.Event('selectionchange'));
    const custom = window.__ng.aaCustomSelCount();
    const nativeGone = doc.getSelection().rangeCount === 0 || doc.getSelection().isCollapsed;
    window.__ng.setAaMode(false);
    return custom >= 2 && nativeGone;
  })()`);
  await check('AA 模式上下键切换圈选', `(() => {
    window.__ng.setAaMode(false);
    window.__ng.setBodyHtml('<div id="aakey">／＼／＼／＼／＼／＼　第一行文字<br>＿＿＿＿＿＿＿＿＿＿　第二行文字</div>');
    window.__ng.setAaMode(true);
    const doc = document.getElementById('editor').contentDocument;
    const hits = Array.from(doc.querySelectorAll('.ng-aa-hit'));
    if (hits.length < 2) return false;
    const r = doc.createRange();
    r.selectNodeContents(hits[0]);
    r.collapse(true);
    const sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    const EV = doc.defaultView.KeyboardEvent;
    doc.dispatchEvent(new EV('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    const now = doc.getSelection();
    const inSecond = !!now && now.rangeCount > 0 && hits[1].contains(now.getRangeAt(0).startContainer);
    window.__ng.setAaMode(false);
    return inSecond;
  })()`);
  await check('AA 圈选后可从圈外框选', `(() => {
    window.__ng.setAaMode(true);
    window.__ng.setBodyHtml('<div id="aadrag">／＼／＼／＼／＼／＼　普通ならできない</div>');
    window.__ng.aaHighlightForTest('#aadrag', 0);
    const doc = document.getElementById('editor').contentDocument;
    const hit = doc.querySelector('.ng-aa-hit');
    if (!hit) return false;
    const rect = hit.getBoundingClientRect();
    const EV = doc.defaultView.MouseEvent;
    const x1 = Math.round(rect.left - 20);
    const x2 = Math.round(rect.left + rect.width * 0.45);
    const y1 = Math.max(2, Math.round(rect.top - 20));
    const y2 = Math.round(rect.bottom + 20);
    const fire = (type, x, y) => doc.dispatchEvent(new EV(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1 }));
    fire('mousedown', x1, y1);
    fire('mousemove', x2, y2);
    fire('mouseup', x2, y2);
    const sel = doc.getSelection();
    const text = sel ? String(sel.toString()).replace(/\\s/g, '') : '';
    const full = String(hit.textContent || '').replace(/\\s/g, '');
    window.__ng.setAaMode(false);
    return text.length > 0 && full.indexOf(text) >= 0 && text.length < full.length;
  })()`);
  await check('AA 按空行分段只圈本段', `(() => {
    window.__ng.setBodyHtml('<div id="aatest3">／＼／＼／＼／＼／＼　第一段的文字です。<br>／＼／＼／＼／＼／＼<br><br>／＼／＼／＼／＼／＼　第二段的文字です。<br>／＼／＼／＼／＼／＼</div>');
    const n = window.__ng.aaHighlightForTest('#aatest3', 3);
    const all = window.__ng.aaGetHits().join('');
    return n >= 1 && all.indexOf('第二段的文字') >= 0 && all.indexOf('第一段的文字') < 0;
  })()`);

  await check('样式可只作用于选中字符', `(() => {
    window.__ng.setBodyHtml('<div id="styletest">一部分文字另一部分</div>');
    const doc = document.getElementById('editor').contentDocument;
    const tn = doc.getElementById('styletest').firstChild;
    const r = doc.createRange();
    r.setStart(tn, 0);
    r.setEnd(tn, 3);
    const sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    const ok = window.__ng.styleSelection('color', 'rgb(255, 0, 0)');
    const span = doc.querySelector('span.ng-style-span');
    return ok && !!span && span.style.color !== ''
      && span.textContent.length > 0 && span.textContent.length < 10;
  })()`);

  await check('注音不改变行距', `(() => {
    window.__ng.setBodyHtml('<div id="rubytest">测试注音文字</div>');
    const doc = document.getElementById('editor').contentDocument;
    const div = doc.getElementById('rubytest');
    const tn = div.firstChild;
    const r = doc.createRange();
    r.setStart(tn, 0);
    r.setEnd(tn, 2);
    const sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    const before = div.getBoundingClientRect().height;
    window.__ng.addRuby('ちゅういん', 10);
    const ruby = doc.querySelector('ruby.ng-ruby');
    const rt = ruby ? ruby.querySelector('rt') : null;
    const after = div.getBoundingClientRect().height;
    return !!ruby && !!rt && rt.textContent === 'ちゅういん'
      && rt.style.position === 'absolute'
      && rt.style.textAlign === 'center'
      && rt.style.fontSize === '10px'
      && rt.style.color === 'rgb(0, 0, 0)'
      && Math.abs(after - before) < 1;
  })()`);
  await check('AA 中文译文与列表项识别', `(() => {
    const P = '／＼／＼／＼／＼／＼　　';
    const a = window.__ng.aaFindRun(P + '……你就是那个把我与征服王伊斯坎达尔进行最棒的战争的计划给毁掉，');
    const b = window.__ng.aaFindRun(P + '迪亚哥·布兰度确实是个');
    const c = window.__ng.aaFindRun('　　　　　　　　' + '4.试一试'); // 低列选项行不是 AA 文本，应不识别
    const d = window.__ng.aaFindRun(P + '淡淡i淡i:淡');
    const e = window.__ng.aaFindRun(P + '森森森森森森');
    return a && a.indexOf('计划给毁掉') >= 0 && b && b.indexOf('布兰度确实是个') >= 0 && c === '' && d === '' && e === '';
  })()`);
  await check('AA 一行两段文字都识别', `(() => {
    const P = '／＼／＼／＼／＼／＼　　';
    const list = window.__ng.aaFindAll(P + 'なんや、たったそれだけな……？　　つまらん理由やなぁ。');
    return list.length === 2 && list[0].indexOf('なんや') >= 0 && list[1].indexOf('つまらん') >= 0;
  })()`);
  await check('AA 模式自动圈出全部文字', `(() => {
    window.__ng.setAaMode(false);
    window.__ng.setBodyHtml('<div id="aaauto">／＼／＼／＼／＼／＼　自動で圈出<br>＿＿＿＿＿＿＿＿＿＿　全部文字です<br>＼＼／／＼＼／／＼＼／／　三行目です</div>');
    window.__ng.setAaMode(true);
    const hits = window.__ng.aaGetHits();
    const joined = hits.join('');
    return hits.length >= 2 && joined.indexOf('自動で圈出') >= 0 && joined.indexOf('三行目です') >= 0;
  })()`);
  await check('AA 退出模式清除高亮', `(() => {
    window.__ng.setAaMode(false);
    return window.__ng.aaGetHits().length === 0;
  })()`);
  await check('分割截图：默认右线 1000px', `(() => {
    window.__ng.setShotMode(true);
    const x = window.__ng.shotXValue();
    window.__ng.setShotMode(false);
    return Array.isArray(x) && x[0] === 0 && x[1] === 1000;
  })()`);
  await check('分割截图：缩放可调', `(() => {
    window.__ng.setShotMode(true);
    window.__ng.setShotZoom(0.5);
    const z = window.__ng.shotZoomValue();
    const t = document.getElementById('editor').style.transform;
    window.__ng.setShotZoom(1);
    window.__ng.setShotMode(false);
    const t2 = document.getElementById('editor').style.transform;
    return z === 0.5 && t.indexOf('scale') >= 0 && t2 === '';
  })()`);
  await check('分割截图：Ctrl+滚轮缩放', `(() => {
    window.__ng.setShotMode(true);
    const doc = document.getElementById('editor').contentDocument;
    const EV = doc.defaultView.WheelEvent;
    doc.dispatchEvent(new EV('wheel', { ctrlKey: true, deltaY: -100, bubbles: true, cancelable: true }));
    const zoomedIn = window.__ng.shotZoomValue();
    doc.dispatchEvent(new EV('wheel', { ctrlKey: true, deltaY: 100, bubbles: true, cancelable: true }));
    const zoomedOut = window.__ng.shotZoomValue();
    window.__ng.setShotZoom(1);
    window.__ng.setShotMode(false);
    return zoomedIn === 1.1 && zoomedOut === 1;
  })()`);
  await check('样式面板默认左侧停靠', `(() => {
    const panel = document.getElementById('stylePanel');
    return !!(panel && !panel.classList.contains('hidden')
      && panel.classList.contains('dock-left')
      && window.__ng.panelDock() === 'left');
  })()`);

  await check('样式面板可收起/恢复', `(() => {
    window.__ng.setStylePanel(false);
    const hidden = document.getElementById('stylePanel').classList.contains('hidden');
    window.__ng.setStylePanel(true);
    const panel = document.getElementById('stylePanel');
    return hidden && !panel.classList.contains('hidden') && window.__ng.panelDock() === 'left';
  })()`);
  await check('样式注入互不干扰', `(() => {
    window.__ng.standardizeAA();
    const doc = document.getElementById('editor').contentDocument;
    const main = doc.getElementById('ng-editor-style');
    const lh = doc.getElementById('ng-line-height');
    return !!main && !!lh && main.textContent.indexOf('MS PGothic') >= 0;
  })()`);
  await check('一键标准化生效', `(() => {
    window.__ng.standardizeAA();
    const doc = document.getElementById('editor').contentDocument;
    const lh = doc.defaultView.getComputedStyle(doc.body).lineHeight;
    return lh === '18px' && window.__ng.isAaFontForced() === true;
  })()`);
  await check('AA 行距可调', `(() => {
    window.__ng.setAaLineHeight(20);
    const on = window.__ng.aaLineHeightActive();
    const doc = document.getElementById('editor').contentDocument;
    const lh = doc.defaultView.getComputedStyle(doc.body).lineHeight;
    window.__ng.setAaLineHeight(0);
    const off = window.__ng.aaLineHeightActive();
    return on && off === false && lh === '20px';
  })()`);
  await check('AA 日文字体规则已注入', `(() => {
    window.__ng.setAaFont(true);
    const on = window.__ng.isAaFontForced();
    window.__ng.setAaFont(false);
    const off = window.__ng.isAaFontForced();
    const doc = document.getElementById('editor').contentDocument;
    const hasRule = Array.from(doc.querySelectorAll('style[data-ng]')).some((s) => s.textContent.indexOf('MS PGothic') >= 0);
    return on && !off && hasRule;
  })()`);
  await check('分割截图：分割线可生成且不留残线', `(() => {
    window.__ng.setShotMode(true);
    const on = window.__ng.shotLineCount();
    const vOn = window.__ng.shotVLineCount();
    const bar = document.getElementById('shotBar');
    const barVisible = !!bar && !bar.classList.contains('hidden');
    const btn = document.getElementById('toggleShot');
    const btnOn = !!btn && btn.classList.contains('on');
    window.__ng.setShotMode(true);
    window.__ng.setShotMode(true);
    const vAgain = window.__ng.shotVLineCount();
    window.__ng.setShotMode(false);
    const off = window.__ng.shotLineCount();
    const vOff = window.__ng.shotVLineCount();
    const barHidden = !!bar && bar.classList.contains('hidden');
    const btnOff = !!btn && !btn.classList.contains('on');
    return on >= 2 && vOn === 2 && vAgain === 2 && off === 0 && vOff === 0 && barVisible && barHidden && btnOn && btnOff;
  })()`);
  await check('样式表面板可切换', `(() => {
    window.__ng.toggleStylePanel(true);
    window.__ng.switchStyleTab('css');
    const cssPane = document.getElementById('spCss');
    const propsPane = document.getElementById('spProps');
    return !!cssPane && !cssPane.classList.contains('hidden') && propsPane.classList.contains('hidden');
  })()`);

  await check('样式表编辑生效', `(() => {
    const ok = window.__ng.setStyleSheetText('body { background-color: rgb(250, 250, 250); }');
    const css = window.__ng.getStyleSheetText();
    return ok && css.indexOf('rgb(250, 250, 250)') >= 0;
  })()`);

  await check('打开网址：非法协议被拒绝', `(() => {
    window.__ngUrlResult = null;
    window.ngApi.fetchUrl('ftp://example.com').then((r) => { window.__ngUrlResult = r; }).catch((e) => { window.__ngUrlResult = { error: String(e) }; });
    return true;
  })()`);
  await delay(800);
  await check('打开网址：错误信息返回', `(() => {
    const r = window.__ngUrlResult;
    return !!r && !!r.error;
  })()`);
  await check('EPUB 导出已启动', `(() => {
    window.__ngEpubResult = null;
    window.__ng.exportEpubTest()
      .then((r) => { window.__ngEpubResult = r; })
      .catch((e) => { window.__ngEpubResult = { error: String(e) }; });
    return true;
  })()`);
  await delay(2000);
  await check('EPUB 结构完整', `(() => {
    const r = window.__ngEpubResult;
    if (!r || r.error || !r.files) return false;
    const need = ['mimetype', 'META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/content.xhtml'];
    return need.every((f) => r.files.indexOf(f) >= 0);
  })()`);


  await js(`(() => {
    window.__ng.loadDocument(${JSON.stringify(`<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>示例</title>
<style>
 body{font-family:"Microsoft YaHei",sans-serif;font-size:16px;line-height:1.75;color:#24292f;margin:32px 40px}
 h1{font-size:28px;margin:0 0 12px} h2{font-size:20px;margin:24px 0 8px}
 blockquote{margin:12px 0;padding:8px 16px;border-left:4px solid #d0d7de;color:#57606a;background:#f6f8fa}
 table{border-collapse:collapse} td,th{border:1px solid #d0d7de;padding:6px 12px}
 img{max-width:100%} code{background:#f0f2f5;padding:1px 4px;border-radius:3px}
</style></head>
<body>
<h1>NeoGriffon 示例文档</h1>
<p>这是一个使用现代 Chromium 内核的所见即所得 HTML 编辑器。</p>
<h2>支持的能力</h2>
<ul><li>标题、段落、加粗、斜体、下划线、删除线</li><li>列表、引用、代码块、表格、链接、图片</li><li>源代码视图（CodeMirror）双向同步</li></ul>
<blockquote>换内核完成：渲染引擎从 2017 年的 Gecko 55 换成了 Chromium。</blockquote>
<table><tr><th>项目</th><th>旧内核</th><th>新内核</th></tr>
<tr><td>渲染引擎</td><td>Gecko 55 (2017)</td><td>Chromium（Electron 内置）</td></tr>
<tr><td>XBL / XUL</td><td>依赖</td><td>不再需要</td></tr></table>
<p>行内样式：<code>code</code>、<b>粗体</b>、<i>斜体</i>、<a href="https://example.com">链接</a>。</p>
</body></html>`)}); return true; })()`);
  await delay(900);

  // 截图前把界面恢复成默认状态（关闭样式面板）
  await js(`(() => {
    try { window.__ng.switchStyleTab('props'); window.__ng.toggleStylePanel(false); } catch (e) {}
    return true;
  })()`);
  await delay(400);

  // 截图（窗口默认隐藏，先尝试隐藏截图，不行再显示）
  let shotPath = path.join(outDir, 'screenshot.png');
  try {
    win.show();
    await delay(900);
    const image = await win.webContents.capturePage();
    const png = image.toPNG();
    fs.writeFileSync(shotPath, png);
    results.push({ name: '截图已生成', ok: png.length > 5000, value: png.length + ' bytes' });
  } catch (e) {
    results.push({ name: '截图已生成', ok: false, error: String(e.message || e) });
    shotPath = null;
  }

  const passed = results.filter((r) => r.ok).length;
  const report = {
    time: new Date().toISOString(),
    app: 'NeoGriffon',
    electron: process.versions.electron,
    chromium: process.versions.chrome,
    node: process.versions.node,
    passed,
    total: results.length,
    ok: passed === results.length,
    screenshot: shotPath,
    console: info.recentConsole || [],
    logFile: info.logFile || null,
    results
  };
  fs.writeFileSync(path.join(outDir, 'selftest.json'), JSON.stringify(report, null, 2), 'utf8');

  console.log('====== NeoGriffon 自检 ======');
  for (const r of results) {
    console.log((r.ok ? '  [PASS] ' : '  [FAIL] ') + r.name + (r.ok ? '' : '  -> ' + JSON.stringify(r.error || r.value)));
  }
  console.log(`====== ${passed}/${results.length} 通过 ======`);
  if (shotPath) console.log('截图: ' + shotPath);

  return report.ok ? 0 : 1;
}

module.exports = { runSelftest };
