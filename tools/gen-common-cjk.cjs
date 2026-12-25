const fs=require('fs'),path=require('path');
const {createRequire}=require('module');
const base='D:/AI研究/BlueGriffon/NeoGriffon';
const req=createRequire(base+'/testenv/package.json');
const {parseHTML}=req('linkedom');
const enc=require(base+'/renderer/encoding.js');
const dir=base+'/test-fixtures/corpus';
const freq=new Map();
function addText(t){
  // 只统计译文正文里出现的汉字（排除标签属性等噪声已由 textContent 保证）
  for(const ch of t){
    const c=ch.codePointAt(0);
    if(c>=0x3400&&c<=0x9fff) freq.set(ch,(freq.get(ch)||0)+1);
  }
}
const files=fs.readdirSync(dir).filter(f=>/\.html?$/i.test(f));
for(const f of files){
  try{
    const {document}=parseHTML(enc.decodeBuffer(fs.readFileSync(path.join(dir,f))).text);
    addText(document.body?document.body.textContent:'');
  }catch(e){}
}
const top=[...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3500).map(x=>x[0]);
console.log('corpus files',files.length,'distinct cjk',freq.size,'top',top.length);
fs.writeFileSync(base+'/tools/common-cjk.txt', top.join(''),'utf8');
console.log('written chars', top.join('').length);
