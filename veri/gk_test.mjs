// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './site_motor.mjs';
const NE=process.argv[2]||'gol',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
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
if(NE.startsWith('gol')){ // Gol Motoru: arşiv ikizi (yalnız Tem 2025 öncesi) ile Kırılma Anı gol motoru yarışı
  const R=(await yukle('b')).filter(x=>x.s.every(v=>v>=0)),E=R.filter(x=>x.t<T0),W={au:0,duz:0};for(const a of['au','duz']){const X=E.filter(x=>a==='duz'||x.au),F=X.map(x=>oz2(x.o,a==='au'?x.au:null));W[a]=[pois(F,X.map(x=>x.s[2])),pois(F,X.map(x=>x.s[3]))]}
  {const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),i=h.indexOf('const KR_B0='),j=h.indexOf('const krSkor=',i);js('const KR_KK={on:.5,evK:1.7,depK:1.5};var krRun;'+h.slice(i,j))}ctx.__W=W;js(`KR_GOL.b=__W;globalThis.__H=v4Hazirla(D);for(let i=0;i<D.n;i++)if(!(D.dt[i]>0&&D.dt[i]<${T0}))__H.gecerli[i]=0`);
  const rad=model(R.filter(x=>x.t<T0),x=>[x.o,x.au,null],T0),rnd=rast(),X=R.filter(x=>x.t>=T0&&x.au).map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).slice(+NE.split('-')[1]*300,+NE.split('-')[1]*300+300).map(x=>x[1]),pay=NE.startsWith('gol2'),tb=Date.now(),sr=[0,0,0];
  const gd=js('golDagilim'),D=js('D'),kr=js('krMotor'),K=10;
  const mot=(o,au)=>{const run=kr(o,au,'b'),P=new Float64Array(100);P[0]=1;const H=run(P,0,9),F=new Float64Array(100);for(let q=0;q<100;q++)if(H[q]>1e-5){const B=new Float64Array(100);B[q]=H[q];const Z=run(B,9,18,[],[Math.floor(q/10),q%10]);for(let z=0;z<100;z++)F[z]+=Z[z]}
    const O={T:Array(11).fill(0),I:Array(7).fill(0),E:Array(8).fill(0),D:Array(8).fill(0)};let kg=0,tp=0;for(let i=0;i<K;i++)for(let j=0;j<K;j++){const v=F[i*K+j];tp+=v;O.T[Math.min(i+j,10)]+=v;O.E[Math.min(i,7)]+=v;O.D[Math.min(j,7)]+=v;if(i&&j)kg+=v;O.I[Math.min(i+j,6)]+=H[i*K+j]}for(const k in O)O[k]=O[k].map(v=>v/tp);return{P:O,kg:kg/tp}};
  const OLY=[['0.5 Üst',(r)=>ust(r.P.T,.5),s=>s[2]+s[3]>0],...[1.5,2.5,3.5,4.5,5.5].map(h=>[h+' Üst',r=>ust(r.P.T,h),s=>s[2]+s[3]>h]),['KG',r=>r.kg,s=>s[2]>0&&s[3]>0],...[.5,1.5,2.5].map(h=>['İY '+h,r=>ust(r.P.I,h),s=>s[0]+s[1]>h]),...[.5,1.5,2.5].map(h=>['Ev '+h,r=>ust(r.P.E,h),s=>s[2]>h]),...[.5,1.5,2.5].map(h=>['Dep '+h,r=>ust(r.P.D,h),s=>s[3]>h])];
  const S={},ekle=(m,r,s)=>{const t=S[m]=S[m]||{d:[0,0,0,0,0],n:0,o:OLY.map(()=>[[],[]]),b:[0,0,0,0]};t.n++;const g=(A,k)=>Math.log(Math.max(A[Math.min(k,A.length-1)],1e-6));t.d[0]-=g(r.P.T,s[2]+s[3]);t.d[1]-=g(r.P.I,s[0]+s[1]);t.d[2]-=g(r.P.E,s[2]);t.d[3]-=g(r.P.D,s[3]);const or=A=>A.reduce((a,v,k)=>a+v*k,0);t.b[0]+=or(r.P.T);t.b[1]+=s[2]+s[3];t.b[2]+=or(r.P.I);t.b[3]+=s[0]+s[1];OLY.forEach(([,f,y_],i)=>{t.o[i][0].push(f(r));t.o[i][1].push(y_(s))})};
  const kar=(a,b)=>({kg:(a.kg+b.kg)/2,P:Object.fromEntries(Object.keys(a.P).map(k=>[k,Array.from(a.P[k]).map((v,i)=>(v+b.P[k][i])/2)]))});
  for(const x of X){if(Date.now()-tb>11*6e4)break;const au=pay?null:x.au,t0=Date.now(),a=gd(D,x.o,au),t1=Date.now(),b=mot(x.o,au);sr[0]+=t1-t0;sr[1]+=Date.now()-t1;sr[2]=a&&a.m;if(!a)continue;ekle('ikiz (şimdiki)',a,x.s);ekle('yeni motor',b,x.s);ekle('karma',kar(a,b),x.s)}
  // parça toplamları: LL [toplam, İY, ev, dep], ortalamalar, her olayda [LL toplamı, tahmin toplamı, gerçek toplamı], 5 sabit dilim [n, tahmin, gerçek]
  const ll=(P,Y)=>-P.reduce((s,p,i)=>{p=Math.min(Math.max(p,1e-4),.9999);return s+Math.log(Y[i]?p:1-p)},0),C={};
  for(const k in S){const u=S[k];C[k]={n:u.n,d:u.d,b:u.b,o:Object.fromEntries(OLY.map(([ad],i)=>{const[P,Y]=u.o[i];return[ad,[ll(P,Y),P.reduce((a,b)=>a+b,0),Y.filter(Boolean).length]]})),dl:Object.fromEntries([['5.5 Üst',[.03,.05,.07,.1]],['2.5 Üst',[.4,.47,.53,.6]]].map(([ad,c])=>{const[P,Y]=u.o[OLY.findIndex(z=>z[0]===ad)],z=Array.from({length:5},()=>[0,0,0]);P.forEach((p,i)=>{const b=z[c.filter(v=>p>v).length];b[0]++;b[1]+=p;b[2]+=+Y[i]});return[ad,z]}))}}
  say('JSON '+JSON.stringify({sr,C},(k,v)=>typeof v==='number'?+v.toFixed(3):v));
}else{ // Korner: Flashscore korner kayıtları (veri dalı) + arşivdeki açılış oranı
  const J=f=>JSON.parse(fs.readFileSync(new URL('../kor/'+f,import.meta.url),'utf8')),M=J('kor_mac.json'),GM=J('kor_gol.json'),KM=JSON.parse(fs.readFileSync(new URL('../korner.json',import.meta.url),'utf8')),AL=.07;
  const V=Object.entries(M).filter(([,v])=>v.length>=5&&v[3]!=='bekle').map(([id,v])=>({id,ko:v[0],h:v[1],a:v[2],k:[v[3],v[4]],y:[v[5],v[6]],g:GM[id]})).sort((a,b)=>a.ko-b.ko),G={};
  for(const v of V){v.H=(G[v.h]||[]).slice(-20);v.A=(G[v.a]||[]).slice(-20);(G[v.h]=G[v.h]||[]).push([v.k[0],v.k[1]]);(G[v.a]=G[v.a]||[]).push([v.k[1],v.k[0]])}
  const ist=V.filter(v=>v.g&&v.H.length>=5&&v.A.length>=5&&v.k[0]+v.k[1]>1),an=(t,s)=>t+'|'+s.join(','),ara=new Map();for(const v of ist){const t=Math.floor((v.ko+3*3600e3)/864e5),s=[v.g[5],v.g[6],v.g[3],v.g[4]];for(const d of[-1,0,1]){const k=an(t+d,s);(ara.get(k)||ara.set(k,[]).get(k)).push(v)}}
  const say_={};for(const k of['b','w','f','p','c']){for(const x of await yukle(k)){if(x.t<20300)continue;for(const v of ara.get(an(x.t,x.s))||[])if(!v.o||(!v.au&&x.au)){if(sade(x.h)===sade(v.g[7])&&sade(x.h).length>2){v.o=x.o;v.au=x.au;v.b=k;say_[k]=(say_[k]||0)+1}}}}
  const X=ist.filter(v=>v.o);say(`korner: sınanabilir ${ist.length}, oranlı ${X.length} ${JSON.stringify(say_)} · son ${new Date(X.at(-1).ko).toISOString().slice(0,10)} ilk ${new Date(X[0].ko).toISOString().slice(0,10)}`);
  const ew0=(R,q)=>{let f=null;for(const r of R)f=f===null?r[q]:f+AL*(r[q]-f);return f},duz=(R,q,m)=>{const r=R.filter(z=>z[0]+z[1]>1);return(r.reduce((s,z)=>s+z[q],0)+m*4.8)/(r.length+m)},cl=x=>Math.log(Math.max(.5,x)),top=R=>R.reduce((s,r)=>s+r[0]+r[1],0)/R.length;
  for(const v of X){const o=v.o,iv=o.map(x=>1/x),s=iv[0]+iv[1]+iv[2],[ph,p0,pa]=iv.map(x=>x/s),u=v.au?1/v.au[0]/(1/v.au[0]+1/v.au[1]):.5,f=[cl(ew0(v.H,0)),cl(ew0(v.H,1)),cl(ew0(v.A,0)),cl(ew0(v.A,1)),Math.log(ph/pa),p0,Math.log((top(v.H)+top(v.A))/2),Math.log(u/(1-u)),1],l=b=>Math.exp(b[0]+f.reduce((t,z,i)=>t+b[i+1]*z,0));v.E=[l(KM.model.ev),l(KM.model.dep)];
    const[p1,pX,p2]=guc(...o),q=Math.log(p1/p2),L=v.au?lgt(guc2(...v.au)[0]):0,F=m=>[duz(v.H,0,m),duz(v.H,1,m),duz(v.A,0,m),duz(v.A,1,m)].map(z=>Math.log(z/4.8));
    v.F={oran:[1,q,Math.abs(q),L],...Object.fromEntries([5,10,20].map(m=>['form+oran m'+m,[1,q,Math.abs(q),L,...F(m)]])),'tempo+oran':[1,q,Math.abs(q),L,Math.log((duz(v.H,0,10)+duz(v.H,1,10)+duz(v.A,0,10)+duz(v.A,1,10))/19.2)],form:[1,...F(10)]}}
  const pd=(y_,m)=>2*((y_?y_*Math.log(y_/m):0)-(y_-m)),nb=js('nbDag'),O={},kes=[.4,.55,.7,.85,1];let cov=null;
  const koy=(ad,v,h,d,fi)=>{const o=O[ad]=O[ad]||{n:0,s:[0,0,0],P:[[],[],[]],Y:[[],[],[]],ll:0,T:[]},t=v.k[0]+v.k[1],D_=nb(h+d,fi);o.n++;o.s[0]+=pd(v.k[0],h);o.s[1]+=pd(v.k[1],d);o.s[2]+=pd(t,h+d);o.ll-=Math.log(Math.max(D_[Math.min(t,30)],1e-7));[8.5,9.5,10.5].forEach((c,i)=>{o.P[i].push(ust(D_,c));o.Y[i].push(t>c)});o.T.push([h+d,t,h,v.k[0],d,v.k[1]])};
  for(let q=0;q<4;q++){const a=Math.floor(X.length*kes[q]),b=Math.floor(X.length*kes[q+1]),E=X.slice(0,a),Z=X.slice(a,b),or=i=>E.reduce((s,v)=>s+v.k[i],0)/a,W={};for(const k in X[0].F){const F=E.map(v=>v.F[k]);W[k]=[0,1].map(i=>pois(F,E.map(v=>v.k[i])));W[k].fi=Math.max(1e-3,E.reduce((s,v)=>{const m=Math.exp(nk(W[k][0],v.F[k]))+Math.exp(nk(W[k][1],v.F[k]));return s+((v.k[0]+v.k[1]-m)**2-m)/m/m},0)/a)}
    for(const v of Z){koy('sabit ortalama',v,or(0),or(1),.02);koy('ŞİMDİKİ',v,...v.E,KM.model.fi);for(const k in W)koy(k,v,Math.exp(nk(W[k][0],v.F[k])),Math.exp(nk(W[k][1],v.F[k])),W[k].fi)}}
  let m='';for(const k in O){const o=O[k];m+=`${k.padEnd(17)} sapma ev ${(o.s[0]/o.n).toFixed(4)} dep ${(o.s[1]/o.n).toFixed(4)} toplam ${(o.s[2]/o.n).toFixed(4)} LL ${(o.ll/o.n).toFixed(4)} | 9.5 Üst ${olc(o.P[1],o.Y[1])}\n`}say(`sınav ${O.ŞİMDİKİ.n} maç\n`+m);
  m='';for(const k in O){const s=O[k].T.sort((a,b)=>a[0]-b[0]),n=s.length;m+=k.padEnd(17)+[0,1,2,3,4].map(q=>{const d=s.slice(n*q/5|0,n*(q+1)/5|0),r=i=>(d.reduce((a,x)=>a+x[i],0)/d.length).toFixed(1);return r(0)+'→'+r(1)}).join('  ')+'\n'}say('beşte birlik dilimler: tahmin→gerçek toplam\n'+m);
  m='';for(const k in X[0].F){const F=X.map(v=>v.F[k]),w=[0,1].map(i=>pois(F,X.map(v=>v.k[i]))),T=X.map(v=>[Math.exp(nk(w[0],v.F[k])),Math.exp(nk(w[1],v.F[k])),v.k]),f=(a,b)=>T.reduce((s,t)=>s+((b(t)-a(t))**2-a(t))/a(t)**2,0)/T.length;m+=`${k}: ${JSON.stringify(w.map(r=>r.map(c=>+c.toFixed(4))))} fi ${f(t=>t[0]+t[1],t=>t[2][0]+t[2][1]).toFixed(4)} ev ${f(t=>t[0],t=>t[2][0]).toFixed(4)} dep ${f(t=>t[1],t=>t[2][1]).toFixed(4)}\n`}
  const I=V.filter(v=>v.y[0]!=null&&v.k[0]+v.k[1]>1),p=I.reduce((s,v)=>s+v.y[0]+v.y[1],0)/I.reduce((s,v)=>s+v.k[0]+v.k[1],0);say('bütün veri katsayıları\n'+m+`İY payı ${p.toFixed(4)} (${I.length} maç)`);
}
