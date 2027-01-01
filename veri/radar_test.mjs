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


// ---- KIRILMA ANI: eski gol süreci (yalnız 1X2) ile yenisi (1X2 + 2.5, yeniden eğitilmiş) yarışı. NE: test (eğitim < Tem 2025) | son (bütün arşiv, katsayı basar)
const SON=NE.startsWith('son'),VAR=+NE.slice(-1),BIT=SON?99999:T0,B=['b','p','c','f','w'],K=10,NS=18,G1=.5,G2=.3;
const oz2=(o,au)=>{const[p1,pX,p2]=guc(...o),q1=Math.log(p1/pX),q2=Math.log(p2/pX),d=q1-q2,u=q1+q2,a=Math.abs(d);if(!au)return[1,d,d*d/4,u,u*u/4,a,a*u/2,d*u/2];const L=lgt(guc2(...au)[0]);return[1,L,d,d*d/4,u,L*L,L*a,L*d]};
const pois=(F,Y)=>{const m=F[0].length;let w=new Float64Array(m);w[0]=Math.log(Y.reduce((a,b)=>a+b,0)/Y.length);for(let it=0;it<15;it++){const H=Array.from({length:m},(_,i)=>{const r=new Float64Array(m);r[i]=1;return r}),g=Float64Array.from(w,v=>-v);
    for(let n=0;n<F.length;n++){const f=F[n];let z=0;for(let i=0;i<m;i++)z+=w[i]*f[i];const p=Math.exp(z),e=Y[n]-p;for(let i=0;i<m;i++){g[i]+=e*f[i];const c=p*f[i],r=H[i];for(let j=0;j<=i;j++)r[j]+=c*f[j]}}
    for(let i=0;i<m;i++)for(let j=0;j<i;j++)H[j][i]=H[i][j];const A=H.map((r,i)=>[...r,g[i]]);for(let i=0;i<m;i++)for(let j=i+1;j<m;j++){const c=A[j][i]/A[i][i];for(let k=i;k<=m;k++)A[j][k]-=c*A[i][k]}
    const d=new Float64Array(m);for(let i=m-1;i>=0;i--){let v=A[i][m];for(let k=i+1;k<m;k++)v-=A[i][k]*d[k];d[i]=v/A[i][i]}let mx=0;w=w.map((v,i)=>{mx=Math.max(mx,Math.abs(d[i]));return v+d[i]});if(mx<1e-7)break}return Array.from(w)};
