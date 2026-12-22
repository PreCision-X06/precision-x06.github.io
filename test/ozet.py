import numpy as np,subprocess,os,lightgbm as lgb
from sklearn.metrics import roc_auc_score as auc
F=np.fromfile('/tmp/f.bin',np.float32).reshape(-1,5);I=np.fromfile('/tmp/i.bin',np.int32).reshape(-1,5);n=len(F)
cutd=I[-1,0]-550;nc=int(np.searchsorted(I[:,0],cutd));NQ=min(20000,n-nc);print('mac',n,'gecmis',nc,'test havuzu',n-nc,'test',NQ)
subprocess.run(['/tmp/bt','/tmp/f.bin','/tmp/i.bin',str(n),str(nc),str(NQ),'/tmp/o.bin'],check=True)
ad=['V3 (acilis)','Panorama','PRX (simdiki)','Prx hareket 1','Prx hareket 2','Prx hareket 6','Prx havuz 300','Prx havuz 5000','Prx har2 hav5000','Kapanis+2.5']
O=np.fromfile('/tmp/o.bin').reshape(NQ,len(ad),7);qi=nc+(np.arange(NQ)*(n-nc))//NQ
def ol(s):return np.stack([(s[:,1]<s[:,2])&(s[:,3]>s[:,4]),(s[:,1]>s[:,2])&(s[:,3]<s[:,4]),s[:,3]+s[:,4]>=6],1).astype(float)
Y=ol(I);y=Y[qi];G=Y[:nc].mean(0)
Xa=np.c_[F,F[:,0]+F[:,2],F[:,1]+F[:,3]]
rng=np.random.default_rng(1)
def sat(a,p,Yb,g):
  b=((p-Yb)**2);b0=(g-Yb)**2;sk=1-b.mean()/b0.mean();s=np.argsort(-p,kind='stable');k=NQ//20
  print(f"{a:22s} beceri {sk*100:+.2f}%  AUC {auc(Yb,p):.3f}  ilk%1 {Yb[s[:NQ//100]].mean()*100:.1f}%  ilk%5 {Yb[s[:k]].mean()*100:.1f}%  ilk%10 {Yb[s[:2*k]].mean()*100:.1f}%  en dusuk%10 {Yb[s[-2*k:]].mean()*100:.1f}%")
for b,e in enumerate(['2/1','1/2','6+']):
  print(f'--- {e}  test orani {y[:,b].mean()*100:.2f}%  gecmis {G[b]*100:.2f}%')
  for a,nm in enumerate(ad):
    ne=O[:,a,0];p=(O[:,a,1+b]*ne+30*G[b])/(ne+30);sat(nm,p,y[:,b],G[b])
  t2=int(np.searchsorted(I[:,0],cutd-365))
  m=lgb.train(dict(objective='binary',learning_rate=.02,num_leaves=15,min_data_in_leaf=1000,verbose=-1,seed=1),lgb.Dataset(Xa[:t2],Y[:t2,b]),1500,[lgb.Dataset(Xa[t2:nc],Y[t2:nc,b])],callbacks=[lgb.early_stopping(80,verbose=False)])
  sat('Makine ogrenmesi (tavan)',m.predict(Xa[qi]),y[:,b],G[b])
  c=O[:,2,4+b];print('  PRX en yakin 20 mac icinde kac tane var -> gercekte olan:',' | '.join(f"{k if k<4 else '4+'}: {int(((c==k) if k<4 else (c>=4)).sum())} mac, %{y[(c==k) if k<4 else (c>=4),b].mean()*100:.1f}" for k in range(5) if ((c==k) if k<4 else (c>=4)).any()))
  v=y[:,b]==1;print(f'  listede en az 1: gercek {e} maclarinda %{(c[v]>0).mean()*100:.1f}, digerlerinde %{(c[~v]>0).mean()*100:.1f}')
