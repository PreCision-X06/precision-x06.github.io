import vm from 'node:vm';import {motorKur} from '../veri/secki_motor.mjs';const {ctx}=await motorKur();
console.log(await vm.runInContext(`(async()=>{const c=[];await v25Yukle();
 for(const[mode,g,t]of[[0,'h',[1.14,7,15]],[0,'b',[1.91,3.1,3.7]],[0,'b',[1.01,26,51]],[1,'h',[2.6,2.7,2.75]]]){MODE=mode;AC_GORUS=g;KAYNAK='b';if(mode===1&&!D2)D2=await loadDB(DB2,DN2,N2);const X=mode===1?D2:D;TBL=null;const p=g==='b'?v2Panel(X,t,''):v4Panel(X,t,'');const k=await yorumHazir(X,t);c.push([mode,g,t[0],p.length>500,(TBL||[]).length,k.replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').slice(0,230)])}
 return c.map(x=>x.join(' | ')).join('\\n')})()`,ctx));process.exit(0)
