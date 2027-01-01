// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './site_motor.mjs';
const NE=process.argv[2]||'w',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
const say=s=>{console.log(s);for(const p of String(s).match(/[\s\S]{1,3500}/g))console.log('::notice title='+NE+'::'+p.replace(/%/g,'%25').replace(/\n/g,'%0A'))};
const{ctx}=await motorKur(),js=s=>vm.runInContext(s,ctx);
js(`async function _ham(k){const u=await coz(new Uint8Array(await(await fetch(BURO_DOSYA[k])).arrayBuffer())),h=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());return h}`);
const OL=['alti','ms25','ms35','kg'],guc=js('guc'),guc2=js('guc2'),lgt=js('lgt'),HZ=js('HAZIRLIK_RE'),sade=s=>String(s).toLowerCase().replace(/ı/g,'i').normalize('NFD').replace(/[^a-z]/g,'').slice(0,4);
async function yukle(k){ // satırlar: {t,h,o,au,kg,ko,kau,kkg,s}
  const R=[];if(k==='b'){await js('v25Yukle()');const D=js('D'),V=js('V25');js('LIG=null');await js('ligYukle()');const L=js('ligDizi(D)'),n=js('N');
    for(let i=0;i<n;i++){const t=D.dt[i];if(t<16436||HZ.test(L[i]||''))continue;const o=[0,1,2].map(q=>Math.round(D.O[q][i]*100)/100);if(!o.every(x=>x>1.01))continue;const u=V.u[i]/100,a=V.a[i]/100;
      R.push({t,h:D.team[i],l:L[i]||'',o,au:u>1.01&&a>1.01?[u,a]:null,kg:null,ko:null,s:[D.S[4*i],D.S[4*i+1],D.S[4*i+2],D.S[4*i+3]]})}return R}
  const ham=await js(`_ham('${k==='i'?'i25':k}')`),b=ham.buffer,h=new Uint32Array(b,0,6),n=h[1],ka=h[2]&1?17:9,A=[];for(let q=0;q<ka;q++)A.push(new Uint16Array(b,24+q*2*n,n));
  const S=new Int8Array(b,24+ka*2*n,4*n),d=new TextDecoder(),p=24+ka*2*n+4*n,T=d.decode(ham.subarray(p,p+h[3])).split('\n'),L=d.decode(ham.subarray(p+h[3],p+h[3]+h[4])).split('\n');
  const al=(i,...q)=>ka>q[0]&&q.every(x=>A[x][i]>101)?q.map(x=>A[x][i]/100):null;
  for(let i=0;i<n;i++){const t=A[6][i];if(t<16436||HZ.test(L[A[8][i]]||''))continue;const ac=al(i,0,1,2),kp=al(i,3,4,5),s=[S[4*i],S[4*i+1],S[4*i+2],S[4*i+3]],x={t,h:T[A[7][i]],s,l:L[A[8][i]]||''};
    if(k==='i')R.push({...x,o:kp,au:al(i,11,12),kg:al(i,15,16)});else if(ac)R.push({...x,o:ac,au:al(i,9,10),kg:al(i,13,14),ko:kp,kau:al(i,11,12),kkg:al(i,15,16)})}
  return R.filter(x=>x.o)}
