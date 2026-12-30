# 🚨 Canlı gol alarmı kartı → PNG.  python3 baski_gorsel.py veri.json cikti.png
import json,sys,os
from PIL import Image,ImageDraw,ImageFont
g=json.load(open(sys.argv[1],encoding='utf-8'));Q=2;BU=os.path.dirname(os.path.abspath(__file__))
F=lambda w,n:ImageFont.truetype(os.path.join(BU,'inter_%d.otf'%w),n*Q)
W,M=1080,64;Z,K1,CZ='#1a1d22','#23272d','#343940';A,B,Y,S='#e39a67','#7f8b99','#f4f2ef','#9ba2ab'
im=Image.new('RGB',(W*Q,1600*Q),Z);d=ImageDraw.Draw(im)
def t(x,y,s,f,r,h='l'):
    s=str(s);w=d.textlength(s,font=f)/Q;x=x-(w if h=='r' else w/2 if h=='o' else 0);d.text((x*Q,y*Q),s,font=f,fill=r,anchor='ls');return w
def kut(x0,y0,x1,y1,r,c):d.rounded_rectangle((x0*Q,y0*Q,x1*Q,y1*Q),r*Q,fill=c)
def sig(s,w,n,en):
    while d.textlength(s,font=F(w,n))/Q>en and n>26:n-=2
    return F(w,n)
b=0 if g['pay'][0]>=g['pay'][1] else 1;R=[A,B] if b==0 else [B,A]
# başlık
kut(M,56,M+14,96,7,A);t(M+32,90,g['baslik'],F(7,40),Y);t(W-M,90,f"{g['dk']}. dk",F(7,40),A,'r');t(M+32,134,g['lig'],F(4,27),S)
# takımlar + skor
fs=F(7,124);t(W/2,300,f"{g['sk'][0]}–{g['sk'][1]}",fs,Y,'o');sw=d.textlength(f"{g['sk'][0]}–{g['sk'][1]}",font=fs)/Q;en=(W-sw)/2-M-36
for k,x,h in((0,M,'l'),(1,W-M,'r')):t(x,274,g['tk'][k],sig(g['tk'][k],6,44,en),Y,h)
# baskı
y=356;kut(M,y,W-M,y+262,32,K1);t(W/2,y+62,f"Son {g['pen']} dakikada baskı" if g['pen'] else 'Maç başından beri baskı',F(5,29),S,'o')
for k,x,h in((0,M+40,'l'),(1,W-M-40,'r')):t(x,y+158,f"%{g['pay'][k]}",F(7,96),R[k] if k==b else S,h)
t(W/2,y+144,g['tk'][b],sig(g['tk'][b],7,42,380),Y,'o')
x0,x1=M+40,W-M-40;o=x0+(x1-x0)*min(max(g['pay'][0],4),96)/100;kut(x0,y+196,o-4,y+222,13,R[0]);kut(o+4,y+196,x1,y+222,13,R[1])
# akış
y=672;t(M,y+24,'Baskının seyri',F(6,32),Y);ek=y+146;mx=max(max(a[1],a[2]) for a in g['akis']) or 1;n=max(len(g['akis']),7);ad=(W-2*M)/n;bw=min(ad*.62,58)
d.line((M*Q,ek*Q,(W-M)*Q,ek*Q),fill=CZ,width=2*Q)
for i,(dk,h1,h2) in enumerate(g['akis']):
    cx=M+ad*(i+.5)
    for v,yon,r in((h1,-1,R[0]),(h2,1,R[1])):
        if v>.3:u=max(8,82*v/mx);a,e=sorted((ek+yon*5,ek+yon*(5+u)));kut(cx-bw/2,a,cx+bw/2,e,min(9,u/2),r)
    t(cx,ek+122,f"{dk}'",F(4,24),S,'o')
# sayılar
y=1022
for ad_,tp,s6 in g['satir']:
    d.line((M*Q,(y-44)*Q,(W-M)*Q,(y-44)*Q),fill=CZ,width=2*Q);t(W/2,y+8,ad_,F(4,30),S,'o')
    w=t(M,y+10,tp[0],F(7,38),Y);w2=t(W-M,y+10,tp[1],F(7,38),Y,'r')
    if s6:
        if s6[0]:t(M+w+14,y+8,f'+{s6[0]}',F(6,28),R[0])
        if s6[1]:t(W-M-w2-14,y+8,f'+{s6[1]}',F(6,28),R[1],'r')
    y+=76
# hedef
y-=6;kut(M,y,W-M,y+124,32,A);t(W/2,y+82,g['hedef'],F(7,60),'#1f140c','o');y+=176;t(M,y,'PreCision-X',F(7,30),Y);g['pen'] and t(W-M,y,f"+ son {g['pen']} dakikada eklenen",F(4,25),S,'r')
im.crop((0,0,W*Q,(y+48)*Q)).resize((W,y+48),Image.LANCZOS).save(sys.argv[2])
