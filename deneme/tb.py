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
s,f=al(B+'funcNba.js');s2,h=al(B+'nba.htm')
for n,t in(('func',f),('htm',h)):
  for k in('nbaGoal','NbaGoal','goal"','Goal"',r'\.open\(',r'\.xml','flOdds','sbOdds','2in1Odds','oddslist','1x2'):
    for m in list(re.finditer(k,t))[:7]:print('--',n,k,re.sub(r'\s+',' ',t[max(0,m.start()-120):m.start()+200]))
