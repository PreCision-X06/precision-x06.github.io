// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './secki_motor.mjs';
const NE=process.argv[2]||'w',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
const say=s=>{console.log(s);for(const p of String(s).match(/[\s\S]{1,3500}/g))console.log('::notice title='+NE+'::'+p.replace(/%/g,'%25').replace(/\n/g,'%0A'))};
const{ctx}=await motorKur(),js=s=>vm.runInContext(s,ctx);
js(`async function _ham(k){const u=await coz(new Uint8Array(await(await fetch(BURO_DOSYA[k])).arrayBuffer())),h=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());return h}`);
const OL=['alti','ms25','ms35','kg'],guc=js('guc'),guc2=js('guc2'),lgt=js('lgt'),HZ=js('HAZIRLIK_RE'),sade=s=>String(s).toLowerCase().replace(/ı/g,'i').normalize('NFD').replace(/[^a-z]/g,'').slice(0,4);
async function yukle(k){ // satırlar: {t,h,o,au,kg,ko,kau,kkg,s}
  const R=[];if(k==='b'){await js('v25Yukle()');const D=js('D'),V=js('V25');js('LIG=null');await js('ligYukle()');const L=js('ligDizi(D)'),n=js('N');
    for(let i=0;i<n;i++){const t=D.dt[i];if(t<16436||HZ.test(L[i]||''))continue;const o=[0,1,2].map(q=>Math.round(D.O[q][i]*100)/100);if(!o.every(x=>x>1.01))continue;const u=V.u[i]/100,a=V.a[i]/100;
      R.push({t,h:D.team[i],o,au:u>1.01&&a>1.01?[u,a]:null,kg:null,ko:null,s:[D.S[4*i],D.S[4*i+1],D.S[4*i+2],D.S[4*i+3]]})}return R}
  const ham=await js(`_ham('${k==='i'?'i25':k}')`),b=ham.buffer,h=new Uint32Array(b,0,6),n=h[1],ka=h[2]&1?17:9,A=[];for(let q=0;q<ka;q++)A.push(new Uint16Array(b,24+q*2*n,n));
  const S=new Int8Array(b,24+ka*2*n,4*n),d=new TextDecoder(),p=24+ka*2*n+4*n,T=d.decode(ham.subarray(p,p+h[3])).split('\n'),L=d.decode(ham.subarray(p+h[3],p+h[3]+h[4])).split('\n');
  const al=(i,...q)=>ka>q[0]&&q.every(x=>A[x][i]>101)?q.map(x=>A[x][i]/100):null;
  for(let i=0;i<n;i++){const t=A[6][i];if(t<16436||HZ.test(L[A[8][i]]||''))continue;const ac=al(i,0,1,2),kp=al(i,3,4,5),s=[S[4*i],S[4*i+1],S[4*i+2],S[4*i+3]],x={t,h:T[A[7][i]],s};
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
if(NE!=='havuz'){
  const R=await yukle(NE);let m=`${NE}: ${R.length} maç, 2.5'li ${R.filter(x=>x.au).length}, KG'li ${R.filter(x=>x.kg).length} | test dönemi ${R.filter(x=>x.t>=T0).length}, 2.5'li ${R.filter(x=>x.t>=T0&&x.au).length}, KG'li ${R.filter(x=>x.t>=T0&&x.au&&x.kg).length}\n`;
  const W=model(R,ac,T0);for(const g in W)m+=`formül${+g?'+KG':''} eğitim ${W[g].n}\n`;
  const kur=A=>{const n=A.length,X={n,O:[0,1,2].map(q=>Float32Array.from(A,x=>x.o[q])),S:new Int8Array(4*n),dt:Uint16Array.from(A,x=>x.t),W:new Float32Array(n).fill(1),team:new Array(n).fill(''),ligDizi:new Array(n).fill('')};A.forEach((x,i)=>X.S.set(x.s,4*i));return X};
  const E=R.filter(x=>x.t<T0),Ea=E.filter(x=>x.au),X=kur(E),h=js('rdHavuz'),Xa=kur(Ea),I=js('idealKur')(Ea.length,[0,1,2].map(q=>Uint16Array.from(Ea,x=>Math.round(x.o[q]*100))).concat([0,1].map(q=>Uint16Array.from(Ea,x=>Math.round(x.au[q]*100)))),Xa.S),ih=js('idealHesap');
  const K=js('rdKur')(Xa),LA=Float64Array.from(Ea,x=>lgt(guc2(...x.au)[0])),sd=A=>{let a=0,b=0;for(const v of A){a+=v;b+=v*v}a/=A.length;return Math.sqrt(b/A.length-a*a)},c25=(sd(K.a)+sd(K.b))/2/sd(LA),sec=js('rdSec');
  const plus=(o,au)=>{const[p1,pX,p2]=guc(...o),q1=Math.log(p1/pX),q2=Math.log(p2/pX),ql=lgt(guc2(...au)[0]),n=K.m,d=K.d,t=K.t;for(let j=0;j<n;j++){const a=K.a[j]-q1,b=K.b[j]-q2,c=(LA[j]-ql)*c25;t[j]=d[j]=a*a+b*b+c*c}const g=Math.max(.7*Math.sqrt(sec(t,Math.min(1500,n)-1)),.004),s2=2*g*g;let sw=0;const T=[0,0,0,0];for(let j=0;j<n;j++){if(d[j]>40*s2)continue;const w=Math.exp(-d[j]/s2)*K.z[j],v=K.bit[j];sw+=w;[10,5,6,7].forEach((q,i)=>{if(v>>q&1)T[i]+=w})}return T.map(v=>v/sw)};
  let s=12345;const rnd=()=>(s=(s*1103515245+12345)%2147483648)/2147483648,Ta=R.filter(x=>x.t>=T0&&x.au),hedef=Ta.slice().map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).slice(0,4000).map(x=>x[1]);
  const P={V3:[],'V3+2.5 kaydırma':[],'V3 Plus':[],'İdeal':[],'Chrono-X':[],'FORMÜL':[],piyasa:[]},Y=[],cx=js('chronoHesapla'),son=Date.now()+14*6e4;
  for(const x of hedef){if(Date.now()>son)break;const r=h(X,x.o,x.au);if(!r)continue;Y.push(x);P.V3.push([10,5,6,7].map(q=>r.duz[q]));P['V3+2.5 kaydırma'].push([10,5,6,7].map(q=>(r.gol||r.duz)[q]));P['V3 Plus'].push(plus(x.o,x.au));const i=ih(I,x.o,x.au);P['İdeal'].push([i[5],i[0],i[1],i[2]]);const c=cx(x.o);P['Chrono-X'].push([c.kal.alti,c.m.ms25,c.m.ms35,c.m.kg]);const f=oz(x.o,x.au);P['FORMÜL'].push(OL.map(ol=>uyg(W[0][ol],f)));P.piyasa.push([NaN,guc2(...x.au)[0],NaN,x.kg?guc2(...x.kg)[0]:NaN])}
  m+=`kıyas: aynı ${Y.length} test maçı\n`;OL.forEach((ol,q)=>{m+=`[${ol}] genel ${(100*Y.filter(x=>y(x.s,ol)).length/Y.length).toFixed(1)}\n`;for(const k in P){if(P[k].some(p=>p[q]!==p[q]))continue;m+=`  ${k.padEnd(16)} ${olc(P[k].map(p=>p[q]),Y.map(x=>y(x.s,ol)))}\n`}});say(m);
  m=`${NE} formül, bütün test dönemi\n`;const Tk=Ta.filter(x=>x.kg);if(W[1]&&Tk.length>500)for(const ol of OL){const Yk=Tk.map(x=>y(x.s,ol));m+=`[${ol}] KG'li ${Tk.length} maç\n  KG'siz ${olc(Tk.map(x=>uyg(W[0][ol],oz(x.o,x.au))),Yk)}\n  KG'li  ${olc(Tk.map(x=>uyg(W[1][ol],oz(x.o,x.au,x.kg))),Yk)}\n${ol==='kg'?`  KG piyasası ${olc(Tk.map(x=>guc2(...x.kg)[0]),Yk)}\n`:''}`}
  const Tc=Ta.filter(x=>x.ko&&x.kau);if(Tc.length>500){const Wc=model(R,kp,T0);if(Wc[0])for(const ol of OL){const Yc=Tc.map(x=>y(x.s,ol));m+=`[${ol}] açılış/kapanış ${Tc.length} maç\n  açılış  ${olc(Tc.map(x=>uyg(W[0][ol],oz(x.o,x.au))),Yc)}\n  kapanış ${olc(Tc.map(x=>uyg(Wc[0][ol],oz(x.ko,x.kau))),Yc)}\n`}}say(m);
}else{
  const B=['b','w','f','p','c','i'],M=new Map(),KAT={};let m='';
  for(const k of B){const R=await yukle(k),Wv=model(R,ac,V0),W=model(R,ac,T0),Ws=model(R,ac,99999);KAT[k]=Ws;
    for(const x of R){if(x.t<V0||!x.au)continue;const W_=x.t<T0?Wv:W,g=x.kg&&W_[1]?1:0;if(!W_[g])continue;const f=oz(x.o,x.au,g?x.kg:null),a=x.t+'|'+x.s.join('-')+'|'+sade(x.h);let v=M.get(a);if(!v)M.set(a,v={t:x.t,s:x.s,p:{}});v.p[k]=Object.fromEntries(OL.map(ol=>[ol,uyg(W_[g][ol],f)]))}}
  const H=[...M.values()],ll=(p,v)=>-Math.log(v?p:1-p);m+=`eşleşen maç: ${[1,2,3,4,5,6].map(n=>n+' büro '+H.filter(v=>Object.keys(v.p).length===n).length).join(', ')}\n`;
  const SAG={};for(const ol of OL){ // sağlamlık: doğrulama yılında, ikili ortak maçlarda ortalama hata farkı
    const sk={};for(const a of B){let s=0,n=0;for(const b of B){if(a===b)continue;let d=0,c=0;for(const v of H)if(v.t<T0&&v.p[a]&&v.p[b]){d+=ll(v.p[a][ol],y(v.s,ol))-ll(v.p[b][ol],y(v.s,ol));c++}if(c>300){s+=d/c;n++}}sk[a]=n?s/n:9}SAG[ol]=B.slice().sort((a,b)=>sk[a]-sk[b]);m+=`[${ol}] sağlamlık sırası: ${SAG[ol].map(k=>k+' '+(1e4*sk[k]).toFixed(1)).join(', ')}\n`}
  say(m);m='';const G=new Map();for(const v of H)if(v.t>=T0&&Object.keys(v.p).length>=2)(G.get(v.t)||G.set(v.t,[]).get(v.t)).push(v);const gun=[...G.values()];
  for(const ol of OL){const tum=gun.flat();m+=`[${ol}] gün ${gun.length}, maç ${tum.length}, genel ${(100*tum.filter(v=>y(v.s,ol)).length/tum.length).toFixed(1)}\n`;
    const ort=v=>{const a=Object.values(v.p);return a.reduce((s,x)=>s+x[ol],0)/a.length},kural={'büro başı 3, eşleşen sağlama':L=>{const S=new Map();for(const k of B)L.filter(v=>v.p[k]).sort((a,b)=>b.p[k][ol]-a.p[k][ol]).slice(0,3).forEach(v=>{const e=S.get(v);if(!e||SAG[ol].indexOf(k)<SAG[ol].indexOf(e))S.set(v,k)});return[...S].map(([v,k])=>[v,v.p[k][ol]])},
      'ortalamaya göre ilk 3':L=>L.map(v=>[v,ort(v)]).sort((a,b)=>b[1]-a[1]).slice(0,3),'ortalamaya göre ilk 6':L=>L.map(v=>[v,ort(v)]).sort((a,b)=>b[1]-a[1]).slice(0,6)};
    for(const[ad,f]of Object.entries(kural)){const S=gun.flatMap(f),es=ol==='alti'?[0,.1,.125,.15,.2]:ol==='ms35'?[0,.4,.45,.5]:[0,.6,.65,.7];m+=`  ${ad}: `+es.map(e=>{const a=S.filter(x=>x[1]>=e),c=a.filter(x=>y(x[0].s,ol)).length;return`≥${100*e}: ${(a.length/gun.length).toFixed(1)}/gün tahmin ${(100*a.reduce((s,x)=>s+x[1],0)/(a.length||1)).toFixed(1)} gerçek ${(100*c/(a.length||1)).toFixed(1)}`}).join(' | ')+'\n'}}
  say(m);console.log('KATSAYI '+JSON.stringify(KAT,(k,v)=>typeof v==='number'?+v.toFixed(5):v));for(const k of B)say('KAT '+k+' '+JSON.stringify(KAT[k],(a,v)=>typeof v==='number'?+v.toFixed(4):v));
}
