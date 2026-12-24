R=8.45
def slope(u):return min(u/R,2.19)
def frame(u,x,z=0):
    th=slope(u)
    tail=max(0.,u-2.19*R)
    return (x,4+(R-z)*sin(th)+tail*cos(th),R-(R-z)*cos(th)+tail*sin(th))
def rail(a,b,x,w,z,h,material,bv=0):
    N=max(2,int((b-a)*6))
    vs=[];fs=[]
    for i in range(N+1):
        u=a+(b-a)*i/N
        for xx,zz in [(-w/2,-h/2),(-w/2,h/2),(w/2,h/2),(w/2,-h/2)]:
            vs.append(frame(u,x+xx,z+zz))
        if i:
            for j in range(4):
                v=(i-1)*4+j;k=(i-1)*4+(j+1)%4;fs.append((v,k,k+4,v+4))
    fs.extend([(3,2,1,0),tuple(range(N*4,N*4+4))])
    geo(vs,fs,material,bv)
end=36.5
group('10 | Return loop')
for w,z,h,m in [(15.65,-.19,.38,iron),(15.42,-.55,.41,ink),(15.78,-.8,.12,cu),(15.11,-1.24,.85,gasket),(15.5,-1.81,.25,al),(14.96,-2.15,.5,ink),(15.23,-2.45,.15,cu)]:
    rail(0,end,0,w,z,h,m,.028)
for s in (-1,1):
    for i in range(6):
        u=s*(7.41-i*.254)
        rail(.85,end,u,.205,.042,.104,al if i%3 else cu,.016)
    for i in range(4):
        rail(.4,end,7.64*s,.21,-.99-i*.17,.075,cu if i>0 else brass,.018)
    for z in [-.27,-1.6,-2.13]:
        rail(0,end,7.78*s,.12,z,.056,strip,.006)
    for j in range(68):
        u=.64+j*.49
        box(frame(u,s*7.824,-1.21),(.082,.087,.86),al,.014,(slope(u),0,0))
    rail(1,end,5.72*s,.062,.057,.045,strip)
    rail(1,end,4.76*s,.111,.045,.038,brass)
    rail(1,end,5.56*s,.038,.04,.03,al)
    for q in range(68):
        u=q*.49+.92
        box(frame(u,s*5.12,.034),(.069,.23,.056),iv,.007,(slope(u),0,0))
# Spline-mounted landscaping and the ribbed promenade.
for s in (-1,1):
    rail(.86,end,s*4.86,.58,.13,.145,pat,.02)
    for j in range(48):
        u=j*.51+1.78
        if u>26.6:continue
        if j%4==0:
            box(frame(u,5.586*s,.29),(.062,.068,.54),al,.014,(slope(u),0,0))
            box(frame(u,5.586*s,.589),(.068,.078,.092),lamp,.008,(slope(u),0,0))
        xt=4.83*s
        x,y,z=frame(u,xt,.22)
        orig=geo
        def bend(v,f,m):
            c=cos(slope(u));t=sin(slope(u))
            orig([(x+a,y+b*c-d*t,z+b*t+d*c) for a,b,d in v],f,m)
        geo=bend
        shrub(0,0,0,.47+random.random()*.32,j+35*s)
        geo=orig
    for j in range(8):
        a=1.23+j*3.2
        rail(a,a+2.96,6.92*s,.34,.107,.023,iron)
        rail(a+.11,a+2.61,6.92*s,.044,.129,.018,lamp)
for u0,u1 in ((.85,6.97),(13.07,end)):
    N=int((u1-u0)*5)
    for j in range(N):
        u=u0+(u1-u0)*(j+.5)/N
        for side in (-1,1):
            box(frame(u,side*3.239,.082),(2.56,(u1-u0)/N-.015,.111),wood if j%4 else cu,.009,(slope(u),0,0))
    for s in (-1,1):
        rail(u0,u1,s*1.942,.072,.116,.071,brass,.008)
        rail(u0,u1,s*1.828,.038,.095,.035,lamp)
        for j in range(6):
            rail(u0,u1,s*(.2+j*.291),.117,.05,.072,ink if j%3 else al,.008)
# Crown bridges
for u in (16.6,17.1,17.61,18.12,18.63,19.14,19.65):
    for s in (-1,1):
        box(frame(u,s*3.16,.63),(.136,.162,1.32),iron,.027,(slope(u),0,0))
    box(frame(u,0,1.32),(6.51,.162,.13),cu,.023,(slope(u),0,0))
    box(frame(u,0,1.248),(6.08,.088,.028),strip,.007,(slope(u),0,0))
u=10.85
group('70 | Dining',frame(u,1.07,.69),(slope(u),0,0),scale=.91)
cafe()
for s in (-1,1):
    for p in (-1,1):
        x=4.15*s;y=2.95*p
        rr((x,y,.12),(.8,.72,.48),.25,pat,.019)
        tree(x,y,.28,2.23+.18*s,round((x-y)*245))
rr((0,0,-.33),(8,6.49,.64),.38,iron,.026)
rim((0,0,-.15),(8.048,6.535,.07),.397,.132,strip,.012)
light((.4,-3.38,4),(.4,-2.56,0),230,4.5,(1,.523,.241),1.2)
group('20 | Deck girders',lift=.35)
rr((0,0,-.461),(15.44,9.977,.124),1.5,iron,.016)
rim((0,0,-.541),(15.54,9.972,.056),1.496,.182,strip,.011)
rim((0,0,-.63),(15.557,10.035,.116),1.54,.22,cu,.02)
for x in range(-6,7):
    for dz in (0,.19):
        box((x,0,-.559-dz),(.207,9.68,.04),al,.006)
    box((x,0,-.65),(.053,9.677,.194),iron,.005)
for y in (-4.568,4.568):box((0,y,-.693),(12.74,.12,.2),iron,.01)
include('services')
