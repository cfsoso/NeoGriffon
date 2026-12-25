const fs=require('fs');
const path=require('path');
const pairs=JSON.parse(fs.readFileSync('tools/tmp-pairs2.json','utf8'));
const map=new Map(pairs.map(p=>[p[0],{category:p[1],name:p[2]}]));
const targets=[
  path.join(__dirname,'..','aa-lib','index.json'),
  path.join(__dirname,'..','aa-lib-lite','index.json')
];
for(const file of targets){
  if(!fs.existsSync(file)){ console.log('跳过（不存在）',file); continue; }
  const idx=JSON.parse(fs.readFileSync(file,'utf8'));
  let changed=0;
  for(const g of idx.groups||[]){
    const m=map.get(g.id);
    if(!m) continue;
    if(g.name!==m.name||g.category!==m.category){ changed++; }
    g.name=m.name;
    g.category=m.category;
  }
  fs.writeFileSync(file,JSON.stringify(idx),'utf8');
  const moji=(idx.groups||[]).filter(g=>/[\u00c0-\u00ff]/.test((g.category||'')+(g.name||''))).length;
  console.log(path.basename(path.dirname(file)),'groups',idx.groups.length,'changed',changed,'仍乱码',moji);
}
