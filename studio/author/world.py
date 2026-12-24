"""Breakwater | Two occupied levels below a rising, folded metal roof."""
random.seed(713)
def brushed(name,c1,c2,scale=(1.1,3,375),rough=.34,metal=.8):
    m=texture(mat(name,c1,metal,rough),c1,c2,scale,.097,.00062)
    t=m.node_tree;bs=t.nodes['Principled BSDF']
    bs.inputs['Anisotropic'].default_value=.48
    micro=node(t,'ShaderNodeMapRange',-210,-410)
    micro.inputs['To Min'].default_value=rough-.105
    micro.inputs['To Max'].default_value=rough+.13
    link(t,t.nodes['Noise Texture'],0,micro,0);link(t,micro,0,bs,'Roughness')
    return m
al=brushed('Steel | satin','#818890','#e2e4e7')
cu=brushed('Copper | drawn vertically','#593b31','#ab7d5a',(182,109,.35),.32)
bronze=brushed('Burnished copper | linear tarnish','#49332e','#ab7954',(.66,1.6,189),.33)
brass=brushed('Brass | specular lip','#a27d5f','#f4cda8',rough=.24)
iron=brushed('Smoke | milled nickel','#37414c','#838894',rough=.39)
ink=mat('Anodised | blue black','#19212a',.64,.32)
gasket=mat('Expansion | rubber','#0c1014',.04,.68)
stone=texture(mat('Honed basalt','#252a30',.08,.43),'#1b2025','#454444',(2,2,9),.21,.014)
iv=texture(mat('Shell | limestone','#e9ddd1',.12,.33),'#b3b0af','#ece1cd',(5,6,2),.11,.0035)
sand=texture(mat('Travertine | vein cut','#998a78',.16,.43),'#726b67','#c0b4a4',(.76,.76,15),.18,.008)
wood=mat('Oak | smoked','#774631',.1,.41)
glass=glazing('Insulated glazing | low iron','#99aaba',.109,.103)
graph=glazing('Smoked glazing | tower','#587593',.46,.136)
flute=glazing('Cathedral glass | striae','#b5b2ac',.61,.114)
strip=mat('Optics | amber core','#ffac60',.03,.29,5.5)
lamp=mat('Diffuser | warm white','#ffdeb3',.1,.24,3.75)
opal=mat('Laminate | opal glass','#f8edda',.08,.22,1.83)
# Axial building columns and the recessed entrance lobby
def cladding(x,y,base,w,h,depth,ma,spacing=1.14,angle=0):
    n=max(2,round(w/spacing))
    for k in range(n):
        u=(k+.5)*w/n-w/2
        box((x+u*cos(angle),y+u*sin(angle),base+h*.5),(w/n-.014,depth,h),ma,.011,angle)
def edge(x,y,z,length,width,depth,m):
    box((x,y,z),(length,width,depth),m,.012)
def curtain(x,y,z,L,H,angle=0,panes=10,reeds=()):
    def block(u,v,w,sz,ma,bv=0):
        box((x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z+w),sz,ma,bv,angle)
    dx=L/panes
    for j in range(panes):
        centre=dx*(j+.5)-L*.5
        block(centre,0,H*.5,(dx-.016,.024,H-.014),glass)
        if j in reeds:
            for i in range(23):
                a=centre+(i-11)*dx/23
                block(a,-.075,H*.5,(dx/29,.047,H-.21),flute,.008)
        for v in [-.013]:
            block(centre,v,H-.434,(dx,.067,.036),iron)
    for j in range(panes+1):
        q=dx*j-L*.5
        block(q,.03,H*.5,(.065,.194,H),ink,.006)
        block(q,-.074,H*.5,(.045,.026,H),al,.004)
    for w in (.04,H-.048):block(0,-.01,w,(L+.09,.137,.083),iron,.006)
