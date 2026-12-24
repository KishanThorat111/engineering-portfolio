random.seed(341)
iv=texture(mat('Porcelain | bone','#ece4d3',.04,.29),'#cbc6bc','#fff4e3',(17,17,17),.1,.001)
chalk=mat('Opal','#f8f6ed',.07,.25)
al=texture(mat('Champagne aluminium','#c5c7c1',.78,.29),'#7f8789','#e2e0d4',(2,44,410),.18,.0011)
cu=texture(mat('Weathered copper','#a95e3d',.68,.34),'#714433','#e6955f',(3,3,7),.19,.005)
pat=texture(mat('Verdigris | flashings','#35776b',.54,.41),'#284642','#59917f',(6,9,5),.18,.008)
brass=mat('Bronze | polished edge','#e7a568',.82,.215)
iron=mat('Titanium | blast finish','#495768',.69,.37)
ink=mat('Ink anodised','#192333',.59,.31)
gasket=mat('Elastomer','#0c1320',.06,.62)
concrete=texture(mat('Basalt paving','#616978',0,.59),'#424756','#828891',(11,11,12),.3,.009)
wood=texture(mat('Oak | thermo','#996f50',0,.49),'#583523','#bb855d',(.7,30,12),.12,.005)
glass=glazing('Low-iron laminated glass','#82a6ba',.095,.09)
flute=glazing('Cast glass channels','#a9b8ac',.69,.156)
fl_bs=flute.node_tree.nodes['Principled BSDF']
fl_bs.inputs['Transmission Weight'].default_value=.82
fl_bs.inputs['IOR'].default_value=1.465
fl_bs.inputs['Metallic'].default_value=.012
fl_bs.inputs['Coat Weight'].default_value=.13
fl_bs.inputs['Coat Roughness'].default_value=.08
al.node_tree.nodes['Principled BSDF'].inputs['Anisotropic'].default_value=.52
copper_edge=texture(mat('Aged copper | edge patina','#586e5c',.59,.365),'#3e8177','#c0774b',(8,11,19),.32,.004)
cr=copper_edge.node_tree.nodes['Color Ramp'].color_ramp
cr.elements[0].position=.38;cr.elements[1].position=.612
cr.elements.new(.475).color=rgba('#655a42')
etched=mat('Screenprint | mist','#a5acac',.35,.342)
lamp=mat('Light | pearl','#ffe1ad',.08,.33,4.6)
strip=mat('Light | warm white','#ffcc81',0,.3,3.5)
line=mat('Light | opal white','#deeaff',0,.35,2.9)
ruby=mat('Enamel | vermilion','#b32a19',.23,.32)
moss=mat('Horticulture | moss','#293828',0,.84)
def terrace():
    group('30 | Promenade',lift=.35)
    rr((0,0,-.21),(15.75,10.2,.4),1.55,al,.04)
    rr((0,0,-.052),(15.58,10.08,.12),1.5,concrete,.018)
    rim((0,0,.016),(15.58,10.07,.03),1.48,.08,brass,.009)
    for i in range(-9,10):
        for j in range(3):
            box((i*.73,-3.24-j*.696,.021),(.718,.684,.046),concrete,.01)
    for i in range(-10,11):
        box((i*.61,-4.928,.04),(.46,.038,.032),lamp,.006)
    for x,y,s in [(-6.11,-2.87,1),(6.31,-2.15,.86),(-6.53,.94,.87),(6.53,1.46,.91)]:
        rr((x,y,.231),(1.72*s,2.15,.41),.69,pat,.055)
        rr((x,y,.447),(1.64*s,2.07,.055),.64,cu,.016)
        rr((x,y,.47),(1.5*s,1.96,.05),.59,moss)
        tree(x,y,.47,s*4.4,int((x+y)*219))
        for k in range(7):shrub(x+.5*cos(k*.9),y+.7*sin(k*.9),.445,.42,k*55)
    for x in (-3.52,3.52):
        rr((x,-3.59,.21),(3.13,.84,.38),.36,iv,.028)
        rr((x,-3.59,.412),(2.99,.75,.053),.325,moss)
        for j in range(10):shrub(x-1.27+j*.285,-3.6,.415,.41+random.random()*.29,j*39)
        for j in range(6):box((x,-4.027-j*.061,.416),(3.06,.052,.075),wood,.007)
        for u in (-1,1):box((x+1.2*u,-4.162,.21),(.075,.36,.35),iron,.008)
    # entrance threshold, riser lighting and flush drains
    for j in range(2):
        rr((0,-3.63+.15*j,.064+j*.04),(2.55-.2*j,1.95-.31*j,.04),.052,iv,.007)
        box((0,-4.612+j*.306,.061+j*.04),(2.3,.016,.022),brass,.004)
    for x in (-1.4,1.4):
        box((x,-3.87,.051),(.096,2.29,.025),ink,.004)
        for k in range(27):box((x,-4.94+k*.081,.066),(.094,.024,.009),al)
    for x in [-6.11,6.31]:
        light((x,-3.2,.62),(x,-2.15,2.9),21,.48,(1,.625,.226))
    for x in [-5.48,5.48,-1.54,1.54]:
        cyl((x,-4.53,.04),(x,-4.53,.53),.054,ink,16)
        cyl((x,-4.53,.425),(x,-4.53,.496),.057,lamp,16)
        light((x,-4.53,.41),(x,-4.4,0),6,.19)