const nk=(w,f)=>{let z=0;for(let i=0;i<w.length;i++)z+=w[i]*f[i];return z};
// yeni süreç: th = [c, kp, j2, 1Y: ev durum×5, dep×5, bh, ba | ln ph | 2Y: ev×5, dep×5, bh, ba | eşitleyen hızı, rakibi | ln p2]
const SEKIL=(()=>{const f=[];for(let i=0;i<NS;i++){const t=(i+.5)*5;f.push(t<45?Math.exp(G1*(t-22.5)/45):Math.exp(G2*(t-67.5)/45))}const a=f.slice(0,9).reduce((x,y)=>x+y)/9,b=f.slice(9).reduce((x,y)=>x+y)/9;return f.map((v,i)=>i<9?v/a:v/b)})();
function yeniM(th,x,y_){const r=x-y_,lH=Math.exp(th[0]+th[1]*x)/NS,lA=Math.exp(th[0]+th[1]*y_)/NS,ph=Math.exp(th[15]),p2=VAR>=3?Math.exp(th[30]):0,mo=VAR>=2?[th[28],th[29]]:[0,0],e2=Math.exp(th[2]),top=(1+e2)/2,S=2*K*K,bh=[],ba=[];
  for(const o of[3,16]){const mh=[0,...th.slice(o,o+5)],ma=[0,...th.slice(o+5,o+10)],qh=th[o+10],qa=th[o+11],h=new Float64Array(S),a=new Float64Array(S);for(let i=0;i<K;i++)for(let j=0;j<K;j++)for(let f=0;f<2;f++){const d=i-j,k=d===0&&i===0?0:d===0?1:d===1?2:d>=2?3:d===-1?4:5,q=2*(i*K+j)+f,l=k===1;h[q]=lH*Math.exp(mh[k]+(d<0?qh*r:0)+(l?mo[f?1:0]:0));a[q]=lA*Math.exp(ma[k]-(d>0?qa*r:0)+(l?mo[f?0:1]:0))}bh.push(h);ba.push(a)}
  const f=SEKIL.map((v,i)=>v*(i<9?1:e2)/top),Eh=[],Ea=[],Fh=[],Fa=[];let bi=0,b2=0;for(let st=0;st<NS;st++){const E=bi+f[st]/2;bi+=f[st];if(st===9)b2=0;const F=b2+f[st]/2;b2+=f[st];const g=(l,ph,e)=>Float64Array.from({length:K},(_,i)=>(1+ph*i)/(1+ph*l*e));Eh.push(g(lH,ph,E));Ea.push(g(lA,ph,E));Fh.push(g(lH,st>8?p2:0,F));Fa.push(g(lA,st>8?p2:0,F))}
  return(P0,a,b)=>{let P=new Float64Array(S),bi_=0,bj=0;for(let i=0;i<K;i++)for(let j=0;j<K;j++){const v=P0[i*K+j];if(v){const q=2*(i*K+j);if(i===j){P[q]=P[q+1]=v/2}else P[q]=v;bi_=i;bj=j}}
    for(let st=a;st<b;st++){const N=new Float64Array(S),H=bh[st>8?1:0],W=ba[st>8?1:0],u=f[st];for(let i=0;i<K;i++)for(let j=0;j<K;j++)for(let z=0;z<2;z++){const q=2*(i*K+j)+z,v=P[q];if(v<1e-12)continue;let X=H[q]*u*Eh[st][i],Y=W[q]*u*Ea[st][j];if(p2&&st>8){X*=Fh[st][Math.max(0,i-bi_)];Y*=Fa[st][Math.max(0,j-bj)]}const x1=X*(1-X/2*(1-X/3)),y1=Y*(1-Y/2*(1-Y/3)),I=Math.min(i+1,K-1),J=Math.min(j+1,K-1);
      N[q]+=v*(1-x1)*(1-y1);N[2*(I*K+j)+(I===j?0:0)]+=v*x1*(1-y1);N[2*(i*K+J)+(i===J?1:0)]+=v*y1*(1-x1);N[2*(I*K+J)+(I===J?z:0)]+=v*x1*y1}P=N}
    const O=new Float64Array(K*K);for(let q=0;q<K*K;q++)O[q]=P[2*q]+P[2*q+1];return O}}