const y=(s,ol)=>{const t=s[2]+s[3];return ol==='alti'?t>=6:ol==='ms25'?t>=3:ol==='ms35'?t>=4:s[2]>0&&s[3]>0};
// ---- yeni formül: 1X2 + 2.5 (+ KG) piyasalarının marjsız olasılıklarından lojistik denklem
function oz(o,au,kg){const[p1,pX,p2]=guc(...o),q1=Math.log(p1/pX),q2=Math.log(p2/pX),L=lgt(guc2(...au)[0]),s=Math.abs(q1-q2),f=[1,L,s,s*s/4,q1+q2,L*L,L*s,q1-q2];if(kg){const K=lgt(guc2(...kg)[0]);f.push(K,K*K,K*L,K*s)}return f}
function egit(F,Y){const m=F[0].length;let w=new Float64Array(m);for(let it=0;it<12;it++){const H=Array.from({length:m},(_,i)=>{const r=new Float64Array(m);r[i]=1;return r}),g=Float64Array.from(w,v=>-v);
    for(let n=0;n<F.length;n++){const f=F[n];let z=0;for(let i=0;i<m;i++)z+=w[i]*f[i];const p=1/(1+Math.exp(-z)),e=Y[n]-p,v=p*(1-p);for(let i=0;i<m;i++){g[i]+=e*f[i];const c=v*f[i],r=H[i];for(let j=0;j<=i;j++)r[j]+=c*f[j]}}
    for(let i=0;i<m;i++)for(let j=0;j<i;j++)H[j][i]=H[i][j];const A=H.map((r,i)=>[...r,g[i]]);for(let i=0;i<m;i++)for(let j=i+1;j<m;j++){const c=A[j][i]/A[i][i];for(let k=i;k<=m;k++)A[j][k]-=c*A[i][k]}
    const d=new Float64Array(m);for(let i=m-1;i>=0;i--){let v=A[i][m];for(let k=i+1;k<m;k++)v-=A[i][k]*d[k];d[i]=v/A[i][i]}let mx=0;w=w.map((v,i)=>{mx=Math.max(mx,Math.abs(d[i]));return v+d[i]});if(mx<1e-7)break}return Array.from(w)}
const uyg=(w,f)=>{let z=0;for(let i=0;i<w.length;i++)z+=w[i]*f[i];return 1/(1+Math.exp(-z))};
const olc=(P,Y)=>{const n=P.length,a=P.map((p,i)=>[p,Y[i]]).sort((x,z)=>x[0]-z[0]);let R=0,c=0,ll=0;a.forEach(([p,v],i)=>{if(v){R+=i+1;c++}p=Math.min(Math.max(p,1e-4),.9999);ll-=Math.log(v?p:1-p)});const k=Math.max(1,Math.round(n*.05)),u=a.slice(-k),o=f=>100*u.reduce((s,x)=>s+f(x),0)/k;
  return`LL ${(ll/n).toFixed(4)} AUC ${((R-c*(c+1)/2)/(c*(n-c))).toFixed(4)} ilk%5 tahmin ${o(x=>x[0]).toFixed(1)} gerçek ${o(x=>+x[1]).toFixed(1)}`};
const model=(R,al,bit)=>{const E=R.filter(x=>x.t<bit),W={};for(const kgli of[0,1]){const A=E.filter(x=>{const[o,au,kg]=al(x);return o&&au&&(!kgli||kg)});if(A.length<8000)continue;const F=A.map(x=>{const[o,au,kg]=al(x);return oz(o,au,kgli?kg:null)});W[kgli]={n:A.length};for(const ol of OL)W[kgli][ol]=egit(F,A.map(x=>+y(x.s,ol)))}return W};
const ac=x=>[x.o,x.au,x.kg],kp=x=>[x.ko,x.kau,x.kkg];

