import fs from 'fs';const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const out=[];const y=(...a)=>out.push(a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' '));
const al=async(u,ref)=>{await new Promise(r=>setTimeout(r,700));try{const r=await fetch(u,{headers:{'user-agent':UA,...(ref?{referer:ref}:{})}});const b=Buffer.from(await r.arrayBuffer());let t=new TextDecoder('utf-8').decode(b);if(t.includes('\ufffd'))t=new TextDecoder('gb18030').decode(b);return{s:r.status,ct:r.headers.get('content-type'),t}}catch(e){return{s:String(e&&e.cause||e),t:''}}};
const kisa=t=>/<html/i.test(t)?'(html) '+t.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,120):t.slice(0,900);
for(const u of['http://vip.titan007.com','https://zq.titan007.com','https://odds.titan007.com','https://www.football-data.co.uk']){const r=await al(u+'/robots.txt');y('ROBOTS',u,r.s,r.ct||'',kisa(r.t))}
const z=await al('https://zq.titan007.com/robots.txt');
if(!(z.s===200&&/disallow:\s*\/(analysis|\s*$)/im.test(z.t))&&(z.s===200||z.s===404)){const r=await al('https://zq.titan007.com/analysis/3004010cn.htm','https://live.titan007.com/');y('ANALIZ',r.s,r.t.length);fs.writeFileSync('test_sonuc/pn_analiz.htm',r.t)}
const f=await al('https://www.football-data.co.uk/fixtures.csv');y('FIX',f.s,f.t.length,f.t.split('\n').slice(0,4).join('\n'));fs.writeFileSync('test_sonuc/pn_fix.csv',f.t);
const g=await al('https://www.football-data.co.uk/new_league_fixtures.csv');y('FIX2',g.s,g.t.length,g.t.split('\n').slice(0,3).join('\n'));
const e=await al('https://www.football-data.co.uk/mmz4281/2627/E0.csv');y('E0',e.s,e.t.split('\n')[0]);fs.writeFileSync('test_sonuc/pn_e0.csv',e.t);
fs.writeFileSync('test_sonuc/pn2.txt',out.join('\n'));