def cross_panel():
    # A cruciform opening, made with negative space between stone panels.
    x=4.05;y=-6.3;cz=2.96;th=.334;R=1.32;W=2.32;H=2.87
    box((x,y+.49,cz),(2*W,.58,2*H+.16),ink,.013)
    for s in (-1,1):
        for j in (-1,1):
            box((x+s*(W+th)*.5,y,cz+j*(H+th)*.5),(W-th,.84,H-th),stone,.014)
        box((x,y,cz+s*(H+R)*.5),(2*th,.84,H-R),stone,.008)
        box((x+s*(W+R)*.5,y,cz),(W-R,.84,2*th),stone,.008)
        for j in (-1,1):
            for a,b,w,h in ((th,(th+R)*.5,.044,R-th),((th+R)*.5,th,R-th,.044),(0,R,th*2,.042),(R,0,.042,th*2)):
                if j==1 and (a==0 or b==0):continue
                box((x+s*a,y+.005,cz+j*s*b),(w,.847,h),bronze,.006)
    # Chamfered perimeter, laminated backing and inset vertical prisms
    poly=[(-th,R),(-th,th),(-R,th),(-R,-th),(-th,-th),(-th,-R),(th,-R),(th,-th),(R,-th),(R,th),(th,th),(th,R)]
    for offset,ma,scale in [(.095,opal,1),(-.099,glass,.95)]:
        geo([(x+a*scale,y+d,cz+z*scale) for d in [offset+.048,offset] for a,z in poly],between(12),ma,.01)
    shadow=mat('Glass ribs | blackened foil','#916e4f',.69,.32)
    for k in range(-19,20):
        u=k*.066;h=2.55 if abs(k)<5 else .603
        box((x+u,y-.061,cz),(.014,.037,h),shadow,.004)
    for k in range(25):
        for s in (-1,1):
            dz=cz+(k-12)*.225
            a=.018 if k%4 else .042
            box((x+s*(W-.175),y-.427,dz),(a,.026,.012),al)
    for i in range(5):
        for s in (-1,1):
            a=.004+i*.014
            box((x+(W+.034+i*.044)*s,y,cz),(.019,.839,5.74),bronze,.004)
    for i in range(13):
        box((x+W+.09,y+.37+i*.37,cz),(.09,.358,5.74),stone,.01)
    for side in (-1,1):
        box((x+W*side,y-.425,cz),(.042,.037,5.76),al,.004)
    light((x,y-.27,cz),(x,y-2,cz),80,2,(1,.64,.34),2)
def fins(x0,x1,z0,z1,y,n,d,phase=0):
    for k in range(n):
        t=(k+.5)/n
        a=-.28+.56*cos(t*pi+phase)
        box((x0+(x1-x0)*t,y,.5*(z1+z0)),(.074,d,z1-z0),cu,.012,a)
        box((x0+(x1-x0)*t+d*.49*sin(a),y-.5*d*cos(a),.5*(z1+z0)),(.077,.025,z1-z0-.02),brass,.005,a)
