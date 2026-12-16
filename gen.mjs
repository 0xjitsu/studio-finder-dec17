import fs from 'fs';
const e=JSON.parse(fs.readFileSync('../entries.json','utf8'));
const full=new Set(['ohw','w9','studio01','publiq','pioneerx','hello']);
const part={schild:'Closes 6:30 PM',midnight:'Closes 9 PM',um:'Thu 4 to 7 PM only',silverlens:'Closes 6 PM (Tue-Sat)',perfect:'Thu 9 AM to 7 PM',artillimite:'Closes 8 PM'};
const out=e.map((x,i)=>{
  const {photo,photo2,...r}=x;
  const imgs=[photo,photo2].filter(Boolean).map(p=>'/img/'+p.replace('asset:','')+'.webp');
  return {...r,order:i+1,imgs,window:full.has(x.id)?'full':part[x.id]?'partial':'unknown',windowNote:part[x.id]||''};
});
fs.writeFileSync('src/data.json',JSON.stringify(out,null,1));
console.log(out.length, out.filter(o=>o.window==='full').length);