// ---- SEÇKİ: yalnız iddaa arşivinde de bulunan maçlar. Kural doğrulama yılında (Tem 2024-Haz 2025) seçilir, sınav Tem 2025 sonrası.
const B=['c','p','b','f','w','i'],M=new Map(),lgI=p=>Math.log(p/(1-p)),sg=z=>1/(1+Math.exp(-z)),uy=js('ligUygun'),mu=js('MAC_UYGUN');let m='';
for(const k of B){const R=await yukle(k),A=[model(R,ac,V0)[0],model(R,ac,T0)[0]],K=k==='b'||k==='i'?[null,null]:[model(R,kp,V0)[0],model(R,kp,T0)[0]];
  for(const x of R){if(x.t<V0||!x.au)continue;const g=x.t<T0?0:1;if(!A[g])continue;const a=x.t+'|'+x.s.join('-')+'|'+sade(x.h);let v=M.get(a);if(!v)M.set(a,v={t:x.t,s:x.s,a:{},k:{}});
    const f=oz(x.o,x.au);v.a[k]=Object.fromEntries(OL.map(ol=>[ol,lgI(uyg(A[g][ol],f))]));if(k==='i'){v.i=x;v.l=String(x.l).split('|').map(q=>q.trim()).join(' - ')}
    if(K[g]&&x.ko&&x.kau){const q=oz(x.ko,x.kau);v.k[k]=Object.fromEntries(OL.map(ol=>[ol,lgI(uyg(K[g][ol],q))]))}}}
