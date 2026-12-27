"""Draws the five pixel worlds of the homepage into public/home (480 by 270, repeating sideways).
Run from the repo root: python3 scripts/draw-home-scenes.py (needs numpy and Pillow)."""
import numpy as np, math, random
from PIL import Image
W,H=480,270
hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],np.uint8)
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
yy,xx=np.mgrid[0:H,0:W]
def sky(cols,horizon):
    """bands with a dithered edge, top to horizon"""
    im=np.zeros((H,W,3),np.uint8); n=len(cols)
    t=np.clip(yy/horizon,0,.9999)*(n-1)
    # hold each band, dither only the last 35 percent
    f=t-np.floor(t); f=np.clip((f-.62)/.38,0,1)
    k=np.floor(t).astype(int)+(f>BAYER[yy%4,xx%4]+.03)
    C=np.stack([hx(c) for c in cols]); return C[np.clip(k,0,n-1)]
def ridge(base,parts,seed=0):
    """height above the bottom for each column, seamless"""
    x=np.arange(W); h=np.full(W,float(base))
    for amp,freq,ph in parts: h+=amp*np.sin(2*np.pi*freq*x/W+ph)
    return np.round(h).astype(int)
def fill(im,h,col,edge=None,edge2=None,shade=None):
    m=yy>=H-h[None,:]; im[m]=hx(col)
    d=yy-(H-h[None,:])
    if shade: 
        s=m&(d>9)&(((d-9)/26)>BAYER[yy%4,xx%4]); im[s]=hx(shade)
    if edge2: im[m&(d<4)]=hx(edge2)
    if edge: im[m&(d<2)]=hx(edge)
def disc(im,cx,cy,r,col,clip=None,flat=None):
    for ox in (-W,0,W):
        m=(xx-cx-ox)**2+(yy-cy)**2<=r*r+r*.6
        if flat is not None: m&=yy<=flat
        if clip is not None: m&=clip
        im[m]=hx(col)
def cloud(im,cx,cy,s,hi,lo):
    b=[(-1.7,.1,.75),(-.8,-.45,1.0),(.35,-.75,1.2),(1.35,-.2,.9),(2.1,.2,.6),(-2.4,.35,.45)]
    f=cy+round(s*.55)
    for dx,dy,r in b: disc(im,cx+dx*s,cy+dy*s,r*s,lo,flat=f)
    for dx,dy,r in b: disc(im,cx+dx*s-1,cy+dy*s-max(2,s*.22),r*s,hi,flat=f-max(2,round(s*.28)))
def rect(im,x,y,w,h,col):
    for ox in (-W,0,W):
        x0=max(0,x+ox); x1=min(W,x+w+ox)
        if x1>x0: im[max(0,y):y+h,x0:x1]=hx(col)
def bush(im,cx,base,s,dark,mid,hi):
    for dx,r in ((-1.1,.8),(0,1.1),(1.1,.75)):
        disc(im,cx+dx*s,base-r*s*.4,r*s,dark,flat=base)
    for dx,r in ((-1.1,.8),(0,1.1),(1.1,.75)):
        disc(im,cx+dx*s-1,base-r*s*.4-2,r*s-1.5,mid,flat=base-2)
        disc(im,cx+dx*s-r*s*.3,base-r*s*.75-1,r*s*.35,hi)
def tree(im,cx,base,s,dark,mid,hi,trunk):
    rect(im,cx-1,base-round(s*1.1),3,round(s*1.1)+1,trunk)
    disc(im,cx,base-s*1.9,s,dark); disc(im,cx-1,base-s*2-1,s-2,mid); disc(im,cx-s*.35,base-s*2.35,s*.32,hi)
def save(im,name):
    Image.fromarray(im).quantize(64,dither=0).save(f'public/home/{name}.png'); 
rnd=random.Random(4)

