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
for h in('lq3','nba','1x2','1x2d'):
    s,t=al(f'https://{h}.titan007.com/robots.txt');print('== robots',h,s,t[:700].replace('\r',''))
s,t=al('https://lq3.titan007.com/nba.htm');print('== sayfa',s,len(t))
S=re.findall(r'<script[^>]*src=["\']([^"\']+)',t);print(S);print('36* satirlari',[x[:200] for x in re.findall(r'[^\n]*36\*[^\n]*',t)][:4])
for x in re.findall(r'<script[^>]*>([\s\S]*?)</script>',t):
    if x.strip():print('-- ic',x[:900])
for x in S:
    u=urllib.request.urljoin('https://lq3.titan007.com/nba.htm',x) if hasattr(urllib.request,'urljoin') else __import__('urllib.parse').parse.urljoin('https://lq3.titan007.com/nba.htm',x)
    if 'titan007' not in u or 'jquery' in u.lower():continue
    s,j=al(u);print('== js',u,s,len(j));print(sorted(set(re.findall(r'["\']([^"\'\s<>]*(?:\.js|\.xml|\.txt|\.aspx|\.htm|\.json|ashx)[^"\'\s<>]*)',j)))[:60])