const tumI=[...M.values()].filter(v=>v.i),H=tumI.filter(v=>uy(v.l)&&mu(v.i.h,'',v.l,v.i.o)&&['c','p','b','f','w'].some(k=>v.a[k]));
m+=`iddaa arşivinde ${tumI.length} maç, büro eşleşmeli + süzgeçten geçen ${H.length}; büro sayısı: ${[1,2,3,4,5].map(n=>n+':'+H.filter(v=>['c','p','b','f','w'].filter(k=>v.a[k]).length===n).length).join(' ')}\n`;
{const r={},g={};for(const v of tumI){const q=uy(v.l)?g:r;q[v.l]=(q[v.l]||0)+1}const en=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,40).map(e=>e.join(':')).join(', ');m+='geçen: '+en(g)+'\ngeçmeyen: '+en(r)+'\n'}
if(H.length<5000){say(m);process.exit(1)}
const ort=(o,ol,ks)=>{const a=ks.filter(k=>o[k]).map(k=>o[k][ol]);return a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN},Bk=['c','p','b','f','w'],Kk=['c','p','f','w'];
for(const v of H){v.z={};for(const ol of OL){const a=ort(v.a,ol,Bk),k=ort(v.k,ol,Kk),a2=ort(v.a,ol,Kk.filter(q=>v.k[q])),T=js('RD_TABAN')[ol];v.z[ol]={a,k,yon:k-a2,ne:Bk.filter(q=>v.a[q]).length,ony:Bk.filter(q=>v.a[q]&&sg(v.a[q][ol])>=T).length,i:v.a.i?v.a.i[ol]:NaN}}}
// lig etkisi: önceki günlerin (gerçek − tahmin) sapması, küçültülmüş
H.sort((x,z)=>x.t-z.t);for(const ol of OL){const Lg=new Map();let bek=[],g=-1;for(const v of H){if(v.t!==g){for(const[l,d]of bek){const e=Lg.get(l)||[0,0];e[0]+=d;e[1]++;Lg.set(l,e)}bek=[];g=v.t}const e=Lg.get(v.l)||[0,0],p=sg(v.z[ol].a);v.z[ol].lig=e[0]/(e[1]+100);bek.push([v.l,y(v.s,ol)-p])}}
const grup=(a,b)=>{const G=new Map();for(const v of H)if(v.t>=a&&v.t<b)(G.get(v.t)||G.set(v.t,[]).get(v.t)).push(v);return[...G.values()]},D=[['doğrulama',grup(V0,T0)],['SINAV',grup(T0,99999)]];
for(const ol of OL){m+=`\n[${ol}]\n`;for(const[ad,G]of D){const L=G.flat(),Y=L.map(v=>y(v.s,ol));m+=`${ad}: gün ${G.length} maç ${L.length} genel ${(100*Y.filter(Boolean).length/L.length).toFixed(1)}\n  açılış ort    ${olc(L.map(v=>sg(v.z[ol].a)),Y)}\n`;
    const Lk=L.filter(v=>v.z[ol].k===v.z[ol].k),Yk=Lk.map(v=>y(v.s,ol));if(Lk.length>500)m+=`  kapanışı olan ${Lk.length}: açılış ${olc(Lk.map(v=>sg(v.z[ol].a)),Yk)}\n    kapanış ${olc(Lk.map(v=>sg(v.z[ol].k)),Yk)}\n`;
    m+=`  iddaa kendi   ${olc(L.map(v=>sg(v.z[ol].i)),Y)}\n  büro+iddaa    ${olc(L.map(v=>sg((v.z[ol].a+v.z[ol].i)/2)),Y)}\n  lig düzeltme  ${olc(L.map(v=>Math.min(.99,Math.max(.001,sg(v.z[ol].a)+v.z[ol].lig))),Y)}\n`;
    const T=js('RD_TABAN')[ol],ilk=(n,f,o=z=>z.a)=>L0=>L0.filter(v=>f(v.z[ol])).sort((x,z)=>o(z.z[ol])-o(x.z[ol])).slice(0,n),t=z=>sg(z.a)>=T;
    const kural={'ilk1':ilk(1,t),'ilk2':ilk(2,t),'ilk3':ilk(3,t),'ilk3, 3+ büro onaylı':ilk(3,z=>t(z)&&z.ony>=3),'ilk3, bütün bürolar onaylı(3+)':ilk(3,z=>t(z)&&z.ne>=3&&z.ony===z.ne),'ilk3, oran destekliyor':ilk(3,z=>t(z)&&z.yon>0),'ilk3, oran karşı':ilk(3,z=>t(z)&&z.yon<0),'ilk3, kapanış da sınırda':ilk(3,z=>t(z)&&sg(z.k)>=T),'ilk3 kapanış sıralı':ilk(3,z=>sg(z.k)>=T,z=>z.k),'ilk3, iddaa da onaylı':ilk(3,z=>t(z)&&sg(z.i)>=T)};
    for(const d of ol==='alti'?[.2,.25,.3]:ol==='ms35'?[.55,.6]:[.7,.75,.8])kural['ilk3 ≥%'+100*d]=ilk(3,z=>sg(z.a)>=d);
    for(const[r,f]of Object.entries(kural)){const Sx=G.flatMap(f),n=Sx.length;if(!n)continue;const c=Sx.filter(v=>y(v.s,ol)).length,p=c/n;let kz='';if(ol==='ms25'){const od=v=>v.i.au[0];kz=` | iddaa oranı ${(Sx.reduce((s,v)=>s+od(v),0)/n).toFixed(2)} getiri %${(100*(Sx.reduce((s,v)=>s+(y(v.s,ol)?od(v):0),0)/n-1)).toFixed(1)}`}
      m+=`    ${r}: ${n} maç ${(n/G.length).toFixed(2)}/gün tahmin ${(100*Sx.reduce((s,v)=>s+sg(v.z[ol].a),0)/n).toFixed(1)} gerçek ${(100*p).toFixed(1)} ±${(196*Math.sqrt(p*(1-p)/n)).toFixed(1)}${kz}\n`}}
  say(m);m=''}
// pazarlar karışık: günün en yüksek katlı / en yüksek yüzdeli seçimleri
for(const[ad,G]of D){const t={};for(const ol of OL){const L=G.flat();t[ol]=L.filter(v=>y(v.s,ol)).length/L.length}m+=`\n${ad} gününde en az 1 tutan (ilk1..3 ms25): ${[1,2,3].map(n=>{let c=0,h=0,tam=0;for(const L of G){const S=L.filter(v=>sg(v.z.ms25.a)>=.65).sort((a,b)=>b.z.ms25.a-a.z.ms25.a).slice(0,n);if(S.length<n)continue;c++;const q=S.filter(v=>y(v.s,'ms25')).length;h+=q>0;tam+=q===n}return`${n} maç: gün ${c}, tümü tutan %${(100*tam/c).toFixed(1)}`}).join(' | ')}`}
say(m);