def floor(i):
    group(['41 | Admission','51 | Operations'][i],(0,0,.14+i*3.663),lift=[2.15,3.9][i])
    rr((0,0,-.055),(11.32,5.54,.13),1.33,iv,.019)
    if 'interiors' in globals():interiors(i)
    # Continuous facade, glazing and mullions
    rim((0,0,1.475),(11.2,5.4,2.92),1.25,.018,glass)
    for z in (.069,2.83):
        rim((0,0,z),(11.29,5.5,.12),1.29,.13,iron,.012)
        rim((0,0,z+.057),(11.31,5.51,.025),1.29,.088,brass,.005)
    rim((0,0,2.4),(11.23,5.43,.048),1.265,.065,al,.007)
    for side in (-1,1):
        for j in range(-5,6):
            x=j*.87
            box((x,side*2.703,1.46),(.049,.099,2.89),iron,.006)
            box((x,side*2.754,1.46),(.020,.01,2.8),brass,.002)
        for j in range(-2,3):
            box((5.6*side,j*.725,1.46),(.095,.05,2.9),iron,.006)
        for s in (-1,1):
            for j in range(1,4):
                a=j*pi/8
                box((side*(4.35+1.25*cos(a)),s*(1.45+1.25*sin(a)),1.47),(.095,.042,2.85),iron,.005,s*side*a)
            cyl((side*4.23,s*1.9,0),(side*4.23,s*1.9,2.95),.122,al,32)
            for z in (.12,2.82):cyl((side*4.23,s*1.9,z-.044),(side*4.23,s*1.9,z+.044),.148,cu,32)
    for x in [-2.7,2.7]:
        box((x,2.19,1.46),(.23,.23,2.94),iv,.025)
    # Weathered metal jambs and stippled manifestations between mullions.
    for side in (-1,1):
        for j in range(10):
            if j in (4,5) and i==0:continue
            xc=(j-4.5)*.87
            for u in range(12):
                box((xc+(u-5.5)*.062,-2.72,1.097+.068*(side+1)),(.022,.008,.025),flute)
    # vertical cast-glass screens with alternating copper reveals
    spans=[(-4.32,-2.64),(3.51,4.32)] if not i else [(-4.32,-3.52),(.9,1.71),(2.65,4.32)]
    for start,end in spans:
        w=end-start;N=round(w/.048)
        for k in range(N):
            x=start+w*(k+.5)/N
            cyl((x,-2.793,.12),(x,-2.793,2.785),.0218,flute,12)
        for x in (start,end):
            box((x,-2.795,1.46),(.036,.10,2.72),cu,.005)
            box((x,-2.853,1.46),(.014,.017,2.72),brass,.003)
        for z in (.148,2.724):
            box(((start+end)*.5,-2.796,z),(w,.12,.084),al,.007)
            box(((start+end)*.5,-2.86,z),(w,.011,.024),iron,.002)
    for s in (-1,1):
        # Variable pitch brise-soleil around the two upper corners
        if i:
            for k in range(13 if s<0 else 7):
                a=(k+.27)*.112
                x=s*(4.35+1.374*sin(a));y=-1.45-1.374*cos(a)
                h=2.72-(.32 if s<0 else .55)*(1+cos(k*.43))
                box((x,y,1.464),(.04,.24,h),copper_edge if k%3==0 else cu,.008,s*(a+.25))
                for d in (-1,1):cyl((x,y,1.46+d*h*.46),(x,y,1.46+d*1.399),.016,al)
    for z in (.23,2.68):
        rim((0,0,z),(11.655,5.78,.041),1.43,.051,al,.008)
    for s in (-1,1):
        for k in range(14):
            y=.34+k*.145
            box((s*5.654,y,1.475),(.345,.045,2.82),cu if k%4 else copper_edge,.008,-s*.47)
            box((s*5.802,y-.078,1.473),(.018,.045,2.77),brass,.004,-s*.47)
    if not i:
        for s in (-1,1):
            box((s*.39,-2.775,1.18),(.766,.03,2.26),glass)
            box((s*.065,-2.8,1.2),(.04,.075,2.28),al,.008)
            cyl((s*.133,-2.899,.68),(s*.133,-2.899,1.49),.021,brass)
        rr((0,-2.9,2.54),(4.27,1.35,.146),.23,copper_edge,.019)
        rim((0,-2.9,2.626),(4.286,1.365,.05),.239,.066,brass,.008)
        for j in range(-11,12):
            box((j*.17,-3.105,2.646),(.035,.794,.028),cu,.005)
        box((0,-3.58,2.54),(3.76,.015,.043),lamp)
        for x in [-1.66,1.66]:
            cyl((x,-3.455,2.6),(x,-2.736,2.983),.019,brass)
            cyl((x,-3.453,2.6),(x,-3.299,2.682),.034,al)
            light((x,-3.238,2.407),(x,-3.612,.1),12,.32,(1,.69,.381))
    # Recessed luminous ceiling strips between timber fins
    rr((0,0,2.95),(11.5,5.65,.12),1.39,wood,.015)
    for j in range(-24,25):
        x=j*.21;w=4.94-max(abs(x)-4,0)*.79
        box((x,0,2.85),(.06,w,.126),wood,.005)
        if j%4==0:box((x+.1,0,2.864),(.069,w-.38,.04),lamp,.008)
    for x in (-3.4,0,3.4):
        light((x,0,2.74),(x,-.9,.2),151,2.15,(1,.66,.36),3.66)
        light((x,-2.33,2.717),(x,-2.28,.2),20,2.3,(1,.83,.64),.17)
    # curved fascia
    rr((0,0,3.075),(12.18,6.28,.218),1.71,ink,.024)
    rim((0,0,3.003),(12.25,6.34,.057),1.77,.25,strip,.012)
    rr((0,0,3.266),(12.35,6.43,.306),1.8,iv,.047)
    rim((0,0,3.41),(12.37,6.44,.053),1.8,.09,al,.012)
    rr((0,0,3.479),(12.09,6.25,.084),1.7,cu,.014)
    # service skin, seals and exposed copper expansion joint
    rr((0,0,3.521),(11.68,5.92,.027),1.59,iron,.009)
    rim((0,0,3.536),(11.29,5.53,.027),1.42,.08,al,.008)
    for k in range(-6,7):
        for j in (-1,0,1):
            x=k*.746
            box((x,j*1.572,3.541),(.731,1.544,.011),iron if k%4 else al,.005)
    rim((0,0,3.491),(12.28,6.4,.116),1.75,.11,copper_edge,.009)
    rim((0,0,3.548),(12.31,6.427,.024),1.75,.092,brass,.006)
    rim((0,0,3.061),(12.2,6.315,.045),1.735,.058,brass,.008)
    rim((0,0,3.115),(12.246,6.33,.032),1.745,.053,al,.006)
    for k in range(-13,14):
        x=k*.316
        box((x,-3.217,3.279),(.007,.009,.19),al)
        for s in (-1,1):
            cyl((x+.029,-3.217,3.259+s*.077),(x+.029,-3.221,3.259+s*.077),.009,iron,10)
    if i==0:
        box((-.15,-3.245,3.247),(5.68,.094,.41),ink,.04)
        label('CLINICAL  OPERATIONS',(-.14,-3.304,3.264),.252,lamp,space=1.29)
    else:
        # clinical mark on chamfer
        a=.65
        d=Vector((sin(a),-cos(a),0))
        pivot=Vector((4.375,-1.42,3.15))+d*1.86
        cyl(pivot-d*.083,pivot+d*.068,.569,brass,64)
        cyl(pivot+d*.069,pivot+d*.102,.53,pat,64)
        cyl(pivot+d*.103,pivot+d*.122,.484,ink,64)
        span=Vector((cos(a),sin(a),0))
        vz=Vector((0,0,1))
        for j in range(8):
            ang=(j+.5)*pi/4
            b=pivot+d*.124+.449*(span*cos(ang)+vz*sin(ang))
            cyl(b,b+d*.014,.017,brass,12)
            cyl(b+d*.014,b+d*.015,.008,gasket,6)
        poly=[(-.105,.35),(-.105,.105),(-.35,.105),(-.35,-.105),(-.105,-.105),(-.105,-.35),(.105,-.35),(.105,-.105),(.35,-.105),(.35,.105),(.105,.105),(.105,.35)]
        geo([pivot+d*w+span*x+vz*z for w in (.119,.179) for x,z in poly],between(12),lamp,.013)
        for s in (-1,1):
            for j in range(7):
                x=s*(4.39+1.84*sin(j*.25));y=-1.41-1.84*cos(j*.25)
                box((x,y,3.264),(.024,.052,.18),al,.004,s*j*.25)