# 1 meadow by day
im=sky(['#a5d8f7','#b7e1fa','#c9eafb','#dcf3fc','#eefafd'],200)
for cx,cy,s in ((34,156,8),(300,160,11),(392,166,7),(452,150,6),(150,170,6),(238,172,5)): cloud(im,cx,cy,s,'#ffffff','#d3e9f7')
fill(im,ridge(84,[(9,3,.4),(6,5,1.9),(3,11,.2)]),'#bcd3ee','#d3e4f6')
fill(im,ridge(70,[(8,2,2.2),(5,5,.3)]),'#b9e3c4','#d2f0d6',shade='#a9d9b6')
h=ridge(56,[(7,3,.9),(4,4,2.4)]); fill(im,h,'#a2da94','#c9efb0','#b5e5a0',shade='#93d087')
for x,s in ((22,6),(118,5),(204,7),(286,5),(372,8),(452,6)): tree(im,x,H-h[x]+2,s,'#5fae6e','#7cc77f','#a5e09a','#9a7a56')
h=ridge(40,[(3,2,.2),(2,7,1.1)]); 
for x,s in ((60,6),(160,7),(252,6),(330,7),(415,6)): bush(im,x,H-h[x]+2,s,'#63b36b','#83cc7f','#b2e69c')
fill(im,h,'#b6e48c','#dcf7ae','#c9ef9b')
for _ in range(60):
    x,y=rnd.randrange(W),H-rnd.randrange(3,33); rect(im,x,y,2,1,'#a4d77c')
save(im,'meadow')

