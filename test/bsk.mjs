// Tek seferlik yoklama: Flashscore bülten akışı (basketbol) ve Nesine bülteni, botun kullandığı başlıklarla
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H={'user-agent':UA,referer:'https://www.flashscore.com/',origin:'https://www.flashscore.com'};
const al=async(u,h)=>{try{const r=await fetch(u,{headers:h,signal:AbortSignal.timeout(25000)});return[r.status,await r.text()]}catch(e){return[0,String(e)]}};
for(const d of[0,-1,-4,-5]){const[c,t]=await al(`https://global.flashscore.ninja/2/x/feed/f_3_${d}_3_en_1`,H);const B=t.split('~ZA÷').slice(1);
 console.log('\n### flashscore gun',d,c,t.length,'lig',B.length);console.log(B.map(x=>x.split('¬')[0]).filter(x=>/NBA|Euroleague|TURKEY/i.test(x)).join(' | '));
 const o=B.find(x=>/^TURKEY: Super Lig/i.test(x))||B.find(x=>/^TURKEY/i.test(x));if(o)console.log(o.slice(0,1500))}
{const[c,t]=await al('https://cdnbulten.nesine.com/api/bulten/getprebultenfull',{'user-agent':UA,accept:'application/json'});console.log('\n### nesine',c,t.length);
 try{const j=JSON.parse(t),lg=new Map(j.sg.LA.map(l=>[String(l.LID),l.N])),T={};for(const e of j.sg.EA){const x=T[e.TYPE]??={n:0,l:{}};x.n++;const l=lg.get(String(e.LID));x.l[l]=(x.l[l]||0)+1}
 for(const k in T)console.log('TYPE',k,T[k].n,k==='1'?'':JSON.stringify(T[k].l).slice(0,1500));const b=j.sg.EA.filter(e=>e.TYPE===2);for(const e of b.slice(0,1))console.log(JSON.stringify(e).slice(0,4000))}catch(e){console.log(e.message,t.slice(0,200))}}
