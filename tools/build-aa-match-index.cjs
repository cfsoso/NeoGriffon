// v3 索引：前三行键 + 行数，候选预筛，减少解压
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const lib=process.argv[2]||path.join(__dirname,'..','aa-lib');
const packsDir=path.join(lib,'packs');
const packNames=fs.readdirSync(packsDir).filter(f=>f.endsWith('.json.gz')).sort();
function hash32(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
function keyOf(line){const t=String(line).replace(/^[\s\u3000]+/,'').replace(/[\s\u3000]+$/,'');return t.length>8?t.slice(0,8):t;}
const recs=[];
for(let p=0;p<packNames.length;p++){
  const obj=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(packsDir,packNames[p]))).toString('utf8'));
  const gids=Object.keys(obj);
  for(let gi=0;gi<gids.length;gi++){
    const texts=obj[gids[gi]]||[];
    for(let pi=0;pi<texts.length;pi++){
      const lines=String(texts[pi]).split('\n').map(l=>l.replace(/[\s\u3000]+$/,'')).filter(l=>l.trim());
      if(lines.length<3)continue;
      recs.push({h1:hash32(keyOf(lines[0])),h2:hash32(keyOf(lines[1])),h3:hash32(keyOf(lines[2])),lc:lines.length,pack:p,gi,pi});
    }
  }
  if((p+1)%50===0)console.log('packs',p+1+'/'+packNames.length,'recs',recs.length);
}
recs.sort((a,b)=>a.h1-b.h1||a.h2-b.h2||a.h3-b.h3);
const rs=26;
const buf=Buffer.alloc(recs.length*rs);
for(let i=0;i<recs.length;i++){const r=recs[i],o=i*rs;
  buf.writeUInt32LE(r.h1>>>0,o);
  buf.writeUInt32LE(r.h2>>>0,o+4);
  buf.writeUInt32LE(r.h3>>>0,o+8);
  buf.writeUInt16LE(r.lc,o+12);
  buf.writeUInt16LE(r.pack,o+14);
  buf.writeUInt32LE(r.gi,o+16);
  buf.writeUInt16LE(r.pi,o+20);
}
fs.writeFileSync(path.join(lib,'match-index.bin'),buf);
fs.writeFileSync(path.join(lib,'match-index.json'),JSON.stringify({version:3,packs:packNames,count:recs.length,recordSize:rs},null,0),'utf8');
console.log('DONE count='+recs.length+' MB='+(buf.length/1048576).toFixed(1));
