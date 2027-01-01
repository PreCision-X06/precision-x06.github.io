// Oranı sert düşen / çıkan: favori ve zayıf taraf. Siteye yazmaz, yalnız toplu yüzdeler.
import vm from 'node:vm';import{motorKur}from'./site_motor.mjs';
const say=s=>{console.log(s);for(const p of String(s).match(/[\s\S]{1,3500}/g))console.log('::notice title=h::'+p.replace(/%/g,'%25').replace(/\n/g,'%0A'))};
const{ctx}=await motorKur(),js=s=>vm.runInContext(s,ctx);await js('oaYukle()');const A=js('OA'),{n,S,OO,KK,dt,gecerli}=A;
const AD=['İY1.5Ü','MS3.5Ü','kazanır','2+fark','berabere','6+','ters İY/MS'],M=[];let t0=1e9,t1=0;
for(let i=0;i<n;i++){if(!gecerli[i])continue;const o=[0,2].map(q=>OO[q][i]),k=[0,2].map(q=>KK[q][i]),h=S[4*i],a=S[4*i+1],H=S[4*i+2],B=S[4*i+3];if([h,a,H,B].some(v=>v<0))continue;t0=Math.min(t0,dt[i]||1e9);t1=Math.max(t1,dt[i]);
  for(const s of[0,1]){const f=(H-B)*(s?-1:1),iy=(h-a)*(s?-1:1);M.push({t:dt[i],i,fo:o[s]<o[1-s]||(o[s]===o[1-s]&&!s),fk:k[s]<k[1-s]||(k[s]===k[1-s]&&!s),o:o[s],k:k[s],r:k[s]/o[s],y:[h+a>1,H+B>3,f>0,f>1,f===0,H+B>=6,iy*f<0]})}}

const P=[];for(let j=0;j<M.length;j+=2){const a=M[j],b=M[j+1],f=a.fo?a:b,z=a.fo?b:a;P.push([f,z])}
const S_=P.filter(([f,z])=>f.r>=1.1999||z.r<=.8001),BN=[1.6,1.8,2,2.2,2.4,2.6,2.8,3,3.3,3.7,4.5,6,1e9],yz=(X,g)=>+(100*X.filter(g).length/X.length).toFixed(1);let a=0;const T=[];
for(const b of BN){const X=S_.filter(([f])=>f.k>=a&&f.k<b);T.push([b>1e8?999:b,X.length,yz(X,([f])=>f.y[2]),yz(X,([f])=>f.y[4]),yz(X,([,z])=>z.y[2]),yz(X,([f])=>f.y[0]),yz(X,([f])=>f.y[1])]);a=b}
say(`sarsılan ${S_.length} / ${P.length} · favori değişti %${yz(S_,([f])=>!f.fk)} · genel ${yz(S_,([f])=>f.y[2])} ${yz(S_,([f])=>f.y[4])} ${yz(S_,([,z])=>z.y[2])}\n${JSON.stringify(T)}`);
// "sert düşüş İY 1.5 üstünü artırır" denetimi: Haziran 2023 sonrası, aynı kapanış oranı ve favorilikteki bütün maçlara göre
const g0=Date.UTC(2023,5,1)/864e5,Y=M.filter(m=>m.t>=g0&&m.fk),C=new Map(),bn=m=>Math.round(Math.log(m.k)/.04);for(const m of Y){const c=C.get(bn(m))||C.set(bn(m),[0,0]).get(bn(m));c[0]++;c[1]+=m.y[0]}
let s='Haz 2023+ favori düşen, İY1.5Ü fark:';a=0;for(const b of[1.1,1.2,1.3,1.4,1.5,1.6,1.8,2,2.3,3,1e9]){const X=Y.filter(m=>m.r<=.8001&&m.k>=a&&m.k<b);if(X.length)s+=` <${b}: n${X.length} ${yz(X,m=>m.y[0])} (${(yz(X,m=>m.y[0])-100*X.reduce((q,m)=>{const c=C.get(bn(m));return q+c[1]/c[0]},0)/X.length).toFixed(1)})`;a=b}
const X=Y.filter(m=>m.r<=.8001);say(s+` | hepsi n${X.length} ${(yz(X,m=>m.y[0])-100*X.reduce((q,m)=>{const c=C.get(bn(m));return q+c[1]/c[0]},0)/X.length).toFixed(2)}`);