const tek=(i,j)=>{const P=new Float64Array(K*K);P[i*K+j]=1;return P},kis=v=>Math.min(v,K-1),AD=.14;
const veri=[];for(const k of B){const R=(await yukle(k)).filter(x=>x.s.every(v=>v>=0)),E=R.filter(x=>x.t<BIT),Ea=E.filter(x=>x.au),W={};for(const[a,X]of[['au',Ea],['duz',E]]){const F=X.map(x=>oz2(x.o,a==='au'?x.au:null));W[a]=[pois(F,X.map(x=>x.s[2])),pois(F,X.map(x=>x.s[3]))]}veri.push({k,R,W})}
// hücreler: (ln ev, ln dep) ızgarası × İY × MS sayımı
const C=new Map();for(const{R,W}of veri)for(const x of R){if(x.t>=BIT||!x.au)continue;const f=oz2(x.o,x.au),a=Math.round(nk(W.au[0],f)/AD),b=Math.round(nk(W.au[1],f)/AD),q=a+'|'+b;let c=C.get(q);if(!c)C.set(q,c={x:a*AD,y:b*AD,n:0,H:new Map()});c.n++;const h=kis(x.s[0])*K+kis(x.s[1]),F=c.H.get(h)||c.H.set(h,new Map()).get(h),m=kis(x.s[2])*K+kis(x.s[3]);F.set(m,(F.get(m)||0)+1)}
const HC=[...C.values()].filter(c=>c.n>=40),NT=HC.reduce((a,c)=>a+c.n,0);
for(const c of HC)for(const F of c.H.values()){F.top=0;for(const v of F.values())F.top+=v}
const kayip=th=>{let L=0;for(const c of HC){const g=yeniM(th,c.x,c.y),P=g(tek(0,0),0,9);for(const[h,F]of c.H){if(F.top<.002*c.n)continue;let n=0;const Q=g(tek(Math.floor(h/K),h%K),9,18);for(const[m,v]of F){n+=v;L-=v*Math.log(Math.max(Q[m],1e-9))}L-=n*Math.log(Math.max(P[h],1e-9))}}return L/NT};
const AC=VAR>=3?31:VAR>=2?30:28;let th=[0,1.05,.22,.03,-.02,.06,.09,.03,.02,.06,.04,0,.1,.03,0,-2.4,.03,-.02,.06,.09,.03,.02,.06,.04,0,.1,.03,0,.05,0,-2.4].slice(0,AC),fv=kayip(th);const t0=Date.now(),n_=th.length;let Hi=Array.from({length:n_},(_,i)=>Array.from({length:n_},(_,j)=>i===j?1:0));
const grad=(t,f0)=>t.map((v,i)=>{const e=i===15||i===30?.02:1e-3,a=t.slice(),b=t.slice();a[i]+=e;b[i]-=e;return(kayip(a)-kayip(b))/(2*e)});let g=grad(th,fv),it=0;
for(;it<60&&Date.now()-t0<18*6e4;it++){let d=Hi.map(r=>-r.reduce((a,v,j)=>a+v*g[j],0)),gd=d.reduce((a,v,i)=>a+v*g[i],0);if(gd>=0){Hi=Hi.map((r,i)=>r.map((_,j)=>i===j?1:0));d=g.map(v=>-v);gd=-g.reduce((a,v)=>a+v*v,0)}const mxd=Math.max(...d.map(Math.abs));let s=Math.min(1,.5/mxd),t2,f2;for(;;){t2=th.map((v,i)=>v+s*d[i]);f2=kayip(t2);if(f2<=fv+1e-4*s*gd||s<1e-6)break;s/=2}
  if(fv-f2<1e-8)break;const g2=grad(t2,f2),sk=t2.map((v,i)=>v-th[i]),yk=g2.map((v,i)=>v-g[i]),sy=sk.reduce((a,v,i)=>a+v*yk[i],0);if(sy>1e-12){const Hy=Hi.map(r=>r.reduce((a,v,j)=>a+v*yk[j],0)),yHy=yk.reduce((a,v,i)=>a+v*Hy[i],0);Hi=Hi.map((r,i)=>r.map((v,j)=>v+(1+yHy/sy)*sk[i]*sk[j]/sy-(Hy[i]*sk[j]+sk[i]*Hy[j])/sy))}th=t2;fv=f2;g=g2}
