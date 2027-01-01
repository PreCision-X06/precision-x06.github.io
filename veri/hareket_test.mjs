// Oranı sert düşen / çıkan: favori ve zayıf taraf. Siteye yazmaz, yalnız toplu yüzdeler.
import vm from 'node:vm';import{motorKur}from'./site_motor.mjs';
const say=s=>{console.log(s);for(const p of String(s).match(/[\s\S]{1,3500}/g))console.log('::notice title=h::'+p.replace(/%/g,'%25').replace(/\n/g,'%0A'))};
const{ctx}=await motorKur(),js=s=>vm.runInContext(s,ctx);await js('oaYukle()');const A=js('OA'),{n,S,OO,KK,dt,gecerli}=A;
const AD=['İY1.5Ü','MS3.5Ü','kazanır','2+fark','berabere','6+','ters İY/MS'],M=[];let t0=1e9,t1=0;
for(let i=0;i<n;i++){if(!gecerli[i])continue;const o=[0,2].map(q=>OO[q][i]),k=[0,2].map(q=>KK[q][i]),h=S[4*i],a=S[4*i+1],H=S[4*i+2],B=S[4*i+3];if([h,a,H,B].some(v=>v<0))continue;t0=Math.min(t0,dt[i]||1e9);t1=Math.max(t1,dt[i]);
  for(const s of[0,1]){const f=(H-B)*(s?-1:1),iy=(h-a)*(s?-1:1);M.push({t:dt[i],i,fo:o[s]<o[1-s]||(o[s]===o[1-s]&&!s),fk:k[s]<k[1-s]||(k[s]===k[1-s]&&!s),o:o[s],k:k[s],r:k[s]/o[s],y:[h+a>1,H+B>3,f>0,f>1,f===0,H+B>=6,iy*f<0]})}}

const P=[];for(let j=0;j<M.length;j+=2){const a=M[j],b=M[j+1],f=a.fo?a:b,z=a.fo?b:a;P.push([f,z])}

const SR=([f,z])=>f.r>=1.1999||z.r<=.8001,BN=[1.15,1.25,1.35,1.45,1.6,1.8,2,2.2,2.4,2.6,2.8,3,3.3,3.7,4.5,6,1e9],yz=(X,g)=>+(100*X.filter(g).length/X.length).toFixed(1);
const S_=P.filter(SR),T=[];let a=0,s='favorinin kapanışı: sarsılan n, 6+ | sakin aynı oran (ikisi de ±%10 içinde), 6+ | yalnız rakip düştü (fav <%20), 6+\n';
// eş karşılaştırma: favorinin VE rakibin kapanış oranı aynı olan sakin maçlar
const sk=P.filter(([f,z])=>Math.abs(f.r-1)<.1&&Math.abs(z.r-1)<.1),bn=([f,z])=>Math.round(Math.log(f.k)/.05)+'|'+Math.round(Math.log(z.k)/.12),C=new Map();for(const q of sk){const c=C.get(bn(q))||C.set(bn(q),[0,0,0]).get(bn(q));c[0]++;c[1]+=q[0].y[5];c[2]+=q[0].y[1]}
for(const b of BN){const I=([f])=>f.k>=a&&f.k<b,X=S_.filter(I),K=sk.filter(I),Z=X.filter(([f])=>f.r<1.1999),E=Z.filter(q=>(C.get(bn(q))||[0])[0]>=50);T.push([b>1e8?999:b,X.length,yz(X,([f])=>f.y[2]),yz(X,([f])=>f.y[4]),yz(X,([,z])=>z.y[2]),yz(X,([f])=>f.y[1]),yz(X,([f])=>f.y[5])]);
  s+=`<${b>1e8?'∞':b}: ${X.length} %${yz(X,([f])=>f.y[5])} | ${K.length} %${yz(K,([f])=>f.y[5])} | ${Z.length} %${Z.length?yz(Z,([f])=>f.y[5]):'-'}${E.length>100?` eşli ${E.length}: 6+ %${yz(E,([f])=>f.y[5])} sakin eşi %${(100*E.reduce((v,q)=>{const c=C.get(bn(q));return v+c[1]/c[0]},0)/E.length).toFixed(1)}`:''}\n`;a=b}
say(s);say(JSON.stringify(T)+' toplam '+S_.length+' genel 6+ '+yz(P,([f])=>f.y[5]));
