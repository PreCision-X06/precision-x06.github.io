import numpy as np,subprocess
F=np.fromfile('/tmp/f.bin',np.float32).reshape(-1,5);I=np.fromfile('/tmp/i.bin',np.int32).reshape(-1,5);n=len(F)
ad=['PRX eski (3.5)','3.5 + 2015','2 + 2015','1.5 + 2015','PRX YENI (1 + 2015)','1, tum yillar','0.5 + 2015','Panorama','Panorama + 2015']
s=I;Y=np.stack([(s[:,1]<s[:,2])&(s[:,3]>s[:,4]),(s[:,1]>s[:,2])&(s[:,3]<s[:,4]),s[:,3]+s[:,4]>=6,s[:,3]>s[:,4],s[:,3]==s[:,4],s[:,3]<s[:,4],s[:,3]+s[:,4]>=3,(s[:,3]>0)&(s[:,4]>0)],1).astype(float)
ev=['2/1','1/2','6+','MS1','MSX','MS2','2.5 Ust','KG Var'];rng=np.random.default_rng(1);T=I[-1,0]
g15=I[:,0]>=16436
for lo,hi in ((550,0),(1100,550),(1650,1100)):
  nc=int(np.searchsorted(I[:,0],T-lo));ne=n if hi==0 else int(np.searchsorted(I[:,0],T-hi));NQ=min(12000,ne-nc)
  subprocess.run(['/tmp/bt','/tmp/f.bin','/tmp/i.bin',str(n),str(nc),str(NQ),'/tmp/o.bin',str(ne)],check=True)
  O=np.fromfile('/tmp/o.bin').reshape(NQ,len(ad),11);qi=nc+(np.arange(NQ)*(ne-nc))//NQ;y=Y[qi]
  print(f'##### test: son {lo}-{hi} gun, {NQ} mac, gecmis {nc}')
  for b,e in enumerate(ev):
    P=[]
    for a in range(len(ad)):
      G=Y[:nc][g15[:nc],b].mean() if '2015' in ad[a] else Y[:nc,b].mean();w=O[:,a,0];P.append((O[:,a,1+b]*w+30*G)/(w+30))
    base=(Y[:nc,b].mean()-y[:,b])**2
    print(f'--- {e} oran %{y[:,b].mean()*100:.1f}')
    for a in range(len(ad)):
      ref=7 if a>=7 else 0;l=(P[a]-y[:,b])**2;d=(P[ref]-y[:,b])**2-l;se=d.std()/np.sqrt(NQ);t=np.argsort(-P[a],kind='stable')[:NQ//20]
      print(f"{ad[a]:22s} beceri {100*(1-l.mean()/base.mean()):+.2f}%  ilk%5 {y[t,b].mean()*100:.1f}%  eskiye gore {100*d.mean()/base.mean():+.2f} puan (z {d.mean()/se if se>0 else 0:+.1f})")
