import fs from 'node:fs';
const r=await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull',{headers:{'user-agent':'PreCision-X veri (github actions)',accept:'application/json'}});const j=await r.json();
console.log(Object.keys(j.sg).map(k=>k+':'+(Array.isArray(j.sg[k])?j.sg[k].length:typeof j.sg[k])));for(const k of Object.keys(j.sg))if(k!=='EA'&&Array.isArray(j.sg[k]))console.log(k,JSON.stringify(j.sg[k].slice(0,3)).slice(0,600));
const E=j.sg.EA.filter(e=>e.TYPE===2);const LA=j.sg.LA||[];const L=new Map(LA.map(l=>[String(l.LID??l.LC??l.ID),l]));
console.log('alanlar',Object.keys(E[0]));const say={};for(const e of E)(say[e.LC]??=[]).push(e.D+' '+e.T+' '+e.HN+' - '+e.AN+' ['+e.C+'] '+e.MA.length);
for(const k in say)console.log(k,JSON.stringify(L.get(k)||LA.find(l=>Object.values(l).map(String).includes(k))||null),say[k].slice(0,12).join(' | '));
fs.writeFileSync('test_sonuc/nesine_bsk.json',JSON.stringify(E.map(e=>({C:e.C,LC:e.LC,HN:e.HN,AN:e.AN,ESD:e.ESD,MA:e.MA.map(m=>[m.MTID,m.SOV,m.MS,m.OCA.map(o=>[o.N,o.O])])}))));
const w=await fetch('https://en.wikipedia.org/w/api.php?action=parse&page='+encodeURIComponent('2026–27 Basketbol Süper Ligi')+'&prop=wikitext&format=json&formatversion=2&redirects=1',{headers:{'user-agent':'PreCision-X/1.0 (https://precision-x06.github.io)'}});const t=await w.text();console.log('wiki',w.status,t.length);try{fs.writeFileSync('test_sonuc/wiki_bsl.txt',JSON.parse(t).parse.wikitext)}catch(e){console.log(e.message,t.slice(0,300))}
