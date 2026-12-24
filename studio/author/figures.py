"""Anonymous architectural scale figures. Local forward is +X, floor at Z=0."""


def walker(x, y, z, angle=0, h=1.76, variant=0):
    """Place one walking adult in the current assembly. Dimensions in metres."""
    compact = bool(variant % 2)
    near = 1 if compact else -1
    stride = .78 if compact else 1.
    scale = h / 1.76
    c, s = cos(angle), sin(angle)
    coat = mat('Visitor | umber felt' if compact else 'Visitor | midnight wool',
               '#4B3B34' if compact else '#232631', rough=.88)
    scarf = mat('Visitor | merino', '#453A34', rough=.87)
    pants = mat('Visitor | twill', '#23232A', rough=.75)
    boot = mat('Visitor | leather', '#19171A', rough=.38)
    face = mat('Visitor | skin', '#9B6450', rough=.61)
    hair = mat('Visitor | hair', '#211816', rough=.72)

    def loft(material, rings, n=12, warp=None):
        # Each ring gives elevation, fore/aft and lateral offsets, then the two radii.
        vertices, faces = [], []
        for k, (elevation, u, v, a, b) in enumerate(rings):
            for j in range(n):
                t = j*2*pi/n
                px, py, pz = u + a*cos(t), v + b*sin(t), elevation
                if warp:
                    px, py, pz = warp(px, py, pz, t)
                vertices.append((x+scale*(c*px-s*py), y+scale*(s*px+c*py), z+scale*pz))
                if k:
                    i = (k-1)*n+j
                    q = (k-1)*n+(j+1) % n
                    faces.append((i, q, q+n, i+n))
        faces.extend([tuple(reversed(range(n))), tuple(range(len(vertices)-n, len(vertices)))])
        geo(vertices, faces, material, smooth=True)

    for f in (-1, 1):
        # The trailing heel lifts while the front heel takes weight.
        v = near*f*.087
        toe_up = f == 1
        ankle = (.298 if toe_up else -.324)*stride
        lift = .013 if toe_up else .05

        def roll(px, py, pz, t):
            rise = (.077*(px-ankle+.078) if toe_up else .285*(ankle+.185-px))
            return px, py, pz + max(0., rise)

        loft(boot, [(0,ankle+.052,v,.130,.045),(.006,ankle+.052,v,.133,.048),
                    (.024,ankle+.052,v,.133,.048),(.026,ankle+.052,v,.129,.046),
                    (.041,ankle+.051,v,.127,.045),(.055,ankle+.036,v,.111,.045),
                    (.081,ankle+.002,v,.073,.043),(.105,ankle,v,.056,.042),
                    (.154,ankle,v,.048,.041)], 14, roll)
        knee = (.195 if toe_up else -.095)*stride
        loft(pants, [(.084+lift,ankle,v,.063,.059),
                     (.097+lift,ankle,v,.066,.060),
                     (.116+lift,ankle-.005*f,v,.058,.056),
                     (.141+lift,ankle-.01*f,v,.065,.059),
                     (.185+lift,ankle-.02*f,v,.059,.055),
                     (.306,ankle*.52+knee*.48-.014,v,.073,.063),
                     (.393,ankle*.21+knee*.79-.011,v,.073,.064),
                     (.469,knee-.013,v,.067,.062),
                     (.487,knee-.004,v,.074,.068),
                     (.514,knee,v,.077,.068),
                     (.537,knee-.012,v,.074,.071),
                     (.669,knee*.61,v,.093,.077),
                     (.824,knee*.19,v,.111,.089),
                     (.958,0,v,.107,.085)])

    # Bias the cloth around the leading knee and lift the windward edge.
    def drape(px, py, pz, t):
        flare = max(0., (.96-pz)/.4)
        folds = .009*flare*sin(9*t+.5*flare)
        return (px + near*py*(flare*.49-.14*(pz-1)) + folds*cos(t),
                py + folds*sin(t), pz + flare*flare*(.014*sin(3*t)+.077*max(0,-cos(t))))

    hem = .49 if compact else .564
    loft(coat, [(hem,-.023,0,.226,.223),(hem+.013,-.023,0,.226,.224),
                (.676,-.021,0,.193,.211),(.794,-.018,0,.163,.202),
                (.935,-.013,0,.148,.184),(1.018,-.004,0,.131,.17),
                (1.111,.002,0,.128,.157 if compact else .17),
                (1.186,.012,0,.131,.176),(1.305,.018,0,.148,.19),
                (1.374,.011,0,.144,.207),(1.418,.015,0,.129,.218),
                (1.447,.017,0,.111,.198),(1.482,.024,0,.094,.117),
                (1.501,.03,0,.08,.08)], 24, drape)

    for f in (-1,1):
        # Opposing rotation of shoulder and hip. A slight elbow bend on both arms.
        v = near*f
        elbow = (-.128 if f == 1 else .078)*stride
        wrist = (-.19 if f == 1 else .24)*stride
        cuff = .873 if f == 1 else .928
        mid = .5*(elbow+wrist)
        loft(coat, [(cuff,wrist,v*.218,.051,.049),
                    (cuff+.014,wrist,v*.218,.052,.051),
                    (cuff+.022,wrist,v*.218,.049,.048),
                    (cuff+.059,wrist*.78+elbow*.22,v*.22,.051,.05),
                    (1.049,mid,v*.229,.059,.058),
                    (1.095,.26*wrist+.74*elbow,v*.226,.062,.06),
                    (1.126,elbow-.004,v*.224,.061,.057),
                    (1.142,elbow,v*.223,.066,.059),
                    (1.166,elbow+.002,v*.222,.059,.056),
                    (1.221,elbow*.76,v*.213,.064,.063),
                    (1.345,elbow*.32+.009,v*.198,.079,.068),
                    (1.397,elbow*.23+.014,v*.19,.077,.064),
                    (1.433,elbow*.17+.017,v*.183,.061,.051),
                    (1.451,elbow*.16+.017,v*.178,.03,.033)])
        hand = wrist + (-.017 if f == 1 else .049)
        loft(face, [(cuff-.139,hand+.002,v*.211,.014,.009),
                    (cuff-.116,hand+.004,v*.217,.035,.016),
                    (cuff-.079,hand,v*.219,.042,.021),
                    (cuff-.051,hand*.68+wrist*.32,v*.219,.04,.024),
                    (cuff-.019,wrist,v*.218,.031,.023),
                    (cuff+.022,wrist,v*.218,.032,.024)], 9)

    loft(face, [(1.44,.039,0,.071,.063),(1.536,.045,0,.055,.053),
                (1.577,.048,0,.069,.057)])
    loft(coat, [(1.414,.025,0,.105,.118),(1.462,.016,0,.117,.114),
                (1.522,.019,0,.104,.108),(1.53,.021,0,.104,.106),
                (1.539,.023,0,.096,.102)], 16)
    loft(scarf, [(1.466,.054,0,.094,.094),(1.487,.058,0,.098,.099),
                 (1.504,.055,0,.096,.098),(1.517,.054,0,.099,.099),
                 (1.539,.047,0,.094,.087),(1.547,.043,0,.078,.081)])
    loft(face, [(1.532,.129,0,.024,.033),(1.544,.117,0,.046,.046),
                (1.561,.094,0,.071,.056),(1.584,.076,0,.086,.067),
                (1.604,.072,0,.089,.072),(1.633,.064,0,.091,.073),
                (1.651,.065,0,.096,.071),(1.684,.062,0,.091,.069),
                (1.715,.059,0,.077,.059),(1.735,.055,0,.04,.038)], 16)
    loft(face, [(1.585,.156,0,.009,.013),(1.594,.167,0,.015,.016),
                (1.602,.169,0,.014,.012),(1.633,.153,0,.007,.008)], 8)
    loft(hair, [(1.553,.01,0,.039,.055),(1.581,.006,0,.045,.066),
                (1.616,.016,0,.063,.078),(1.646,.032,0,.081,.08),
                (1.674,.057,0,.108,.082),(1.709,.055,0,.099,.077),
                (1.737,.046,0,.077,.059),(1.754,.043,0,.045,.037),
                (1.76,.042,0,.017,.018)], 16)
    if compact:
        loft(hair, [(1.576,-.057,0,.022,.027),(1.602,-.071,0,.05,.05),
                    (1.64,-.064,0,.052,.057),(1.665,-.053,0,.033,.04),
                    (1.673,-.051,0,.012,.018)])
