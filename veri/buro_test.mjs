// Radar geriye dönük testi: siteye ve arşivlere YAZMAZ, yalnız toplu yüzdeleri basar. node veri/radar_test.mjs <b|w|f|p|c|i|havuz>
import fs from 'node:fs';import vm from 'node:vm';import { motorKur } from './site_motor.mjs';
const NE=process.argv[2]||'A-0',T0=20270,V0=19905; // 2025-07-01 test başı · 2024-07-01 doğrulama başı (gün)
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
    if(k==='i'||k==='b25')R.push({...x,o:kp,au:al(i,11,12),kg:al(i,15,16)});else if(ac)R.push({...x,o:ac,au:al(i,9,10),kg:al(i,13,14),ko:kp,kau:al(i,11,12),kkg:al(i,15,16)})}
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

// Hangi büro daha sağlam? Aynı maçlarda her büro kendi arşivi (yalnız T1 öncesi) ve kendi oranıyla: Gol Motoru (1X2+2.5) ve sürpriz tabloları (ilk 20 ikiz + havuz)
const[KM,PR]=NE.split('-'),pr=+PR,KP=KM==='K',SET={A:['b','w','f','p','c'],C:['w','f','p','c'],H:['w','f','p','c','h'],G:['b','w','f','p','c','h'],K:['b25','i','w','f','p','c']}[KM],T1=KM==='H'||KM==='G'?20635:T0,ND=1000,kK=js('kKucuk'),V4=js('V4');
const an=x=>x.t+'|'+x.s.join(',')+'|'+sade(x.h),RR={};
for(const k of SET){let R=(await yukle(k)).filter(x=>x.s.every(v=>v>=0));if(KP&&k!=='b25'&&k!=='i')R=R.filter(x=>x.ko).map(x=>({...x,o:x.ko,au:x.kau}));RR[k]=R}
const MP=SET.map(k=>{const m=new Map();for(const x of RR[k])if(x.t>=T1&&x.au){const a=an(x);m.set(a,m.has(a)?null:x)}return m}),OR=[...MP[0].keys()].filter(a=>MP.every(m=>m.get(a))).sort();
const rnd=rast(11),Q=OR.map(a=>[rnd(),a]).sort((a,b)=>a[0]-b[0]).slice(pr*ND,pr*ND+ND).map(x=>x[1]);
if(!pr)say(`${KM} ortak ${OR.length} · test dönemi 2.5 oranlı `+SET.map((k,i)=>k+' '+MP[i].size).join(' ')+' · eğitim '+SET.map(k=>{const E=RR[k].filter(x=>x.t<T1);return k+' '+E.length+'/'+E.filter(x=>x.au).length}).join(' '));
const OY=[s=>s[2]+s[3]>1.5,s=>s[2]+s[3]>2.5,s=>s[2]+s[3]>3.5,s=>s[2]+s[3]>=6,s=>s[2]>0&&s[3]>0,s=>s[0]+s[1]>0,s=>s[0]+s[1]>1,s=>(s[0]-s[1])*(s[2]-s[3])<0],NO=OY.length,AD=['1.5','2.5','3.5','6+','KG','İY.5','İY1.5','ters'];
function kur(k,d3){const E=RR[k].filter(x=>x.t<T1&&(!d3||x.au)),n=E.length,a1=new Float64Array(n),a2=new Float64Array(n),L=new Float64Array(n),z=new Float64Array(n),kod=new Uint8Array(n),T=new Uint8Array(n);
  E.forEach((x,i)=>{const[p,q,r]=guc(...x.o);a1[i]=Math.log(p/q);a2[i]=Math.log(r/q);if(d3)L[i]=lgt(guc2(...x.au)[0]);z[i]=Math.pow(.5,(T1-x.t)/365.25/8);let c=0;OY.forEach((f,q)=>{if(f(x.s))c|=1<<q});kod[i]=c;T[i]=Math.min(x.s[2]+x.s[3],10)});
  const sd=A=>{let s=0,q=0;for(const v of A){s+=v;q+=v*v}return Math.sqrt(q/n-(s/n)**2)},c25=d3?(sd(a1)+sd(a2))/2/sd(L):0;
  let d=0;if(d3){const e=E.filter(x=>x.t<T1-730),y=E.filter(x=>x.t>=T1-730);if(e.length>8000&&y.length>5000){const F=e.map(x=>oz2(x.o,x.au)),w=[2,3].map(q=>pois(F,e.map(x=>x.s[q])));let a=0,b=0;for(const x of y){const f=oz2(x.o,x.au);a+=x.s[2]+x.s[3];b+=Math.exp(nk(w[0],f))+Math.exp(nk(w[1],f))}d=Math.max(-.08,Math.min(.08,Math.log(a/b)))}}
  const gen=[0,d].map(s=>{const G=new Float64Array(NO+11);let t=0;for(let i=0;i<n;i++){const w=z[i]*Math.exp(s*T[i]);t+=w;for(let q=0;q<NO;q++)if(kod[i]>>q&1)G[q]+=w;G[NO+T[i]]+=w}return G.map(v=>v/t)});
  return{n,a1,a2,L,z,kod,T,c25,d,gen,D:new Float64Array(n),d3}}
