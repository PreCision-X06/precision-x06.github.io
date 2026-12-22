import json,re,math,unicodedata,datetime,collections
B='bwfpci';alan={'b':None,'w':'bw','f':'bf','p':'pn','c':'cr'}
def sk(x):
    m=re.match(r'^(\d+)\s*-\s*(\d+)$',str(x or ''));return [int(m[1]),int(m[2])] if m else None
def pw(o):
    lo,hi=.3,4
    for _ in range(50):
        c=(lo+hi)/2
        if sum(v**-c for v in o)>1:lo=c
        else:hi=c
    return [v**-c for v in o]
def lg(a):
    try:u,v=float(a[0]),float(a[1])
    except:return None
    if u<=1.01 or v<=1.01:return None
    lo,hi=.3,8
    for _ in range(50):
        c=(lo+hi)/2
        if u**-c+v**-c>1:lo=c
        else:hi=c
    p=u**-c/(u**-c+v**-c);return math.log(p/(1-p))
H={b:{} for b in B};info={}
for g in range(15,22):
    d=f'2026-12-{g}';kod2={}
    try:m=json.load(open(f'veri-dal/kv/gun_{d}.json'))['m']
    except:m={}
    for k,x in m.items():
        iy,ms=sk(x.get('iy')),sk(x.get('ms'))
        if x.get('st')!='bitti' or x.get('iptal') or not iy or not ms:continue
        i=d+'|'+str(k);info[i]=[d,x['h'],x['a'],(x.get('c') or '')+' '+(x.get('l') or ''),iy+ms]
        if x.get('iddaa') is not None:kod2[str(x['iddaa'])]=i
        for b,a in alan.items():
            y=x if a is None else (x.get(a) or {});ok=lambda o:o and len(o)==3 and all(float(v)>1.01 for v in o)
            if ok(y.get('ac')) and ok(y.get('kp')):
                la=lg(y.get('acAU') or []);lk=la if b=='b' else lg(y.get('kpAU') or [])
                H[b][i]=dict(ac=[*map(float,y['ac'])],kp=[*map(float,y['kp'])],lac=la,lkp=lk,s=iy+ms)
    try:m=json.load(open(f'veri-dal/kv/iddaa_gun_{d}.json'))['m']
    except:m={}
    for k,x in m.items():
        iy,ms=sk(x.get('iy')),sk(x.get('ms'))
        if not iy or not ms or not x.get('ac') or not x.get('kp') or min(map(float,x['ac']+x['kp']))<=1.01:continue
        i=kod2.get(str(x['kod']),d+'|i'+str(x['kod']));info.setdefault(i,[d,x['ev'],x['dep'],x['lig'],iy+ms])
        if info[i][4]!=iy+ms:continue
        H['i'][i]=dict(ac=[*map(float,x['ac'])],kp=[*map(float,x['kp'])],lac=None,lkp=None,s=iy+ms)
# yıl: ortak maçlar
def ad(s):
    s=unicodedata.normalize('NFKD',str(s).lower().replace('ı','i').replace('ø','o').replace('ł','l')).encode('ascii','ignore').decode()
    return {t for t in re.split(r'[^a-z0-9]+',s) if len(t)>=4 and t not in('united','city','town','real','club','sporting','athletic')} , ('(k)' in s or ' w' in s[-3:] or 'u19' in s or 'u21' in s or 'u20' in s or 'ii' in s.split() )
R={b:json.load(open(f'/tmp/h_{b}.json')) for b in B}
idx={}
for b in B[1:]:
    I=collections.defaultdict(list)
    for r in R[b]:I[(r[0],*r[2])].append((pw(r[4]),ad(r[1]),r))
    idx[b]=I
Y={b:{} for b in B};n=0;es=collections.Counter()
for r in R['b']:
    q=pw(r[4]);a=ad(r[1]);bul={'b':r}
    for b in B[1:]:
        c=[]
        for p,t,x in idx[b].get((r[0],*r[2]),[]):
            u=max(abs(p[i]-q[i]) for i in range(3));isim=bool(a[0]&t[0])
            if a[1]==t[1] and u<(.12 if isim else .02):c.append((not isim,u,x))
        c.sort(key=lambda z:z[:2])
        if c and (len(c)==1 or not c[0][0] or c[1][1]-c[0][1]>.03):bul[b]=c[0][2]
    for b in bul:es[b]+=1
    if len(set(bul)-{'i'})<5:continue
    i=f'{r[0]}|{r[1]}'
    bul.pop('i',None)
    for b,x in bul.items():Y[b][i]=dict(ac=x[3],kp=x[4],lac=x[5],lkp=x[6],s=x[2])
print('yil eslesme',dict(es),'6 buroda ortak',len(Y['b']))
print('yil tarih',{b:(datetime.date(1970,1,1)+datetime.timedelta(min(r[0] for r in R[b])),datetime.date(1970,1,1)+datetime.timedelta(max(r[0] for r in R[b])),len(R[b])) for b in B if R[b]})
import random;random.seed(5);K=sorted(Y['b']);K=random.sample(K,min(4500,len(K)))
Y={b:{i:Y[b][i] for i in K} for b in B}
print('hafta',{b:len(H[b]) for b in B},'ortak',len(set.intersection(*[set(H[b]) for b in B])),'yil test',len(K))
json.dump(dict(hafta={},yil=Y),open('/tmp/q.json','w'));json.dump(info,open('/tmp/info.json','w'))