# 2 above the clouds, early morning
im=sky(['#b4dff2','#c6e6f3','#d9ecf2','#ecefec','#fbeee2','#ffe9d6'],215)
for cx,cy,s in ((60,152,6),(312,158,8),(446,156,6),(160,166,6)): cloud(im,cx,cy,s,'#ffffff','#e3e8ee')
def island(cx,cy,w):
    for i in range(round(w*.62)):
        half=round(w/2*(1-(i/(w*.62))**1.5)); rect(im,cx-half,cy+i,half*2,1,'#cdb79f' if i%7<4 else '#bfa78f')
    rect(im,cx-w//2,cy-2,w,4,'#97d3a0'); rect(im,cx-w//2+2,cy-4,w-4,3,'#bfeab4')
island(26,166,26); bush(im,26,163,4,'#5aa884','#79c597','#a5e0b0')
island(384,168,44); tree(im,372,165,5,'#5aa884','#79c597','#a5e0b0','#9a7a56'); bush(im,394,165,4,'#5aa884','#79c597','#a5e0b0')
island(256,168,30); tree(im,254,165,5,'#5aa884','#79c597','#a5e0b0','#9a7a56')
for base,col,hi,seed,n in ((78,'#dfe6ef','#eff4f8',1,16),(58,'#e9eff5','#f8fbfd',2,14),(40,'#f1f6fa','#ffffff',3,12)):
    r=random.Random(seed); pts=[(round(W*i/n)+r.randrange(-6,7),r.randrange(13,23)) for i in range(n)]
    for x,s in pts: disc(im,x,H-base+6,s,hi)
    for x,s in pts: disc(im,x+2,H-base+9,s,col)
    im[H-base+8:]=hx(col)
save(im,'clouds')

# 3 beach at sunset
im=sky(['#ffdf9a','#ffd694','#ffcb92','#ffbe95','#ffb29c','#ffaaa6'],205)
disc(im,352,H-72,30,'#fff0b8'); disc(im,352,H-72,26,'#fffbe0')
for cx,cy,s in ((22,158,6),(284,160,9),(398,154,7),(160,168,6)): cloud(im,cx,cy,s,'#fff0cf','#ffd3ac')
fill(im,ridge(82,[(7,1,.2),(4,3,2),(2,7,1)]),'#f4a9a8','#ffc4b4')
rect(im,0,H-72,W,40,'#8fd6cf'); 
for i in range(150):
    y=H-rnd.randrange(44,71); w=rnd.randrange(3,14); rect(im,rnd.randrange(W),y,w,1,'#b4ebdd' if i%3 else '#74c4c1')
for y in range(H-71,H-46,3):
    w=round(8+(y-(H-71))*1.1); rect(im,352-w//2+rnd.randrange(-3,4),y,w,1,'#fff0c4')
h=ridge(42,[(4,2,1.0),(2,5,.4)]); fill(im,h,'#ffe2a8','#ffffff','#fff3cf')
for _ in range(70): rect(im,rnd.randrange(W),H-rnd.randrange(2,34),2,1,'#f3cd8a')
def palm(cx,base,ht,lean):
    for i in range(ht):
        x=cx+round(lean*(i/ht)**2); rect(im,x,base-i,4,1,'#a86f4c' if i%5 else '#87543a'); rect(im,x,base-i,1,1,'#c98d62')
    tx,ty=cx+lean+1,base-ht
    for a,l in ((-2.95,22),(-2.45,20),(-1.9,15),(-1.2,15),(-.65,20),(-.15,22)):
        for i in range(l*2):
            t=i/(l*2); x=tx+math.cos(a)*l*t; y=ty+math.sin(a)*l*t*.8+(t*t)*15; th=max(1,round(5*(1-t)*min(1,t*5)))
            rect(im,round(x),round(y),2,th+1,'#3f9a78'); rect(im,round(x),round(y),2,1,'#7fd19a')
    disc(im,tx+1,ty+3,2,'#87543a')
palm(58,H-38,66,14); palm(92,H-37,48,-10); palm(436,H-39,60,-13); palm(226,H-38,42,8)
save(im,'beach')

# 4 the four greens of a Game Boy
g=['#dfe8a3','#c6d383','#a3b562','#7f9549']
im=sky([g[0],'#e6eeb0','#ecf2bf'],190)
for cx,cy,s in ((34,158,8),(268,160,8),(344,168,6),(452,152,7),(186,170,5)): cloud(im,cx,cy,s,'#f7fadb',g[1])
def peak(cx,h,w,col,hi):
    for i in range(h):
        half=round(w*(i/h)); y=H-60-h+i; rect(im,cx-half,y,half*2+1,1,col); rect(im,cx-half,y,max(2,round(half*.5)),1,hi)
for cx,hh,w in ((80,62,58),(150,44,44),(300,56,54),(396,70,62),(232,38,40)): peak(cx,hh,w,g[1],'#d3de94')
h=ridge(58,[(5,3,.5),(3,5,2)]); fill(im,h,g[1],g[0],shade='#b9c876')
# castle
cx=404; b=H-h[404]+3
rect(im,cx-22,b-26,44,26,g[2]); 
for t in (-28,20): rect(im,cx+t,b-38,10,38,g[2]); [rect(im,cx+t+i,b-42,3,4,g[2]) for i in (0,4,8)]
for i in range(-20,20,8): rect(im,cx+i,b-30,4,4,g[2])
rect(im,cx-5,b-14,10,14,g[3]); rect(im,cx-16,b-20,4,6,g[3]); rect(im,cx+12,b-20,4,6,g[3]); rect(im,cx-1,b-56,1,26,g[3]); rect(im,cx,b-56,9,6,g[3])
h=ridge(40,[(2,2,.2),(2,6,1.1)])
for x,s in ((28,7),(120,6),(210,8),(300,6),(352,5),(462,7)): bush(im,x,H-h[x]+2,s,g[3],g[2],g[1])
fill(im,h,'#d3de94','#f0f5c8',g[0])
for i in range(0,W,16): rect(im,i,H-30,8,1,g[1]); rect(im,i+8,H-16,8,1,g[1])
save(im,'dots')

# 5 a city at dusk
im=sky(['#cdbcf5','#d8bdf3','#e6bfee','#f3c2e4','#fbc9d8','#ffd4cd'],205)
disc(im,340,158,17,'#fff3ea'); 
for cx,cy,s in ((268,162,8),(400,156,8),(30,158,6)): cloud(im,cx,cy,s,'#fbe3f1','#e5bfe6')
def city(base,lo,hi,col,edge,win,seed,step):
    r=random.Random(seed); x=0
    while x<W:
        w=r.randrange(*step); ht=r.randrange(lo,hi); w=min(w,W-x) if W-x-w>8 else W-x
        rect(im,x,H-base-ht,w,ht+base,col); rect(im,x,H-base-ht,w,1,edge); rect(im,x,H-base-ht,1,ht+base,edge)
        if r.random()<.4: rect(im,x+w//2,H-base-ht-9,1,9,col)
        if win:
            for yy_ in range(H-base-ht+4,H-32,5):
                for xx_ in range(x+3,x+w-3,4):
                    if r.random()<.42: rect(im,xx_,yy_,2,2,win[r.randrange(len(win))])
        x+=w
city(40,26,66,'#cfaae6','#dfc2ef',None,5,(14,30))
city(34,12,46,'#b48edb','#cbaaea',['#ffe6a8','#d3b4ee','#ffd0dc'],8,(16,32))
rect(im,0,H-38,W,38,'#c7b2ee'); rect(im,0,H-38,W,2,'#f1e6ff'); rect(im,0,H-36,W,2,'#dccdf8')
for i in range(0,W,24): rect(im,i,H-20,12,2,'#e2d6fa')
save(im,'city')
