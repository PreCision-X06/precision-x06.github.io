// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './site_motor.mjs';
const NE=process.argv[2]||'4-0',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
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

// Gol Motoru güncellik testi: her sezon yalnız öncesindeki maçlarla. NE: sezon-parça (0 = 2021/22 … 4 = 2025/26 ve sonrası)
const SON=NE==='son',[SZ,PR]=SON?[4,0]:NE.split('-').map(Number),BAS=[2021,2022,2023,2024,2025].map(a=>Date.UTC(a,6,1)/864e5),T1=BAS[SZ],T2=SZ<4?BAS[SZ+1]:99999,ND=SON?60:800,KY=[];
const R=(await yukle('b')).filter(x=>x.s.every(v=>v>=0)&&x.au),E=R.filter(x=>x.t<T1),Z=R.filter(x=>x.t>=T1&&x.t<T2),n=E.length;
// sapma: eski verilerle kurulan gol denklemi son 365 / 730 günde ne kadar şaştı
const F=E.map(x=>oz2(x.o,x.au)),sap=g=>{const I=[];for(let i=0;i<n;i++)if(E[i].t<T1-g)I.push(i);const f=I.map(i=>F[i]),w=[2,3].map(q=>pois(f,I.map(i=>E[i].s[q])));let a=0,b=0,c=0;for(let i=0;i<n;i++)if(E[i].t>=T1-g){b+=Math.exp(nk(w[0],F[i]))+Math.exp(nk(w[1],F[i]));a+=E[i].s[2]+E[i].s[3];c++}return[Math.log(a/b),c,w]},[d1,c1]=sap(365),[d2]=sap(730);
const wT=[2,3].map(q=>pois(F,E.map(x=>x.s[q])));let ga=0,gb=0;for(const x of Z){const f=oz2(x.o,x.au);gb+=Math.exp(nk(wT[0],f))+Math.exp(nk(wT[1],f));ga+=x.s[2]+x.s[3]}
// ikiz çekirdeği (sitedekiyle aynı uzaklık, genişlik, yumuşatma), farklı ağırlıklarla
const a1=new Float64Array(n),a2=new Float64Array(n),L=new Float64Array(n),sd=A=>{let s=0,q=0;for(const v of A){s+=v;q+=v*v}return Math.sqrt(q/n-(s/n)**2)};E.forEach((x,i)=>{const[p,q,r]=guc(...x.o);a1[i]=Math.log(p/q);a2[i]=Math.log(r/q);L[i]=lgt(guc2(...x.au)[0])});
js('0');ctx.__a=[a1,a2,L,Uint8Array.from({length:n},()=>1)];const c25=js('sk25({n:__a[0].length},__a[0],__a[1],__a[2],__a[3])'),kK=js('kKucuk'),V4=js('V4');
const VR={};for(const h of[8,4,2,1])VR['yarı ömür '+h]=[h,0];VR['sapma 1y']=[8,d1];VR['sapma 2y']=[8,d2];VR['sapma 1y yarım']=[8,d1/2];VR['ömür 4 + sapma yarım']=[4,d1/2];
const ad=Object.keys(VR),NV=ad.length,wg=ad.map(k=>{const[h,d]=VR[k],w=new Float64Array(n);for(let i=0;i<n;i++)w[i]=Math.pow(.5,(T1-E[i].t)/365.25/h)*Math.exp(d*(E[i].s[2]+E[i].s[3]));return w});
const OL_=[s=>s[2]+s[3]>1.5,s=>s[2]+s[3]>2.5,s=>s[2]+s[3]>3.5,s=>s[2]+s[3]>=6,s=>s[2]>0&&s[3]>0,s=>s[0]+s[1]>0,s=>s[0]+s[1]>1],NO=OL_.length,kod=new Uint8Array(n),Tt=new Uint8Array(n);E.forEach((x,i)=>{let c=0;OL_.forEach((f,q)=>{if(f(x.s))c|=1<<q});kod[i]=c;Tt[i]=Math.min(x.s[2]+x.s[3],10)});
const gen=wg.map(w=>{const o=new Float64Array(NO+11);let s=0;for(let i=0;i<n;i++){s+=w[i];for(let q=0;q<NO;q++)if(kod[i]>>q&1)o[q]+=w[i];o[NO+Tt[i]]+=w[i]}return o.map(v=>v/s)});
const rnd=(s=>()=>(s=(s*1103515245+12345)%2147483648)/2147483648)(11),X=Z.map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).slice(PR*ND,PR*ND+ND).map(x=>x[1]),O=ad.map(()=>({ll:Array(NO+1).fill(0),p:Array(NO).fill(0),f:0,f2:0,g:0})),yy=Array(NO).fill(0);let yg=0,N_=0;const tb=Date.now(),D2=new Float64Array(n);
for(const x of X){if(Date.now()-tb>12*6e4)break;N_++;const[p,q,r]=guc(...x.o),q1=Math.log(p/q),q2=Math.log(r/q),ql=lgt(guc2(...x.au)[0]);for(let i=0;i<n;i++){const a=a1[i]-q1,b=a2[i]-q2,e=(L[i]-ql)*c25;D2[i]=a*a+b*b+e*e}
  const sg=Math.max(V4.SIGMA_CARPANI*Math.sqrt(kK(D2,Math.min(V4.HAVUZ_K,n))),V4.SIGMA_TABAN),s2=2*sg*sg,I=[],K_=[];for(let i=0;i<n;i++)if(D2[i]<16*s2){I.push(i);K_.push(Math.exp(-D2[i]/s2))}
  let b0=0;const gt=Math.min(x.s[2]+x.s[3],10);yg+=x.s[2]+x.s[3];OL_.forEach((f,q)=>yy[q]+=f(x.s));
  for(let v=0;v<NV;v++){const A=new Float64Array(NO+11),W=wg[v];let sw=0,sq=0;for(let j=0;j<I.length;j++){const i=I[j],w=K_[j]*W[i],c=kod[i];sw+=w;sq+=w*w;for(let q=0;q<NO;q++)if(c>>q&1)A[q]+=w;A[NO+Tt[i]]+=w}const ne=sw*sw/sq,P=A.map((a,q)=>(ne*a/sw+30*gen[v][q])/(ne+30)),o=O[v];
    for(let q=0;q<NO;q++){o.p[q]+=P[q];o.ll[q]-=Math.log(Math.max(1e-5,OL_[q](x.s)?P[q]:1-P[q]))}if(SON&&ad[v]==='sapma 2y')KY.push([x,Array.from(P)]);const l=-Math.log(Math.max(1e-6,P[NO+gt]));o.ll[NO]+=l;if(!v)b0=l;o.f+=l-b0;o.f2+=(l-b0)**2;for(let t=0;t<11;t++)o.g+=t*P[NO+t]}}
