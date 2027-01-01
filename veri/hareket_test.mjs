// Oranı sert düşen / çıkan: favori ve zayıf taraf. Siteye yazmaz, yalnız toplu yüzdeler.
import vm from 'node:vm';import{motorKur}from'./site_motor.mjs';
const say=s=>{console.log(s);for(const p of String(s).match(/[\s\S]{1,3500}/g))console.log('::notice title=h::'+p.replace(/%/g,'%25').replace(/\n/g,'%0A'))};
const{ctx}=await motorKur(),js=s=>vm.runInContext(s,ctx);await js('oaYukle()');const A=js('OA'),{n,S,OO,KK,dt,gecerli}=A;
const AD=['İY1.5Ü','MS3.5Ü','kazanır','2+fark','berabere','6+','ters İY/MS'],M=[];let t0=1e9,t1=0;
for(let i=0;i<n;i++){if(!gecerli[i])continue;const o=[0,2].map(q=>OO[q][i]),k=[0,2].map(q=>KK[q][i]),h=S[4*i],a=S[4*i+1],H=S[4*i+2],B=S[4*i+3];if([h,a,H,B].some(v=>v<0))continue;t0=Math.min(t0,dt[i]||1e9);t1=Math.max(t1,dt[i]);
  for(const s of[0,1]){const f=(H-B)*(s?-1:1),iy=(h-a)*(s?-1:1);M.push({t:dt[i],i,fo:o[s]<o[1-s]||(o[s]===o[1-s]&&!s),fk:k[s]<k[1-s]||(k[s]===k[1-s]&&!s),o:o[s],k:k[s],r:k[s]/o[s],y:[h+a>1,H+B>3,f>0,f>1,f===0,H+B>=6,iy*f<0]})}}

const P=[];for(let j=0;j<M.length;j+=2){const a=M[j],b=M[j+1],f=a.fo?a:b,z=a.fo?b:a;P.push([f,z])}


// Favori güçlendi (sert düşen kapanış favorisi): SD_T aralıklarıyla 6+; karşılaştırma için diğer kutular
const yz=(X,g)=>+(100*X.filter(g).length/X.length).toFixed(1),X0=M.filter(m=>m.fk&&m.r<=.8001),T=[];let a=0;
for(const b of[1.1,1.2,1.3,1.4,1.5,1.6,1.8,2,2.3,3]){const X=X0.filter(m=>m.k>=a&&m.k<b),K=M.filter(m=>m.fk&&m.k>=a&&m.k<b&&Math.abs(m.r-1)<.1);T.push([b,X.length,'İY1.5 '+yz(X,m=>m.y[0]),'3.5 '+yz(X,m=>m.y[1]),'fav '+yz(X,m=>m.y[2]),'2+ '+yz(X,m=>m.y[3]),'6+ '+yz(X,m=>m.y[5]),'sakin 6+ '+yz(K,m=>m.y[5])].join(' '));a=b}
say(T.join('\n')+`\nhepsi ${X0.length} 6+ ${yz(X0,m=>m.y[5])}`);
