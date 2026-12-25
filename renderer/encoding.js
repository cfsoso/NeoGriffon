/**
 * NeoGriffon 文本编码识别（主进程 / Node 共用）
 * - 浏览器：可选 window.NGEncoding
 * - Node  ：require('./encoding.js')
 * 支持：UTF-8(BOM) / UTF-16LE/BE / 通过 <meta charset> 识别 Shift_JIS、EUC-JP、GBK 等
 */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.NGEncoding = core;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function normalizeCharset(cs) {
    let s = String(cs || '').toLowerCase().trim();
    if (!s) return '';
    if (s === 'utf8') s = 'utf-8';
    if (s === 'shift-jis' || s === 'sjis' || s === 'x-sjis' || s === 'ms_kanji') s = 'shift_jis';
    if (s === 'eucjp' || s === 'x-euc-jp') s = 'euc-jp';
    if (s === 'gb2312' || s === 'gbk' || s === 'gb18030') s = 'gbk';
    return s;
  }

  function detectCharset(buf) {
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return 'utf-8';
    if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return 'utf-16le';
    if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) return 'utf-16be';
    const head = buf.subarray(0, 4096).toString('latin1');
    const m = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head);
    if (m) return normalizeCharset(m[1]) || 'utf-8';
    return 'utf-8';
  }

  function decodeBuffer(buf) {
    const charset = detectCharset(buf);
    let text = '';
    try {
      if (charset === 'utf-8') {
        let b = buf;
        if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) b = b.subarray(3);
        text = b.toString('utf8');
      } else {
        text = new TextDecoder(charset).decode(buf);
      }
    } catch (e) {
      text = buf.toString('utf8');
    }
    return { charset: charset, text: text };
  }

  function ensureUtf8Meta(html) {
    return String(html)
      .replace(/(<meta[^>]*charset\s*=\s*["']?)([\w-]+)/gi, '$1utf-8')
      .replace(/(charset\s*=\s*)([A-Za-z0-9_-]+)/g, '$1utf-8');
  }

  return {
    normalizeCharset: normalizeCharset,
    detectCharset: detectCharset,
    decodeBuffer: decodeBuffer,
    ensureUtf8Meta: ensureUtf8Meta
  };
});
