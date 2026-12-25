import urllib.request,re,time
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
def al(u,ref='https://lq3.titan007.com/nba.htm'):
    time.sleep(1)
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA,'Referer':ref}),timeout=25);b=r.read()
        for c in('utf-8','gb18030'):
            try:return r.status,b.decode(c)
            except UnicodeDecodeError:pass
        return r.status,b.decode('utf-8','replace')
    except Exception as e:return str(e),''

B='https://lq3.titan007.com/'
s,x=al(B+'NBA/today.xml')
M={}
for m in re.findall(r'<h><!\[CDATA\[(.*?)\]\]></h>',x):
    a=m.split('^');M[a[0]]=(a[1].split(',')[0],a[4].replace('<br>',' '),a[8].split(',')[-1],a[10].split(',')[-1]) if len(a)>10 else a[:9]
for c in(8,3,1,2,9):
    s,g=al(B+f'NBA/nbaGoal{c}.xml');K=re.findall(r'CDATA\[(.*?)\]\]',g) or re.findall(r'<h>(.*?)</h>',g);print('== buro',c,s,len(g),'mac',len(K))
    if c==8:print(g[:500])
    for k in K:
        i=k.split(',')[0]
        if i in M and (c==8 or M[i][0]=='NBA'):print('  ',M[i],k)
print('liste',len(M),sorted({v[0] for v in M.values()}))
s,o=al(B+'NBA/sbOddsDataBsk.js');print([z for z in re.findall(r'sData\[\d+\]=\[\[[^\]]*\],\[[^\]]*\]',o) if '728462' in z or '728463' in z])