say(`${NE}: hücre ${HC.length}, eğitim satırı ${NT}, adım ${it}, kayıp ${fv.toFixed(5)}, ${((Date.now()-t0)/1e3).toFixed(0)} sn\nTH ${JSON.stringify(th.map(v=>+v.toFixed(4)))}\nGOL ${JSON.stringify(Object.fromEntries(veri.map(v=>[v.k,v.W])),(k,v)=>typeof v==='number'?+v.toFixed(4):v)}`);
if(!SON){
  const ESK=(()=>{const t=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),i=t.indexOf('const KR_TH='),j=t.indexOf('const krSkor=',i);return new Function('const KR_KK={on:1,evK:1,depK:1};let krRun;'+t.slice(i,j)+';return krMotor')()})(),oku=(P,f)=>{let s=0;for(let i=0;i<K;i++)for(let j=0;j<K;j++)if(f(i,j))s+=P[i*K+j];return s};
  const bas=(run,eski)=>{const H=run(tek(0,0),0,9);let t21=0,t12=0,al=0;const R=[];if(eski)for(const c of[-1,0,1]){const B_=new Float64Array(K*K);for(let i=0;i<K;i++)for(let j=0;j<K;j++)if(Math.sign(i-j)===c)B_[i*K+j]=H[i*K+j];R.push([c,1,B_])}else for(let q=0;q<K*K;q++)if(H[q]>2e-4){const i=Math.floor(q/K),j=q%K;R.push([Math.sign(i-j),H[q],tek(i,j)])}
    for(const[c,w,B_]of R){const F=run(B_,9,18);if(c<0)t21+=w*oku(F,(i,j)=>i>j);if(c>0)t12+=w*oku(F,(i,j)=>j>i);al+=w*oku(F,(i,j)=>i+j>=6)}return[t21,t12,al]};
  const kal=(P,Y)=>{const a=P.map((p,i)=>[p,+Y[i]]).sort((x,z)=>x[0]-z[0]),n=a.length;return[0,1,2,3,4].map(q=>{const d=a.slice(Math.floor(n*q/5),Math.floor(n*(q+1)/5));return(100*d.reduce((s,x)=>s+x[0],0)/d.length).toFixed(1)+'→'+(100*d.reduce((s,x)=>s+x[1],0)/d.length).toFixed(1)}).join(' ')};
  const TUM={};for(const{k,R,W}of veri){let s=7;const rnd=()=>(s=(s*1103515245+12345)%2147483648)/2147483648,X=R.filter(x=>x.t>=T0&&x.au).map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).slice(0,12000).map(x=>x[1]),T={};
    const ek=(ad,m,p,v)=>{for(const o of[T,TUM]){const t=(o[ad]=o[ad]||{})[m]=o[ad][m]||[[],[]];t[0].push(p);t[1].push(v)}};
    for(const x of X){const[a,b,c,d]=x.s,f=oz2(x.o,x.au),f0=oz2(x.o,null),M={eski:ESK(x.o),'yeni 2.5siz':yeniM(th,nk(W.duz[0],f0),nk(W.duz[1],f0)),yeni:yeniM(th,nk(W.au[0],f),nk(W.au[1],f))};
      for(const m in M){const[p,q,r]=bas(M[m],m==='eski');ek('başta 2/1',m,p,a<b&&c>d);ek('başta 1/2',m,q,a>b&&c<d);ek('başta 6+',m,r,c+d>=6);const F=M[m](tek(kis(a),kis(b)),9,18);if(a!==b)ek('İY geride → kazanır',m,oku(F,a<b?(i,j)=>i>j:(i,j)=>j>i),a<b?c>d:d>c);if(Math.abs(a-b)===1)ek('İY 1 fark geride → en az berabere',m,oku(F,a<b?(i,j)=>i>=j:(i,j)=>j>=i),a<b?c>=d:d>=c);if(a+b>=2)ek('İY 2+ gol → 6+',m,oku(F,(i,j)=>i+j>=6),c+d>=6);ek('İY → MS skoru (LL)',m,F[kis(c)*K+kis(d)],true)}}
    const yaz=(ad,O)=>{let m=`== ${ad}\n`;for(const o in O){m+=`[${o}] ${O[o].yeni[0].length}\n`;for(const k in O[o]){const[P,Y]=O[o][k];m+=o.includes('LL')?`  ${k.padEnd(12)} ${(-P.reduce((s,p)=>s+Math.log(Math.max(p,1e-9)),0)/P.length).toFixed(4)}\n`:`  ${k.padEnd(12)} ${olc(P,Y)} | ${kal(P,Y)}\n`}}say(m)};
    if(k==='b')yaz(k,T);if(k===B.at(-1))yaz('HEPSİ',TUM)}
}
