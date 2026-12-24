"""Clinical pavilion fit-out. All fittings are in local floor space, in metres."""


def interiors(level):
    rng = random.Random(341 + level)
    porcelain = mat('Joinery | bone porcelain', '#E9E4D6', rough=.28)
    linen = mat('Joinery | oyster linen', '#B7B3A4', rough=.79)
    weave = mat('Joinery | deep petrol wool', '#254448', rough=.8)
    shale = mat('Joinery | smoke enamel', '#20363D', metal=.15, rough=.28)
    dark = mat('Joinery | charcoal rubber', '#182529', rough=.57)
    glass = mat('Joinery | black glass', '#121F2A', metal=.36, rough=.12)
    alloy = mat('Joinery | nickel', '#ADAFAB', metal=.84, rough=.31)
    bronze = mat('Joinery | satin bronze', '#BC794F', metal=.7, rough=.36)
    oak = mat('Joinery | oak heart', '#794733', rough=.51)
    ash = mat('Joinery | ash veneer', '#B37C56', rough=.46)
    pale = mat('Joinery | pear veneer', '#CA956D', rough=.49)
    clay = mat('Joinery | clay leather', '#A85B40', rough=.68)
    opal = mat('Joinery | opal diffuser', '#FFE5B7', rough=.32, emit=3.6)
    bone = mat('Joinery | milk glass', '#FFF5DF', rough=.26, emit=1.35)

    def local(x, y, z, a):
        """Project chair, computer and folio details onto a shared anchor."""
        c, s = cos(a), sin(a)

        def point(u, v, w):
            return (x + c*u - s*v, y + s*u + c*v, z + w)

        def block(p, size, m, b=.007, tilt=0):
            box(point(*p), size, m, b, (tilt, 0, a))

        def rod(p, q, r, m, n=10):
            cyl(point(*p), point(*q), r, m, n=n)

        return point, block, rod

    def monitor(x, y, z, angle, keys=True):
        # The display is dark reflective glass. No simulated content or data.
        _, slab, rail = local(x, y, z, angle)
        slab((0, .035, .015), (.22, .18, .026), alloy)
        slab((0, .063, .142), (.052, .048, .25), alloy)
        rail((-.066, .041, .276), (.066, .041, .276), .033, shale)
        slab((0, 0, .321), (.568, .039, .365), dark, .016, -.085)
        slab((0, -.021, .324), (.545, .009, .337), glass, .004, -.085)
        slab((0, .024, .319), (.528, .018, .318), shale, .009, -.085)
        slab((0, -.033, .152), (.518, .01, .014), alloy, .002)
        if keys:
            slab((-.016, -.22, .017), (.377, .137, .026), alloy, .009)
            for row in range(4):
                slab((-.016, -.26 + row*.027, .032), (.356, .021, .008), dark, .002)
            slab((.255, -.237, .024), (.062, .108, .042), porcelain, .019)

    def chair(x, y, angle, upholstery=weave):
        # Five-legged swivel base with castors. The seat faces local +Y.
        point, slab, rail = local(x, y, 0, angle)
        for i in range(5):
            a = i*2*pi/5
            foot = (.263*cos(a), .263*sin(a), .068)
            rail((0, 0, .125), foot, .015, alloy)
            ball(point(foot[0], foot[1], .041), (.031, .031, .036), dark)
        rail((0, 0, .11), (0, 0, .41), .027, alloy)
        rail((0, 0, .13), (0, 0, .266), .039, dark)
        slab((0, 0, .396), (.371, .355, .059), dark, .026)
        slab((0, 0, .457), (.496, .462, .097), upholstery, .043)
        slab((0, -.242, .674), (.477, .072, .45), upholstery, .034, .121)
        rail((0, -.092, .39), (0, -.278, .433), .017, alloy)
        rail((0, -.278, .425), (0, -.30, .66), .017, alloy)
        slab((0, -.293, .65), (.23, .029, .058), dark, .014, .121)
        for side in (-.245, .245):
            rail((side*.78, -.024, .425), (side, -.024, .626), .013, alloy)
            slab((side, .014, .636), (.054, .253, .033), dark, .013)

    def binder(x, y, z, angle, cover=clay):
        _, slab, _ = local(x, y, z, angle)
        slab((0, 0, .004), (.215, .309, .008), cover, .003)
        slab((.004, 0, .023), (.2, .296, .031), porcelain, .004)
        slab((0, 0, .041), (.215, .309, .007), cover, .003)
        slab((-.103, 0, .023), (.013, .309, .042), cover, .005)
        slab((-.013, -.096, .046), (.083, .004, .003), bronze, .001)

    def pendant(x, y, length, z):
        for end in (-1, 1):
            xx = x + end*length*.359
            cyl((xx, y, z), (xx, y, 2.95), .006, dark, n=8)
            cyl((xx, y, 2.914), (xx, y, 2.95), .035, bronze)
        rr((x, y, z), (length, .104, .078), .05, bronze, bevel=.009)
        rr((x, y, z - .049), (length-.079, .079, .021), .038, opal, bevel=.004)

    def cabinet(x, width, doors):
        y = 1.86
        rr((x, y, .082), (width-.115, .457, .16), .045, dark)
        rr((x, y, .45), (width, .561, .671), .037, oak, bevel=.01)
        w = width/doors
        for i in range(doors):
            u = x + w*(i+.5) - width/2
            box((u, y-.291, .447), (w-.012, .031, .637), ash, .005)
            box((u, y-.318, .695), (w*.49, .034, .018), bronze, .005)
        rr((x, y, .809), (width+.032, .608, .058), .042, porcelain, bevel=.008)

    def public_seats(x, y, angle, count):
        # Gallery seating with a continuous recessed oak plinth and a reveal at each cushion.
        _, slab, rail = local(x, y, 0, angle)
        width = .719*count
        slab((0, 0, .188), (width-.17, .529, .375), dark, .035)
        slab((0, 0, .303), (width+.065, .72, .122), oak, .035)
        slab((0, 0, .305), (width+.069, .73, .012), bronze, .004)
        for j in range(count):
            u = (j+.5)*.719 - width*.5
            slab((u, .04, .428), (.704, .63, .137), linen, .061)
            slab((u, -.275, .682), (.705, .147, .569), linen, .069, .123)
            slab((u, -.358, .708), (.688, .044, .502), ash, .018, .123)
        for end in (-1, 1):
            u = end*(width/2+.036)
            slab((u, 0, .462), (.091, .722, .401), weave, .04)
            slab((u, 0, .671), (.097, .703, .024), ash, .011)
            rail((u, -.28, .47), (u, -.28, .756), .008, bronze)

    def pedestal(x, y, h, r):
        cyl((x, y, .005), (x, y, .042), r*.62, dark, n=40)
        cyl((x, y, .042), (x, y, h-.051), r*.16, bronze, n=24)
        cyl((x, y, h-.068), (x, y, h-.036), r*.88, bronze, n=48)
        cyl((x, y, h-.037), (x, y, h), r, porcelain, n=64)

    def pilasters(center, width, y, height, pitch):
        box((center, y+.037, height/2), (width, .064, height), oak, .014)
        count = int(width / pitch)
        for i in range(count):
            u = center + ((i+.5)/count - .5)*width
            box((u, y-.013, height/2), (pitch*.61, .066, height-.004),
                rng.choice((ash, ash, pale)), .007)

    if level == 0:
        # Tall salon of arrivals. Oak back wall behind the island reception.
        pilasters(-1.33, 4.978, 2.065, 2.933, .074)
        box((-1.33, 1.986, 1.56), (2.36, .075, 2.46), shale, .033)
        box((-1.33, 1.936, 1.56), (2.31, .044, 2.408), weave, .018)
        for u in (-2.54, -.12):
            box((u, 1.985, 1.56), (.015, .034, 2.46), opal, .005)
        # A smoked inset occupies the back wall behind the receiving desk.
        for i in range(13):
            box((-1.33+.136*(i-6),1.897,1.68),(.031,.036,1.814),bronze,.006)

        # Free-standing station with a tambour front wrapping the two curved returns.
        x, y = -1.31, -.613
        rr((x, y, .078), (4.26, .584, .155), .287, dark, bevel=.012)
        rr((x, y, .146), (4.31, .65, .035), .317, opal, bevel=.008)
        rr((x, y, .555), (4.48, .788, .8), .39, oak, bevel=.01)
        for i in range(57):
            box((x-1.84+3.68*i/56, y-.403, .559), (.041, .048, .768),
                ash if i % 5 else pale, .008)
        for side in (-1, 1):
            for i in range(19):
                a = (i+1)*pi/20
                u = x + side*(1.846 + .403*sin(a))
                box((u, y-.403*cos(a), .559), (.041, .048, .768),
                    ash if i % 5 else pale, .008, side*a)
        rr((x, y, .954), (4.571, .875, .032), .432, bronze, bevel=.008)
        rr((x, y, .988), (4.533, .841, .042), .415, opal, bevel=.005)
        rr((x, y, 1.057), (4.627, .928, .11), .457, porcelain, bevel=.018)
        rr((x, y+.527, .749), (3.79, .52, .061), .18, oak, bevel=.011)
        for u in (-1.4, 1.4):
            rr((x+u, y+.524, .378), (.454, .407, .675), .059, shale, bevel=.01)
        for u, a in ((-2.26, .13), (-.402, -.14)):
            monitor(u, y+.565, .781, pi+a, False)
            chair(u, .87, pi+a, weave)
        binder(-2.89, y-.088, 1.112, -.12)
        binder(.195, y+.02, 1.112, .42, weave)
        pendant(x, y, 3.43, 2.343)

        # Open seating corner and a low ceramic table.
        public_seats(1.75, .026, -pi/2, 3)
        public_seats(3.55, 1.542, pi, 3)
        pedestal(3.12, -.017, .405, .529)
        pedestal(3.611, -.49, .525, .215)
        binder(3.068, -.027, .405, -.561, weave)
        binder(3.091, -.049, .451, -.324, clay)
        # Dressed entry kiosk offset from circulation.
        for u, v in ((-4.499, -.755), (4.676, -.935)):
            _, slab, rail = local(u, v, 0, .198)
            slab((0, 0, .033), (.445, .394, .059), dark, .017)
            slab((0, .032, .589), (.178, .099, 1.124), bronze, .023)
            slab((0, .03, 1.225), (.455, .098, .646), porcelain, .04, -.21)
            slab((0, -.02, 1.235), (.391, .034, .575), dark, .015, -.21)
            slab((0, -.039, 1.241), (.354, .01, .516), glass, .004, -.21)
            slab((0, -.078, .831), (.318, .175, .041), shale, .013)
        return

    # Upper floor. Low doors support the two archive runs and the instrument bench.
    cabinet(-1.456, 5.714, 10)
    cabinet(3.107, 2.861, 5)
    for center, width in ((-2.884, 2.842), (0, 2.842), (3.091, 2.842)):
        box((center, 2.114, 1.8), (width, .053, 1.925), shale, .012)
        for i in (-1, 0, 1):
            box((center+i*width*.49, 1.917, 1.8), (.038, .385, 1.913), ash, .007)
        for row in range(4):
            z = 1.265 + .472*row
            box((center, 1.917, z), (width-.015, .4, .034), ash, .009)
            box((center, 1.796, z-.024), (width-.08, .027, .015), opal, .003)
            for side in (-1, 1):
                if (center > 1 and row != 1) or (side == 1 and row == 2):
                    # Flush tambour door interrupts the open shelves.
                    box((center + side*width*.246, 1.704, z-.233),
                        (width*.465, .05, .408), porcelain, .014)
                    box((center + side*width*.246, 1.667, z-.371),
                        (.221, .033, .016), bronze, .005)
                    continue
                for i in range(rng.randint(3, 8)):
                    xx = center+side*width*.246 + (i-3)*.138
                    h = rng.choice((.244, .329, .324))
                    b = z - .455 if row else .838
                    f = rng.uniform(1.742, 1.791)
                    box((xx, f+.14, b+h/2), (.128, .28, h),
                        rng.choice((linen, linen, shale, clay, weave, pale)), .009)
                    box((xx, f-.004, b+h*.706), (.071, .008, .031), porcelain, .002)

    x, y = -1.442, -.47
    for xx in (-2.448, .026, 2.448):
        rr((x+xx, y, .37), (.179, 1.16, .736), .055, shale, bevel=.014)
        rr((x+xx, y, .051), (.249, 1.271, .08), .065, alloy, bevel=.012)
    rr((x, y, .72), (5.917, 1.427, .055), .186, bronze, bevel=.011)
    rr((x, y, .763), (5.97, 1.501, .065), .217, porcelain, bevel=.01)
    rr((x, y, .825), (5.463, .12, .078), .052, alloy, bevel=.008)
    # Double-sided desk bank with a low textile divider and suspended task lighting.
    box((x, y, 1.003), (5.373, .041, .286), weave, .018)
    for i, xx in enumerate((-3.336, -1.482, .411)):
        for side in (-1, 1):
            ang = (pi if side > 0 else 0) + rng.uniform(-.121, .121)
            monitor(xx, y+side*.291, .796, ang)
            chair(xx+rng.uniform(-.14, .14), y+side*1.087,
                  ang+rng.uniform(-.263, .263), weave if i != 2 else clay)
            binder(xx+.574, y+side*.409, .796, ang+.128, shale if i else clay)
    pendant(x, y, 4.776, 2.272)

    # Consultation nook overlooking the rounded curtain wall.
    pedestal(3.477, -.55, .743, .737)
    for a in (.205, 2.16, 4.371):
        chair(3.477+1.01*cos(a), -.55+1.01*sin(a), a+pi/2, linen)
    binder(3.482, -.514, .743, .47, clay)
    binder(3.639, -.451, .789, .24, shale)
    cyl((3.477, -.55, 2.16), (3.477, -.55, 2.951), .008, dark)
    cyl((3.477, -.55, 2.154), (3.477, -.55, 2.214), .093, bronze, n=24)
    cyl((3.477, -.55, 2.093), (3.477, -.55, 2.159), .415, bronze, n=52)
    cyl((3.477, -.55, 2.076), (3.477, -.55, 2.096), .398, opal, n=52)
