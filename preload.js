'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ngApi', {
  openFile: () => ipcRenderer.invoke('dialog:open'),
  readFile: (filePath) => ipcRenderer.invoke('file:read', filePath),
  fetchUrl: (url, proxy) => ipcRenderer.invoke('url:fetch', url, proxy),
  saveFile: (content, saveAs) => ipcRenderer.invoke('dialog:save', { content, saveAs: !!saveAs }),
  exportHtml: (content) => ipcRenderer.invoke('dialog:saveHtmlExport', content),
  exportEpub: (title, xhtml) => ipcRenderer.invoke('export:epub', { title, xhtml }),
  testExportEpub: (title, xhtml) => ipcRenderer.invoke('test:exportEpub', { title, xhtml }),
  pickImage: () => ipcRenderer.invoke('dialog:pickImage'),
  setTitle: (title) => ipcRenderer.invoke('window:setTitle', title),
  setDirty: (dirty) => ipcRenderer.invoke('window:setDirty', !!dirty),
  quit: () => ipcRenderer.invoke('app:quit'),
  appInfo: () => ipcRenderer.invoke('app:info'),
  debugLog: (msg) => ipcRenderer.invoke('debug:log', msg),
  readClipboard: () => ipcRenderer.invoke('clipboard:read'),
  readClipboardImage: () => ipcRenderer.invoke('clipboard:readImage'),
  aahubDownload: (opts) => ipcRenderer.invoke('aahub:download', opts),
  aalibInfo: () => ipcRenderer.invoke('aalib:info'),
  aalibList: (opts) => ipcRenderer.invoke('aalib:list', opts),
  aalibCats: () => ipcRenderer.invoke('aalib:cats'),
  aalibPieces: (opts) => ipcRenderer.invoke('aalib:pieces', opts),
  aalibSigs: () => ipcRenderer.invoke('aalib:sigs'),
  recordRead: (filePath) => ipcRenderer.invoke('record:read', filePath),
  recordWrite: (filePath, data) => ipcRenderer.invoke('record:write', filePath, data),
  termsList: () => ipcRenderer.invoke('terms:list'),
  termsRead: (name) => ipcRenderer.invoke('terms:read', name),
  termsWrite: (name, data) => ipcRenderer.invoke('terms:write', name, data),
  termsDelete: (name) => ipcRenderer.invoke('terms:delete', name),
  autosaveWrite: (data) => ipcRenderer.invoke('autosave:write', data),
  autosaveRead: () => ipcRenderer.invoke('autosave:read'),
  autosaveClear: () => ipcRenderer.invoke('autosave:clear'),
  aalibMatchInfo: () => ipcRenderer.invoke('aalib:matchInfo'),
  aalibMatchCandidates: (opts) => ipcRenderer.invoke('aalib:matchCandidates', opts),
  aalibMatchPiece: (opts) => ipcRenderer.invoke('aalib:matchPiece', opts),
  aalibRenameGroup: (opts) => ipcRenderer.invoke('aalib:renameGroup', opts),
  aalibRenamePiece: (opts) => ipcRenderer.invoke('aalib:renamePiece', opts),
  aalibAddGroup: (opts) => ipcRenderer.invoke('aalib:addGroup', opts),
  aalibAddPiece: (opts) => ipcRenderer.invoke('aalib:addPiece', opts),
  aalibChooseDir: () => ipcRenderer.invoke('aalib:chooseDir'),
  onAaHubProgress: (cb) => { ipcRenderer.on('aahub:progress', (_event, p) => cb(p)); },
  openShotDir: (dir) => ipcRenderer.invoke('shot:openDir', dir),
  pickShotDir: () => ipcRenderer.invoke('shot:pickDir'),
  captureRect: (rect) => ipcRenderer.invoke('shot:captureRect', rect),
  savePng: (payload) => ipcRenderer.invoke('shot:savePng', payload),
  onCommand: (cb) => {
    ipcRenderer.on('menu:command', (_event, cmd) => cb(cmd));
  },
  onOpenPath: (cb) => {
    ipcRenderer.on('menu:openPath', (_event, filePath) => cb(filePath));
  },
  onSaveAndQuit: (cb) => {
    ipcRenderer.on('app:saveAndQuit', () => cb());
  }
});