say('JSON '+JSON.stringify({sz:SZ,n:N_,ney:n,zn:Z.length,d1,d2,gz:[gb/Z.length,ga/Z.length],yg,yy,O:Object.fromEntries(ad.map((k,i)=>[k,O[i]])),sn:(Date.now()-tb)/1e3},(k,v)=>typeof v==='number'?+v.toFixed(4):v));

if(SON){const tm=Math.max(...[R.reduce((m,x)=>Math.max(m,x.t),0)]),I=R.filter(x=>x.t<tm-730),f=I.map(x=>oz2(x.o,x.au)),w=[2,3].map(q=>pois(f,I.map(x=>x.s[q])).map(v=>+v.toFixed(5)));
  let a=0,b=0;for(const x of R)if(x.t>=tm-730){const g=oz2(x.o,x.au);a+=x.s[2]+x.s[3];b+=Math.exp(nk(w[0],g))+Math.exp(nk(w[1],g))}
  ctx.__w=w;js('GOL_ES[0]=__w[0];GOL_ES[1]=__w[1]');const t0=Date.now(),ds=js('golSapma(D)'),sure=Date.now()-t0,ORJ=js('D._gsap');
  js(`for(let i=0,H=v4Hazirla(D);i<D.n;i++)if(!(D.dt[i]>0&&D.dt[i]<${T1}))H.gecerli[i]=0;D._sk25=null`);ctx.__d=d2;js('D._gsap=__d');const gd=js('golDagilim'),D=js('D');let mx=0,sm=0,bz=0;
  for(const[x,P]of KY){const r=gd(D,x.o,x.au),y=[ust(r.P.T,1.5),ust(r.P.T,2.5),ust(r.P.T,3.5),ust(r.P.T,5.5),r.kg,ust(r.P.I,.5),ust(r.P.I,1.5)],e=Math.max(...y.map((v,i)=>Math.abs(v-P[i])));mx=Math.max(mx,e);sm+=e;const tt=Array.from(r.P.T).reduce((a,v)=>a+v,0);if(Math.abs(tt-1)>1e-6)bz++}
  say(`son gün ${tm} (${new Date(tm*864e5).toISOString().slice(0,10)}) GOL_ES ${JSON.stringify(w)} · sapma test ${Math.log(a/b).toFixed(5)} site ${ds.toFixed(5)} (${sure} ms) · site = test? en büyük fark ${mx.toFixed(5)} ortalama ${(sm/KY.length).toFixed(5)} toplamı 1 olmayan ${bz} / ${KY.length}`)}
function ust(A,h){let s=0;for(let k=Math.floor(h)+1;k<A.length;k++)s+=A[k];return s}
