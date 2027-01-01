// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './site_motor.mjs';
const NE='h',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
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


const oz2=(o,au)=>{const[p1,pX,p2]=guc(...o),q1=Math.log(p1/pX),q2=Math.log(p2/pX),d=q1-q2,u=q1+q2,a=Math.abs(d);if(!au)return[1,d,d*d/4,u,u*u/4,a,a*u/2,d*u/2];const L=lgt(guc2(...au)[0]);return[1,L,d,d*d/4,u,L*L,L*a,L*d]};
const pois=(F,Y)=>{const m=F[0].length;let w=new Float64Array(m);w[0]=Math.log(Y.reduce((a,b)=>a+b,0)/Y.length);for(let it=0;it<15;it++){const H=Array.from({length:m},(_,i)=>{const r=new Float64Array(m);r[i]=1;return r}),g=Float64Array.from(w,v=>-v);
    for(let n=0;n<F.length;n++){const f=F[n];let z=0;for(let i=0;i<m;i++)z+=w[i]*f[i];const p=Math.exp(z),e=Y[n]-p;for(let i=0;i<m;i++){g[i]+=e*f[i];const c=p*f[i],r=H[i];for(let j=0;j<=i;j++)r[j]+=c*f[j]}}
    for(let i=0;i<m;i++)for(let j=0;j<i;j++)H[j][i]=H[i][j];const A=H.map((r,i)=>[...r,g[i]]);for(let i=0;i<m;i++)for(let j=i+1;j<m;j++){const c=A[j][i]/A[i][i];for(let k=i;k<=m;k++)A[j][k]-=c*A[i][k]}
    const d=new Float64Array(m);for(let i=m-1;i>=0;i--){let v=A[i][m];for(let k=i+1;k<m;k++)v-=A[i][k]*d[k];d[i]=v/A[i][i]}let mx=0;w=w.map((v,i)=>{mx=Math.max(mx,Math.abs(d[i]));return v+d[i]});if(mx<1e-7)break}return Array.from(w)};
const nk=(w,f)=>{let z=0;for(let i=0;i<w.length;i++)z+=w[i]*f[i];return z};

