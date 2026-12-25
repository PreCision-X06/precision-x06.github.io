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
s,x=al(B+'NBA/today.xml');print('== today',s,len(x));print(x[:1500])
print('KNICKS',[m[:900] for m in re.findall(r'<m>.*?</m>|<h>.*?</h>|[^\n]*(?:尼克斯|Knicks)[^\n]*',x) if '尼克斯' in m or 'Knicks' in m][:3])
s,o=al(B+'NBA/sbOddsDataBsk.js');print('== oran',s,len(o));print(o[:3500])
s,f=al(B+'funcNba.js')
for k in('sbOddsData','sData','oddsData','companyID','Company'):
    for m in list(re.finditer(k,f))[:5]:print('--',k,re.sub(r'\s+',' ',f[max(0,m.start()-250):m.start()+450]))
