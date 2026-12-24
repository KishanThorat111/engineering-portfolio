"""Two section-only moving assemblies. All dimensions are local to the hub."""


def optical_section():
    tau = 2 * pi
    ni = mat('Iris | nickel', '#d9d7d1', .82, .265)
    satin = mat('Iris | rhodium', '#747c89', .77, .38)
    gold = mat('Iris | champagne', '#d7a772', .82, .26)
    graphite = mat('Iris | carbon', '#232734', .52, .30)
    onyx = mat('Iris | black glass', '#0e111a', .32, .127)
    ceramic = mat('Iris | ivory enamel', '#e3d7bd', .32, .31)
    signal = mat('Iris | signal core', '#ff9b38', .07, .18, 5.8)
    pilot = mat('Iris | light guide', '#ffcd83', .21, .19, 3.3)
    boundary = mat('Isolation | light guide', '#43deff', .09, .21, 3.5)
    membrane = glazing('Isolation | coated quartz', '#237784', .32, .16)
    m = membrane.node_tree.nodes.get('Principled BSDF')
    m.inputs['Emission Color'].default_value = rgba('#2bcced')
    m.inputs['Emission Strength'].default_value = 1.1

    def at(r, a, z):
        return (r*cos(a), r*sin(a), z)

    def band(r0, r1, z0, z1, material, first=0, last=tau, chamfer=0):
        # Sweep a turned profile with continuous normals along the circumference.
        full = abs(last-first-tau) < 1e-5
        count = max(2, round((last-first)*max(14, r1*3.6)))
        if chamfer:
            c = min(chamfer, (z1-z0)*.44, (r1-r0)*.44)
            profile = [(r0+c,z0),(r1-c,z0),(r1,z0+c),(r1,z1-c),
                       (r1-c,z1),(r0+c,z1),(r0,z1-c),(r0,z0+c)]
        else:
            profile = [(r0,z0),(r1,z0),(r1,z1),(r0,z1)]
        n = len(profile)
        vs, fs = [], []
        for i in range(count + int(not full)):
            a = first + (last-first)*i/count
            vs.extend(at(r,a,z) for r,z in profile)
            if i < count:
                k = i*n
                l = ((i+1) % count if full else i+1)*n
                for j in range(n):
                    p = (j+1)%n
                    fs.append((k+j,l+j,l+p,k+p))
        if not full:
            fs.extend((tuple(range(n)), tuple(reversed(range(count*n,count*n+n)))))
        geo(vs,fs,material,0,True)

    def pointbolt(r,a,z,radius=.07):
        cyl(at(r,a,z),at(r,a,z+.02),radius,onyx,12)
        cyl(at(r,a,z+.02),at(r,a,z+.032),radius*.65,ni,6)
        cyl(at(r,a,z+.032),at(r,a,z+.037),radius*.33,graphite,6)

    group('21 | Optical selector',(0,0,-2.65),lift=-1.55,slide=(13.0,-5.82),scale=1.19)
    # Stepped outer race, exposed slots for the fibre looms and a split locking rim.
    band(2.2,7.33,-.58,-.4,graphite,chamfer=.05)
    band(6.43,7.38,-.48,-.395,gold,chamfer=.018)
    band(5.94,7.21,-.401,-.29,onyx)
    band(6.11,7.23,-.375,-.33,pilot)
    band(2.18,7.31,-.294,.07,ink,chamfer=.05)
    band(6.31,7.52,.035,.19,ni,chamfer=.03)
    band(6.48,7.27,.19,.24,graphite)
    band(5.84,6.34,.025,.19,gold,chamfer=.05)
    band(6.08,6.53,.19,.31,onyx,chamfer=.025)
    band(6.04,6.095,.168,.29,pilot)
    band(2.095,2.51,-.47,.275,gold,chamfer=.055)
    band(2.01,2.097,-.42,.16,onyx)
    band(1.991,2.014,-.03,.113,signal)
    band(2.034,2.103,.155,.213,satin,chamfer=.014)
    band(2.23,5.94,.07,.165,graphite)
    # Graduated inner barrel with an optical baffle behind the nine leaves.
    band(1.77,1.965,-.397,-.274,ink)
    band(1.92,1.991,-.32,-.16,signal)
    cyl((0,0,-.47),(0,0,-.415),1.97,onyx,96)
    band(1.39,1.433,-.412,-.35,gold)
    band(.86,.916,-.409,-.34,pilot)
    band(.68,.853,-.38,-.29,iron)
    cyl((0,0,-.392),(0,0,-.357),.68,graphite,80)
    # Sweep overlapping shutter leaves out from the aperture. The same polar
    # field defines both the milled surface and the light-guide route.
    pitch = tau/9
    def leaf(k,u,v,lift=0):
        r = 2.29 + 3.665*u
        a = pitch*(k+.938*v) + .985*u - .342*u*u
        z = .38 + .282*(1-v) - .14*u + .163*sin(pi*u)
        return at(r,a,z+lift)

    for k in range(9):
        verts, fs = [], []
        for i in range(25):
            for j in range(8):
                verts.append(leaf(k,i/24,j/7))
        layer = len(verts)
        verts.extend((x,y,z-.096) for x,y,z in verts[:])
        for i in range(24):
            for j in range(7):
                l = 8*i+j
                fs += [(l,l+8,l+9,l+1),(l+layer+1,l+layer+9,l+layer+8,l+layer)]
            l = i*8
            fs += [(l,l+layer,l+layer+8,l+8),(l+7,l+15,l+15+layer,l+7+layer)]
        for j in range(7):
            l = j + 192
            fs += [(j,j+1,j+1+layer,j+layer),(l,l+layer,l+1+layer,l+1)]
        geo(verts,fs,satin if k%3 else ni,.012,True)
        for v,size,material in ((.011,.047,gold),(.162,.056,graphite),
                                (.166,.042,signal),(.218,.017,cu),(.828,.021,iron),(.888,.019,gold)):
            h = .053 if material==signal else .008
            conduit([leaf(k,i/27,v,h) for i in range(28)],size,material,6)
        a = k*pitch
        band(6.55,7.58,.201,.41,iron,a+.02,a+.282,.041)
        band(6.85,7.52,.415,.446,gold,a+.05,a+.263,.01)
        band(7.047,7.49,.435,.455,graphite,a+.063,a+.25)
        for ang in (a+.094,a+.219):
            pointbolt(7.29,ang,.455,.085)
        band(7.32,7.556,-.286,.057,ni,a+.019,a+.283,.027)
        band(7.538,7.565,-.2,-.107,ink,a+.054,a+.249)
        band(7.56,7.58,-.186,-.134,pilot,a+.081,a+.163)
        # Exposed bundle bridges, clamped beneath the segmented race.
        for j in range(5):
            band(6.57+j*.136,6.65+j*.136,.239,.317,
                 (signal,gold,pilot,cu,gold)[j],a+.283,a+pitch+.018,.019)
        for j in range(16):
            ang = a+j*pitch/16
            length = .32 if j%4==0 else .143
            box(at(6.47-length*.5,ang,.319),(length,.026,.02),
                ceramic if j%4 else pilot,rot=ang)
    # Two tangible axes, a spindle with a window through to the lower assembly.
    band(1.88,2.03,-.67,-.42,ni,chamfer=.027)
    band(1.99,2.031,-.619,-.51,pilot)
    light((1.4,-3.1,2.7),(0,0,.33),230,4.7,(.89,.933,1),2.4)
    light((5,3,2.7),(3,0,.23),111,5,(1,.66,.4),1.6)

    group('22 | Isolation',(0,0,-5.1),lift=-4.62,slide=(18.76,-7.99),scale=1.19)
    # Lower carrier. Open galleries run around a single etched quartz boundary.
    cyl((0,0,-.624),(0,0,-.432),6.67,ink,128)
    band(5.525,7.22,-.557,-.35,iron,chamfer=.065)
    band(6.05,7.324,-.398,-.329,ni,chamfer=.024)
    band(5.02,7.078,-.346,.041,graphite,chamfer=.036)
    band(6.95,7.114,-.224,-.17,gold)
    band(6.98,7.38,-.035,.108,ni,chamfer=.033)
    band(6.77,7.32,.108,.155,ink,chamfer=.019)
    band(6.71,6.84,.042,.129,gold)
    cyl((0,0,-.437),(0,0,.02),5.04,onyx,128)
    band(2.7,3.09,.018,.105,gold,chamfer=.025)
    band(2.14,2.971,.098,.239,graphite,chamfer=.032)
    band(2.28,2.33,.224,.262,ni)
    cyl((0,0,.019),(0,0,.172),2.14,iron,96)
    cyl((0,0,.172),(0,0,.222),2.04,onyx,96)
    band(.808,1.01,.218,.353,gold,chamfer=.035)
    cyl((0,0,.224),(0,0,.332),.809,ink,64)
    band(1.75,1.8,.222,.235,satin)
    # The cyan edge and optical coating belong exclusively to this barrier.
    band(3.03,3.45,.038,.189,iron,chamfer=.029)
    band(3.15,3.258,.186,.918,membrane)
    band(3.119,3.272,.172,.249,boundary)
    band(3.139,3.269,.908,.95,boundary)
    band(3.42,3.697,.04,.162,ni,chamfer=.04)
    for i in range(12):
        a = i*tau/12
        band(6.93,7.47,.152,.297,iron,a-.125,a+.125,.024)
        pointbolt(7.18,a-.079,.298)
        pointbolt(7.18,a+.079,.298)
        band(6.93,7.422,-.287,-.076,gold,a-.108,a+.108,.023)
        band(7.414,7.435,-.237,-.123,graphite,a-.097,a+.097)
        band(3.638,4.126,.045,.315,graphite,a-.143,a+.143,.04)
        band(3.634,4.066,.315,.352,gold,a-.083,a+.083,.011)
        # Fibre looms wind tangentially from the shutter into radial sockets.
        for j in range(7):
            points = []
            for s in range(18):
                t = s/17
                r = 4.078 + 2.749*t
                phi = a + .453*(3*t*t-2*t**3) + (j-3)*.122/r
                points.append(at(r,phi,.185+.083*sin(pi*t)))
            conduit(points,.045,(cu,ni,signal,gold,cu,pilot,gold)[j],6)
        band(6.345,6.994,.065,.291,graphite,a+.339,a+.563,.043)
        band(6.47,6.78,.281,.317,ni,a+.36,a+.537,.016)
        band(6.56,6.665,.308,.331,pilot,a+.387,a+.512)
    light((0,-2.8,1.95),(0,-2,.2),175,4,(.67,.79,1),1.75)
    light((5,-4,2.51),(5,-2,.14),115,2,(1,.69,.45),4)


optical_section()