// William Hill: kendi arşivi ne kadar, hangi formülle, hangi sırada? (yalnız toplu sayılar)
const KT=js('RD_KAT'),SR=js('RD_SIRA'),TB=js('RD_TABAN'),uy=(k,x)=>js('rdFormul')(k,x.o,x.au),B={};
for(const k of['h','b','w','f','p','c'])B[k]=(await yukle(k)).filter(x=>x.s.every(v=>v>=0));
const H=B.h,Ha=H.filter(x=>x.au),y_={};for(const x of H){const a=new Date(x.t*864e5).getUTCFullYear();y_[a]=(y_[a]||0)+1}
say(`h arşivi ${H.length}, 2.5 oranlı ${Ha.length}, test dönemi (T0+) ${Ha.filter(x=>x.t>=T0).length}, KG ${H.filter(x=>x.kg).length}\nyıllar ${JSON.stringify(y_)}`);
// 1) h oranlarında: kendi formülü (5 parçalı çapraz sınama, gün blokları) ile başka büroların formülü
const kat=x=>Math.floor(x.t/14)%5,P={};for(const ol of OL){P[ol]=new Map();for(let q=0;q<5;q++){const E=Ha.filter(x=>kat(x)!==q),w=egit(E.map(x=>oz(x.o,x.au,null)),E.map(x=>+y(x.s,ol)));for(const x of Ha)if(kat(x)===q)P[ol].set(x,uyg(w,oz(x.o,x.au,null)))}}
const D_=new Map(Ha.map(x=>[x,Object.fromEntries(['b','w','p'].map(k=>[k,uy(k,x)]))]));let m='';for(const ol of OL){const Y=Ha.map(x=>y(x.s,ol));m+=ol+'\n  kendi  '+olc(Ha.map(x=>P[ol].get(x)),Y)+'\n';for(const k of['b','w','p'])m+=`  ${k} form ${olc(Ha.map(x=>D_.get(x)[k][ol]),Y)}\n`}say(m);
// 2) ortak maçlarda h ile diğer büro (sitedeki katsayılar; h: çapraz sınama)
const an=x=>x.t+'|'+x.s.join(',')+'|'+sade(x.h),hm=new Map();for(const x of Ha){const a=an(x);hm.set(a,hm.has(a)?null:x)}m='ortak maçlar, LL: h / büro\n';
for(const k of['c','p','b','f','w']){const J=[];for(const x of B[k])if(x.au){const q=hm.get(an(x));if(q)J.push([q,x])}if(J.length<300){m+=`${k} ${J.length}\n`;continue}const U=J.map(([,x])=>uy(k,x));m+=`${k} ${J.length} `+OL.map(ol=>{const ll=f=>J.reduce((s,j,i)=>{const p=f(j,i),v=y(j[0].s,ol);return s-Math.log(v?p:1-p)},0)/J.length;return`${ol} ${ll(j=>P[ol].get(j[0])).toFixed(4)}/${ll((j,i)=>U[i][ol]).toFixed(4)}`}).join(' · ')+'\n'}say(m);
// 3) havuz: h'siz ve h'li (Tem 2025 sonrası, dünya bülteni)
const G=new Map();for(const k in B)for(const x of B[k]){if(x.t<T0||!x.au||Math.min(...x.o)<1.1)continue;const g=G.get(x.t)||G.set(x.t,{}).get(x.t),p=k==='h'?Object.fromEntries(OL.map(ol=>[ol,P[ol].get(x)])):uy(k,x);(g[k]=g[k]||[]).push({a:an(x),s:x.s,p})}
m=`havuz ${G.size} gün\n`;for(const[ad,S]of[['hsiz',['c','p','b','f','w']],['h en sonda',['c','p','b','f','w','h']],['h ikinci',['c','h','p','b','f','w']],['yalnız h',['h']]])for(const ol of OL){let n=0,p=0,g=0;for(const BL of G.values()){const M=new Map();for(const k of S)for(const x of(BL[k]||[]).slice().sort((a,b)=>b.p[ol]-a.p[ol]).slice(0,3))if(x.p[ol]>=TB[ol]&&!M.has(x.a))M.set(x.a,x);for(const x of M.values()){n++;p+=x.p[ol];g+=y(x.s,ol)}}m+=`${ad.padEnd(10)} ${ol} ${n} maç tahmin ${(100*p/n).toFixed(1)} gerçek ${(100*g/n).toFixed(1)}\n`}say(m);
// 4) Kırılma Anı gol denklemi h
const K1={},gs=(W,F,X)=>{let L=0;X.forEach((x,i)=>{for(const q of[0,1]){const z=nk(W[q],F[i]);L+=Math.exp(z)-x.s[2+q]*z}});return(L/X.length).toFixed(5)},KG_=(()=>{const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),i=h.indexOf('const KR_B0='),j=h.indexOf('function krBek',i);return new Function(h.slice(i,j)+';return KR_GOL')()})();
for(const a of['au','duz']){const X=a==='au'?Ha:H,F=X.map(x=>oz2(x.o,a==='au'?x.au:null));K1[a]=[2,3].map(q=>pois(F,X.map(x=>x.s[q])));const E=X.filter(x=>kat(x)>0),T=X.filter(x=>kat(x)===0),Fe=E.map(x=>oz2(x.o,a==='au'?x.au:null)),Ft=T.map(x=>oz2(x.o,a==='au'?x.au:null)),w=[2,3].map(q=>pois(Fe,E.map(x=>x.s[q])));K1[a+'_']=`kendi ${gs(w,Ft,T)} `+['b','w','p','f'].map(k=>k+' '+gs(KG_[k][a],Ft,T)).join(' ')}
say('gol kaybı (sınav beşte biri) 2.5li '+K1.au_+' | 2.5siz '+K1.duz_);
const W={};for(const ol of OL)W[ol]=egit(Ha.map(x=>oz(x.o,x.au,null)),Ha.map(x=>+y(x.s,ol)));say('KATSAYI '+JSON.stringify({rd:W,kr:{au:K1.au,duz:K1.duz}},(k,v)=>typeof v==='number'?+v.toFixed(4):v));
