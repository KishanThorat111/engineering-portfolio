"""Restaurant pavilion for the secondary site. Local plan is 8 x 6.4 metres."""


def cafe():
    walnut = mat("Dining · stained walnut", "#543329", rough=.37)
    oak = mat("Dining · walnut end grain", "#855644", rough=.42)
    bronze = mat("Dining · brushed brass", "#BB8152", metal=.78, rough=.27)
    black = mat("Dining · blackened bronze", "#261F20", metal=.55, rough=.34)
    jade = mat("Dining · glazed olive", "#35443A", rough=.21)
    stone = mat("Dining · travertine", "#C9B89F", rough=.39)
    tile = mat("Dining · terrace limestone", "#847468", rough=.58)
    chalk = mat("Dining · cotton duck", "#E3CBA7", rough=.82)
    rust = mat("Dining · oxblood canvas", "#914631", rough=.78)
    ivory = mat("Dining · porcelain", "#EFE6D9", rough=.24)
    saddle = mat("Dining · leather", "#965434", rough=.48)
    china = mat("Dining · bottle glaze", "#465249", rough=.18)
    opal = mat("Dining · lit opal", "#FFCE86", rough=.32, emit=3.6)
    strip = mat("Dining · cove", "#FFB56F", emit=2.2)

    # Spun profiles, ordered bottom to top. Used for light shades, china,
    # bottle shoulders and the weather-sealed flanges of the table legs.
    def spin(x, y, profile, material, n=20):
        vs = [(x + r*cos(i*2*pi/n), y + r*sin(i*2*pi/n), z)
              for r, z in profile for i in range(n)]
        fs = [(k+i, k+(i+1)%n, k+(i+1)%n+n, k+i+n)
              for k in range(0, len(vs)-n, n) for i in range(n)]
        fs += [tuple(reversed(range(n))), tuple(range(len(vs)-n, len(vs)))]
        geo(vs, fs, material)

    def disc(x, y, z, r, h, material, n=20):
        cyl((x, y, z), (x, y, z+h), r, material, n)

    # Limestone apron with dark shadow reveals, and a lowered brass toe.
    rr((0, 0, .046), (7.96, 6.32, .092), .32, black, .014)
    rr((0, 0, .096), (7.933, 6.29, .019), .31, bronze, .003)
    rr((0, 0, .126), (7.906, 6.266, .044), .30, tile, .008)
    for i in range(-5, 6):
        box((.696*i, 0, .147), (.008, 6.19, .004), black)
    for i in range(-4, 5):
        box((0, .696*i, .148), (7.84, .008, .003), black)
    box((0, -2.97, .149), (7.28, .021, .004), bronze)

    # The rear of the bar is articulated as a set of five display bays.
    rr((0, 2.773, 1.704), (7.28, .51, 3.112), .19, walnut, .012)
    for j in range(6):
        x = (j-2.5)*1.353
        box((x, 2.455, 1.732), (.066, .17, 3.07), bronze, .008)
    for j in range(-2, 3):
        x = j*1.353
        box((x, 2.502, 2.062), (1.27, .066, 1.975), jade, .014)
        for h in (1.251, 1.818, 2.381):
            box((x, 2.358, h), (1.282, .316, .051), oak, .012)
            box((x, 2.195, h), (1.26, .02, .035), bronze, .004)
            box((x, 2.278, h-.035), (1.14, .04, .014), strip)
        for k in range(7):
            xx = x+(k-3)*.158
            h = .27 + .043*((j+k)%3)
            z = 1.844
            spin(xx, 2.35, [(.05,z),(.05,z+h*.61),(.019,z+h*.8),
                             (.019,z+h)], (china, oak, ivory)[(k*j+1)%3], 10)
            disc(xx,2.35,z+.06,.051,.082,chalk,10)
        for k in range(3):
            xx = x+(k-1)*.32
            spin(xx, 2.345, [(.08,1.277),(.087,1.453),(.069,1.493)], ivory, 14)
            disc(xx,2.345,1.494,.074,.024,bronze,14)
    rr((0,2.286,.62), (6.912,.652,.942), .095, black, .01)
    rr((0,2.286,1.115), (6.978,.72,.056), .126, stone, .01)

    # A fluted counter with a recessed dark plinth and continuous foot rail.
    rr((0,.755,.704), (6.52,.656,1.11), .286, black, .008)
    for k in range(-48,49):
        x = k*.061
        box((x,.422,.715), (.05,.041,.887), oak if k%4 else walnut, .009)
    for s in (-1,1):
        for i in range(1,17):
            a = (i/17-.5)*pi
            disc(s*(2.952+.311*cos(a)), .755+.318*sin(a), .272,
                 .025,.888, oak, 8)
    rr((0,.755,1.19), (6.609,.733,.053), .316, bronze, .007)
    rr((0,.755,1.239), (6.744,.852,.079), .373, stone, .015)
    box((0,.386,1.143), (5.93,.024,.019), strip)
    cyl((-3,.218,.345),(3,.218,.345),.021,bronze)
    for k in range(-2,3):
        x = k*1.42
        cyl((x,.19,.345),(x,.462,.345),.016,bronze)
        spin(x,-.126,[(.186,.151),(.179,.181),(.042,.222),(.033,.849),
                     (.141,.88)],black,16)
        disc(x,-.126,.877,.204,.033,bronze)
        disc(x,-.126,.91,.207,.075,saddle)
    # Espresso machine, cup stacks, plant-sized carafes.
    rr((1.82,.818,1.484), (.833,.428,.412), .052, black, .023)
    rr((1.82,.818,1.659), (.845,.448,.041), .058, bronze, .009)
    for i in range(4):
        disc(1.55+i*.178,.809,1.68,.061,.082,ivory)
    for x in (-2.69,-1.182,.34,2.768):
        disc(x,.684,1.279,.142,.04,oak)
        spin(x,.684,[(.088,1.32),(.088,1.475),(.046,1.554),
                      (.046,1.628)],ivory)

    # Cantilevered eaves, fine slatted soffit and copper coaming.
    for s in (-1,1):
        x = s*3.484
        for y in (.204, 2.403):
            disc(x,y,.148,.077,3.08,black,16)
            disc(x,y,.15,.089,.38,bronze,16)
        for k in range(13):
            box((s*3.479,1.326+k*.074,1.678),(.175,.043,3.033),
                oak, .005,rot=-s*.446)
        cyl((x,-1.382,2.53),(x,.169,1.895),.029,bronze)
    rr((0,1.352,3.232), (7.733,3.555,.105),.481,bronze,.015)
    rr((0,1.352,3.339), (7.712,3.53,.129),.468,black,.014)
    rr((0,1.352,3.422), (7.612,3.437,.064),.421,bronze,.011)
    rr((0,1.352,3.46), (7.48,3.304,.032),.36,walnut,.008)
    for i in range(-25,26):
        box((i*.14,1.359,3.163),(.077,3.305,.048),oak,.007)
    # Low glazed roof monitor framed in brass with a shallow convex profile.
    rr((0,1.48,3.52),(6.423,2.128,.114),.235,black,.018)
    rr((0,1.48,3.575),(6.341,2.043,.04),.208,bronze,.007)
    for i in range(-6,7):
        xx = i*.465
        for s in (-1,1):
            box((xx,1.48+s*.447,3.68),(.441,.887,.052), jade,
                .009,rot=(-s*.143,0,0))
            box((xx-.228,1.48+s*.447,3.693),(.023,.918,.064),
                bronze,.004,rot=(-s*.143,0,0))
    box((3.018,1.48,3.679),(.049,1.807,.06),black)
    box((0,1.48,3.766),(6.128,.053,.053),bronze,.007)
    for s in (-1,1):
        box((0,1.48+s*.922,3.61),(6.085,.044,.065),bronze,.005)

    # Suspended task lighting. Narrow sockets and spun shades surround
    # opal diffusers so the warm interior reads against the darker street.
    for k in range(-2,3):
        x = 1.348*k
        disc(x,.757,2.547,.013,.621,black)
        disc(x,.757,2.476,.052,.119,bronze)
        spin(x,.757,[(.229,2.315),(.228,2.352),(.187,2.423),
                     (.123,2.478),(.046,2.504)],bronze,24)
        ball((x,.757,2.309),(.149,.149,.088),opal)
    for s in (-1,1):
        light((s*1.686,.926,2.228),(s*1.686,.224,.446),
              54,2.38,(1,.557,.296),sy=.526)

    # Canvas stripes follow one taut, gently sagging surface, with individually
    # scalloped drops and fine piping along the bottom edge.
    cyl((-3.598,-1.356,2.614),(3.598,-1.356,2.614),.033,black)
    for i in range(23):
        x = (i-11.5)*.31
        vs, fs = [], []
        for j in range(9):
            t = j/8
            for k in range(9):
                u = k/8
                vs.append((x+u*.31,-.201-1.158*t,
                           3.207-.569*t-.043*sin(pi*t)-.006*sin(pi*u)))
                if k and j:
                    p = j*9+k
                    fs.append((p-10,p-1,p,p-9))
        for k in range(9):
            u = k/8
            vs.append((x+u*.31,-1.378,2.479-.064*sin(u*pi)))
            if k:
                p = 81+k
                fs.append((p-10,p-1,p,p-9))
        geo(vs,fs,rust if i%2 else chalk)

    # Terrace. The chairs have bentwood backs with a narrow leather inset.
    def chair(x,y,angle):
        def point(u,v,z):
            return (x+u*cos(angle)-v*sin(angle),
                    y+u*sin(angle)+v*cos(angle),z)
        for i in (-1,1):
            for j in (-1,1):
                cyl(point(i*.184,j*.178,.149),point(i*.146,j*.131,.574),
                    .018,walnut,8)
            cyl(point(i*.214,.04,.561),point(i*.222,.04,.948),.019,walnut,8)
        disc(x,y,.563,.228,.046,walnut)
        disc(x,y,.609,.207,.045,saddle)
        for z,r in ((.832,.017),(.952,.023)):
            arc = [point(.222*cos(pi*a/10),.04+.179*sin(pi*a/10),z)
                   for a in range(11)]
            for a,b in zip(arc,arc[1:]):
                cyl(a,b,r,walnut,8)
        for i in range(1,10):
            a = pi*i/10
            u,v = .222*cos(a),.04+.179*sin(a)
            cyl(point(u,v,.833), point(u,v,.95),.008,oak,6)

    for i in (-1,0,1):
        x,y = 2.472*i, -1.878 + .18*abs(i)
        spin(x,y,[(.28,.15),(.27,.186),(.063,.239),
                  (.046,.803),(.184,.858)],black,24)
        disc(x,y,.855,.486,.049,bronze,36)
        disc(x,y,.902,.478,.031,stone,36)
        disc(x,y,.934,.067,.028,bronze)
        disc(x,y,.962,.043,.108,black)
        spin(x,y,[(.089,1.068),(.056,1.193)],opal,16)
        disc(x,y,1.193,.057,.007,bronze)
        for s in (-1,1):
            a = .272*i + (.19 if s>0 else pi-.16)
            dx,dy = cos(a),sin(a)
            chair(x+.742*dx,y+.742*dy,a-pi*.5)
            px,py=x+.306*dx,y+.306*dy
            spin(px,py,[(.073,.934),(.131,.952),(.131,.961),(.104,.961),
                        (.088,.945)],ivory,18)
            box((px,py,.965),(.141,.062,.012),rust,.003,rot=a+.104)
            disc(px-.214*dy,py+.214*dx,.935,.041,.091,ivory,12)
            disc(px-.214*dy,py+.214*dx,1.026,.035,.002,walnut,12)