function sor(M,x){const{n,a1,a2,L,z,kod,T,c25,d,gen,D,d3}=M,[p,q,r]=guc(...x.o),q1=Math.log(p/q),q2=Math.log(r/q),ql=d3?lgt(guc2(...x.au)[0]):0;for(let i=0;i<n;i++){const a=a1[i]-q1,b=a2[i]-q2,e=(L[i]-ql)*c25;D[i]=a*a+b*b+e*e}
  const sg=Math.max(V4.SIGMA_CARPANI*Math.sqrt(kK(D,Math.min(V4.HAVUZ_K,n))),V4.SIGMA_TABAN),s2=2*sg*sg,A=[0,1].map(()=>new Float64Array(NO+11)),sw=[0,0],sq=[0,0],C=[];for(let i=0;i<n;i++)if(D[i]<16*s2){const k=Math.exp(-D[i]/s2)*z[i],c=kod[i];C.push([k,i]);for(const v of[0,1]){const w=v?k*Math.exp(d*T[i]):k;sw[v]+=w;sq[v]+=w*w;const B=A[v];for(let q=0;q<NO;q++)if(c>>q&1)B[q]+=w;B[NO+T[i]]+=w}}
  C.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);let l6=0,lt=0;for(const[,i]of C.slice(0,20)){if(kod[i]>>3&1)l6++;if(kod[i]>>7&1)lt++}
  return{P:[0,1].map(v=>{const ne=sw[v]**2/sq[v];return A[v].map((a,q)=>(ne*a/sw[v]+30*gen[v][q])/(ne+30))}),l6,lt}}