def hall(i):
    z=[.04,4.95][i];h=[4.54,5.82][i];w=[18,20][i];d=[9.74,11.1][i]
    ob=group(['41 | Public hall','51 | Operations gallery'][i],(0,0,z),lift=[2.7,5.47][i])
    box((0,0,-.105),(w+.48,d+.67,.23),stone,.025)
    # Interior fittings built in an independent local frame
    global root
    child=bpy.data.objects.new('Fit-out',None); coll.objects.link(child);child.parent=ob
    child.location=(-2.26,-1.3,0);child.scale=(1.29,1.2,1.26)
    root=child
    interiors(i)
    root=ob
    box((0,3.39,h*.5),(w-.14,1.8,h),ink,.04)
    for x in [-8.1,-4.5,0,4.5,8.1]:
        box((x,2.13,h*.5),(.215,.41,h),sand,.018)
        box((x+.15,1.92,h*.5),(.027,.033,h-.31),lamp)
    # A layered glass return allows a continuous view through the corner
    curtain(0,-d/2,.02,w,h-.04,0,14,[0,1,2,9,10,13] if i else [0,1,11,12,13])
    for side in (-1,1):
        curtain(w/2*side,0,.02,d,h-.04,side*pi*.5,8,[1,2,5,6])
        for j in range(4):
            box((side*(w/2-.56),-d*.5+.77+j*2.65,h/2),(.209,.24,h),iron,.012)
    for j in range(76):
        a=(j-37.5)*(w+.84)/76
        box((a,-.5,h-.118),(.093,d+.44,.188),wood,.008)
        if j%6==2:box((a+.092,-1.37,h-.101),(.052,d-1.98,.055),lamp)
    for xx in (-7,-3,1,5,8):
        light((xx,-2,h-.35),(xx,-2.5,.3),362 if i else 329,3.5,(1,.545,.251),4.57)
    if not i:
        for s in (-1,1):
            x=-3.65+s*.92
            box((x,-4.938,1.65),(1.802,.06,3.21),glass)
            box((x-.88*s,-5,1.62),(.052,.07,3.23),brass,.006)
            cyl((x-.634*s,-5.106,.86),(x-.634*s,-5.106,2.15),.026,cu)
        edge(-3.61,-5.27,3.325,5.07,2.22,.155,bronze)
        edge(-3.61,-6.35,3.305,5.01,.09,.033,lamp)
        for x in (-7.75,7.81):
            fins(x-1.6,x+1.6,0,h,-5.09,16,.49)
    else:
        cross_panel()
        for x in [-4.47,-1.73,.98]:
            light((x,-2.88,4.37),(x,.05,1.63),168,2.4,(1,.79,.522),1)
        fins(-10,-6.2,0,h,-5.94,18,.68)
        fins(6.6,10,0,h,-6.02,17,.94,1.4)
        for j in range(46):
            box((10.29,-5.92+j*.249,h/2),(.60,.055,h),cu,.011,-.28)
        for j in range(7):
            box((-5.74+j*1.11,-5.98,h/2),(.109,.435,h),al,.008)
    # knife-edge floor slab, section joints and recessed soffit
    if not i:
        box((0,0,h+.122),(21.9,12.83,.32),ink,.025)
        box((0,0,h+.306),(22.03,13.08,.127),sand,.013)
        edge(0,-6.452,h+.153,21.88,.067,.078,bronze)
        edge(-.3,-6.331,h-.041,21.15,.044,.032,strip)
        for k in range(91):box(((k-45)*.238,-5.4,h-.13),(.093,2,.245),bronze)
        for j in range(7):
            box((9.16,-4.28+1.41*j,2.25),(.24,.037,4.4),al,.004)
        edge(-3.61,-6.296,3.587,5.07,.202,.399,ink)
        label('CLINICAL   OPERATIONS',(-3.62,-6.416,3.59),.24,opal,space=1.485)
        for x in [-5.98,-1.24]:
            cyl((x,-6.18,3.39),(x,-5.2,4.54),.023,al)
        for x in [-7.8,-5,-2.6,.2,2.8,5.6,7.95]:
            light((x,-4.329,4.24),(x,-4.47,0),48,1.13,(1,.63,.33),.49)
    else:
        box((0,0,h+.064),(20.54,12.27,.195),ink,.026)
    for i_ in range(8):
        box((0,(i_-3.5)*1.33,h+.184),(w,1.311,.069),iron,.01)
group('31 | Foundation',(0,0,0),lift=.3)
box((0,0,-.433),(22.47,13.68,.801),stone,.045)
for k in range(22):
    box((k-10.5,0,-.009),(.983,13.4,.047),iron,.005)
for radius,material in [(6.2,brass),(6.1,ink),(5.92,strip),(5.87,bronze),(5.7,iron)]:
    cyl((0,0,.004),(0,0,.028+(6.3-radius)*.05),radius,material,128)
box((0,0,-.106),(22.78,13.97,.17),iron,.016)
for i in range(20):
    box(((i-9.5)*1.132,-6.854,-.52),(1.124,.083,.589),stone,.009)
edge(0,-6.96,-.209,22.44,.043,.036,strip)
hall(0);hall(1)
include('shell')
include('shore')
include('iris')
