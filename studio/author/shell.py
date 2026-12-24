# Warped folded plate. Each rib runs from the back span to the rake of the outer eave.
group('60 | Cantilever',(0,0,11),lift=8.68)
def shell(u,v,t=0):
    # x across elevation, v from lip to rear. The arris climbs at the eastern tip.
    x=-15+u*31+v*(3.5-6*u)
    y=-9.16+v*17.2 + 2.22*sin(pi*u*1.12)*(1-v)
    a=(.19+.74*u+5.67*u**4.3)*((1-v)**2.6) + .22*v
    h=.19+1.8*(max(0,sin(pi*u))**.83)+.72*u+1.04*v
    return (x,y,a+t*h)
def plate(u0,u1,v0,v1,t0,t1,m,N=1,K=1,b=.0):
    vs=[];fs=[]
    for k in range(K+1):
        v=v0+(v1-v0)*k/K
        for i in range(N+1):
            u=u0+(u1-u0)*i/N
            vs.extend([shell(u,v,t) for t in (t0,t1)])
            a=len(vs)-2;q=2*(N+1)
            if k and i:
                fs.extend([(a-q-2,a-2,a,a-q),(a-q+1,a+1,a-1,a-q-1)])
            if k and i==0: fs.append((a,a-q,a-q+1,a+1))
            if k and i==N: fs.append((a+1,a-q+1,a-q,a))
            if i and k==0:fs.append((a-2,a,a+1,a-1))
            if i and k==K:fs.append((a-1,a+1,a,a-2))
    geo(vs,fs,m,b,True)
plate(0,1,0,1,0,1,ink,100,34)
for i in range(60):
    l=i/60;r=l+.01643
    plate(l,r,.002,1,1,1.021,al,3,12,.003)
    plate(l,l+.0016,.003,1,1.022,1.057,iron,1,13)
for i in range(146):
    l=i/146;r=l+.0041
    plate(l,r,.006,.744,-.078,-.002,bronze,1,21,.002)
    if i%6==0:plate(l+.00456,l+.00576,.031,.392,-.038,-.012,lamp,1,13)
    plate(l,r,-.0025,0,.024,.944,iv,1,1,.005)
plate(0,1,-.0035,-.0006,.942,1.013,al,154,1,.004)
plate(0,1,-.0026,.001,-.015,.034,brass,154,1)
plate(0,1,.0005,.002,-.022,-.011,lamp,146)
plate(.998,1.003,0,1,0,1,al,1,42)
for side in (-1,1):
    # Folded copper return inside the shadow of the high wing
    for k in range(38):
        p=4.0+k*.205 if side>0 else -12+k*.18
        u=(p+15)/31
        z=shell(u,.164)[2]
        box((p,-4.83,z/2),(.101,.614,z+.19),bronze,.006)
for x in (-9,-4,1,6,11):
    light((x,-6.62,-.39),(x+1,-7.68,2),126,4.8,(1,.586,.31),.96)