const auc=(V,Y)=>{const a=V.map((v,i)=>[v,Y[i]]).sort((x,z)=>x[0]-z[0]);let R=0,c=0;for(let i=0;i<a.length;){let j=i;while(j<a.length&&a[j][0]===a[i][0])j++;for(let k=i;k<j;k++)if(a[k][1]){R+=(i+j+1)/2;c++}i=j}return(R-c*(c+1)/2)/(c*(a.length-c))};
const sn=Q.map(a=>MP[0].get(a).s),Y6=sn.map(OY[3]),Yt=sn.map(OY[7]),out={n:Q.length,y:OY.map(f=>sn.filter(f).length),g:sn.reduce((a,s)=>a+s[2]+s[3],0),B:{}},RF={},tb=Date.now();
const YN=[['b',1],['c',1]];if(KP){await js("loadDB(DB2,DN2,N2).then(d=>{globalThis.__d2=d})");const d=js('__d2');RR.B=[];for(let i=0;i<d.n;i++){const o=[0,1,2].map(q=>Math.round(d.O[q][i]*100)/100);if(d.dt[i]>=16436&&d.dt[i]<T1&&o.every(x=>x>1.01))RR.B.push({t:d.dt[i],h:'',o,au:null,s:[0,1,2,3].map(q=>d.S[4*i+q])})}YN.push(['B',0])}
for(const[k,d3]of YN){const M=kur(k,d3),mp=MP[SET.indexOf(k==='B'?'b25':k)],R=Q.map(a=>sor(M,mp.get(a)));
  for(const v of d3&&M.d?[0,1]:[0]){const ad=k+(d3?'+2.5':'')+(v?' düz':''),ll=Array(NO+1).fill(0),pt=Array(NO).fill(0);let g=0;const dd=[];R.forEach((r,i)=>{const P=r.P[v],s=sn[i];let t=0;for(let q=0;q<NO;q++){pt[q]+=P[q];ll[q]-=Math.log(Math.max(1e-5,OY[q](s)?P[q]:1-P[q]))}const l=-Math.log(Math.max(1e-6,P[NO+Math.min(s[2]+s[3],10)]));ll[NO]+=l;dd.push(l);for(let t=0;t<11;t++)g+=t*P[NO+t]});
    const rf=RF.x||(RF.x=dd);out.B[ad]={n:M.n,d:M.d,ll,pt,g,f2:dd.reduce((a,l,i)=>a+(l-rf[i])**2,0),a6:auc(R.map(r=>r.P[v][3]),Y6),at:auc(R.map(r=>r.P[v][7]),Yt),l6:auc(R.map(r=>r.l6),Y6),lt:auc(R.map(r=>r.lt),Yt),
      h6:[1,3,5].map(e=>{const I=R.map((r,i)=>r.l6>=e?i:-1).filter(i=>i>=0);return[I.length,I.filter(i=>Y6[i]).length]}),ht:[1,2,3].map(e=>{const I=R.map((r,i)=>r.lt>=e?i:-1).filter(i=>i>=0);return[I.length,I.filter(i=>Yt[i]).length]})}}}
out.sn=(Date.now()-tb)/1e3;say('JSON '+JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(4):v));

if(pr===3){ // Crown için güncel gol düzeltmesi: bütün arşivle, sitedeki işlevle
  const R=RR.c.filter(x=>x.au),tm=R.reduce((m,x)=>Math.max(m,x.t),0),e=R.filter(x=>x.t<tm-730),F=e.map(x=>oz2(x.o,x.au)),w=[2,3].map(q=>pois(F,e.map(x=>x.s[q])).map(v=>+v.toFixed(5)));let a=0,b=0;for(const x of R)if(x.t>=tm-730){const f=oz2(x.o,x.au);a+=x.s[2]+x.s[3];b+=Math.exp(nk(w[0],f))+Math.exp(nk(w[1],f))}
  const s=await js("buroYukle('c')");ctx.__c=s.D;say(`CROWN n ${R.length} eski ${e.length} GOL_ES ${JSON.stringify(w)} sapma ${Math.log(a/b).toFixed(5)} · Bet365 denklemiyle ${js('golSapma(__c)').toFixed(5)} · 2.5siz ${s.D.n}`);
  // sitenin golDagilim'i Crown arşiviyle = test çekirdeği mi?
  js(`{const H=v4Hazirla(__c);for(let i=0;i<__c.n;i++)if(!(__c.dt[i]>0&&__c.dt[i]<${T1}))H.gecerli[i]=0;__c._sk25=null;__c._gsap=0}`);const M=kur('c',1),gd=js('golDagilim'),mp=MP[SET.indexOf('c')];let mx=0;for(const q of Q.slice(0,40)){const x=mp.get(q),r=gd(ctx.__c,x.o,x.au),p=sor(M,x).P[0];for(let t=0;t<11;t++)mx=Math.max(mx,Math.abs(r.P.T[t]-p[NO+t]))}say('site = test en büyük fark '+mx.toFixed(5))}