def roof():
    group('60 | Roof garden',(0,0,7.374),lift=5.68)
    rr((0,0,.04),(11.94,6.04,.13),1.67,iron,.027)
    rim((0,0,.17),(11.94,6,.19),1.66,.13,iv,.024)
    rim((0,0,.278),(11.93,6.01,.035),1.66,.16,al,.008)
    rim((0,0,.16),(11.48,5.53,.084),1.54,.61,moss)
    for j in range(-10,11):
        x=j*.412
        for s in (-1,1):shrub(x,s*2.44,.184,.37+random.random()*.262,53*j+s)
    for s in (-1,1):
        for i in range(8):shrub(s*5.33,-1.55+i*.445,.172,.42,i*36)
    rr((-1.5,0,.21),(6.54,3.62,.198),.7,al,.025)
    rr((-1.5,0,.331),(6.31,3.45,.115),.58,ink,.022)
    for i in range(31):
        x=-4.36+i*.19
        box((x,0,.446),(.074,3.26-.31*max(0,(abs(i-15)-13)),.146),cu,.01,(0,.32,0))
    for s in (-1,1):
        x=2.32 if s==-1 else 3.94
        rr((x,0,.36),(1.47,2.28,.5),.12,pat,.033)
        for k in range(10):box((x,-1.148,.168+k*.042),(1.26,.036,.019),al,.003)
        for y in (-.532,.532):
            cyl((x,y,.58),(x,y,.641),.50,al,40)
            cyl((x,y,.64),(x,y,.651),.448,ink,40)
            for j in range(23):
                dy=(j-11)*.037
                box((x,y+dy,.66),(2*sqrt(.439**2-dy**2),.014,.023),iron,.004)
            cyl((x,y,.65),(x,y,.688),.104,al,28)
terrace()
floor(0);floor(1);roof()
include('ribbon')
