import fs from 'fs';const al=async u=>{await new Promise(r=>setTimeout(r,700));const r=await fetch(u,{headers:{'user-agent':'Mozilla/5.0'}});const b=Buffer.from(await r.arrayBuffer());let t=new TextDecoder('utf-8').decode(b);if(t.includes('\ufffd'))t=new TextDecoder('gb18030').decode(b);return[r.status,t]};
const [a,t]=await al('https://bf.titan007.com/football/Next_20261227.htm');fs.writeFileSync('test_sonuc/pn_next.htm',t);
const [c,j]=await al('https://1x2d.titan007.com/3004010.js');fs.writeFileSync('test_sonuc/pn_js.txt',a+' '+c+'\n'+j.slice(0,60000));
