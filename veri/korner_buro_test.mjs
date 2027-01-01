// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './site_motor.mjs';
const NE='korner',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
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
const ust=(A,h)=>{let s=0;for(let k=Math.floor(h)+1;k<A.length;k++)s+=A[k];return s},rast=(s0=7)=>{let s=s0;return()=>(s=(s*1103515245+12345)%2147483648)/2147483648};

// Korner: aynı maçlarda hangi büronun açılış oranı daha isabetli? Takım korner geçmişi herkeste aynı. Yalnız toplu sayılar.
const J=f=>JSON.parse(fs.readFileSync(new URL('../kor/'+f,import.meta.url),'utf8')),M=J('kor_mac.json'),GM=J('kor_gol.json'),KF=js('KOR_F'),kf=js('korFormul'),nb=js('nbDag');
const V=Object.entries(M).filter(([,v])=>v.length>=5&&v[3]!=='bekle').map(([id,v])=>({ko:v[0],h:v[1],a:v[2],k:[v[3],v[4]],g:GM[id]})).sort((a,b)=>a.ko-b.ko),G={};
for(const v of V){v.H=(G[v.h]||[]).slice(-20);v.A=(G[v.a]||[]).slice(-20);(G[v.h]=G[v.h]||[]).push([v.k[0],v.k[1]]);(G[v.a]=G[v.a]||[]).push([v.k[1],v.k[0]])}
const tm=R=>R.filter(z=>z[0]+z[1]>1),oz_=R=>{const r=tm(R);return r.length>=5&&r.length>=.75*R.length?[r.reduce((s,z)=>s+z[0],0)/r.length,r.reduce((s,z)=>s+z[1],0)/r.length,r.length]:null};
const ist=V.filter(v=>v.g&&v.k[0]+v.k[1]>1&&(v.eH=oz_(v.H))&&(v.eA=oz_(v.A))),an=(t,s)=>t+'|'+s.join(','),ara=new Map();for(const v of ist){v.B={};const t=Math.floor((v.ko+3*3600e3)/864e5),s=[v.g[5],v.g[6],v.g[3],v.g[4]];for(const d of[-1,0,1]){const k=an(t+d,s);(ara.get(k)||ara.set(k,[]).get(k)).push(v)}}
const SB=['b','w','f','p','c','h'];for(const k of SB)for(const x of k==='b'?[...await yukle('b25'),...J('arsiv.json').map(r=>{const n=s=>String(s).split('-').map(Number);return{t:Math.round(Date.parse(r[0])/864e5),h:r[4],o:[r[8],r[9],r[10]].map(Number),au:+r[15]>1&&+r[16]>1?[+r[15],+r[16]]:null,s:[...n(r[6]),...n(r[7])]}}).filter(x=>x.o.every(v=>v>1))]:await yukle(k))if(x.t>=20300&&x.au)for(const v of ara.get(an(x.t,x.s))||[])if(!v.B[k]&&sade(x.h).length>2&&sade(x.h)===sade(v.g[7]))v.B[k]=[x.o,x.au];
const sy=(e,i)=>Math.log((e[2]*e[i]+KF.m*KF.ort)/(e[2]+KF.m)/KF.ort),pz=([o,au])=>{const[p1,,p2]=guc(...o);return[Math.log(p1/p2),lgt(guc2(...au)[0])]},
  oz3=(v,ks)=>{const z=ks.map(k=>pz(v.B[k])),q=z.reduce((s,x)=>s+x[0],0)/z.length,l=z.reduce((s,x)=>s+x[1],0)/z.length;return[1,q,Math.abs(q),l,sy(v.eH,0),sy(v.eH,1),sy(v.eA,0),sy(v.eA,1)]};
const pd=(y_,m)=>2*((y_?y_*Math.log(y_/m):0)-(y_-m)),kes=[.3,.44,.58,.72,.86,1];say(`korner sınanabilir ${ist.length}: `+SB.map(k=>k+' '+ist.filter(v=>v.B[k]).length).join(' ')+` · ${new Date(ist[0].ko).toISOString().slice(0,10)} → ${new Date(ist.at(-1).ko).toISOString().slice(0,10)}`);
for(const gr of[['b','w','f','p','c'],['b','c'],['b','w'],['b','p'],['b','f'],['b','h'],['w','c'],['w','h']]){const X=ist.filter(v=>gr.every(k=>v.B[k]));if(X.length<600){say(gr.join('')+' '+X.length+' maç, az');continue}
  const MD={...Object.fromEntries(gr.map(k=>[k,[k]])),'hepsi ort.':gr},O={};
  const koy=(ad,v,h,d,fi)=>{const o=O[ad]=O[ad]||{ev:[],dep:[],top:[],ll:[],P:[],Y:[],s:0},t=v.k[0]+v.k[1],D=nb(h+d,fi);o.ev.push(pd(v.k[0],h));o.dep.push(pd(v.k[1],d));o.top.push(pd(t,h+d));o.ll.push(-Math.log(Math.max(D[Math.min(t,30)],1e-7)));o.P.push(ust(D,9.5));o.Y.push(t>9.5);o.s+=h+d};
  for(let q=0;q<5;q++){const a=Math.floor(X.length*kes[q]),b=Math.floor(X.length*kes[q+1]),E=X.slice(0,a),Z=X.slice(a,b),W={};for(const k in MD){const F=E.map(v=>oz3(v,MD[k]));W[k]=[0,1].map(i=>pois(F,E.map(v=>v.k[i])))}
    const or=[0,1].map(i=>E.reduce((s,v)=>s+v.k[i],0)/a);for(const v of Z){koy('sabit',v,...or,KF.fi);for(const k in MD){const f=oz3(v,MD[k]);koy(k+' kendi',v,Math.exp(nk(W[k][0],f)),Math.exp(nk(W[k][1],f)),KF.fi)}for(const k of gr)koy(k+' site',v,...kf(...v.B[k],v.eH,v.eA),KF.fi)}}
  const rf=O[gr[0]+' kendi'],ort=A=>A.reduce((a,b)=>a+b,0)/A.length,fr=(A,B)=>{const d=A.map((x,i)=>x-B[i]),m=ort(d);return`${m>=0?'+':''}${m.toFixed(4)}±${Math.sqrt(ort(d.map(x=>(x-m)**2))/d.length).toFixed(4)}`};
  say(`${gr.join('')} ortak ${X.length}, sınav ${rf.top.length}, gerçek ${ort(X.map(v=>v.k[0]+v.k[1])).toFixed(2)}\n`+Object.entries(O).map(([k,o])=>`${k.padEnd(13)} toplam ${ort(o.top).toFixed(4)} (${fr(o.top,rf.top)}) ev ${ort(o.ev).toFixed(4)} dep ${ort(o.dep).toFixed(4)} ev+dep ${fr(o.ev.map((x,i)=>x+o.dep[i]),rf.ev.map((x,i)=>x+rf.dep[i]))} LL ${ort(o.ll).toFixed(4)} ${fr(o.ll,rf.ll)} ort ${(o.s/o.ll.length).toFixed(2)} 9.5 ${olc(o.P,o.Y)}`).join('\n'))}
const kt=ist.filter(v=>v.B.w||v.B.c||v.B.b||v.B.f||v.B.p);for(const k of SB){const X=ist.filter(v=>v.B[k]);if(X.length<500)continue;const F=X.map(v=>oz3(v,[k]));say(`kat ${k} ${X.length} `+JSON.stringify([0,1].map(i=>pois(F,X.map(v=>v.k[i])).map(c=>+c.toFixed(4)))))}
