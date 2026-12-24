"""Planting for the cutaway. All dimensions are relative to the specified height.

The studio mesh writer applies placement, collection and section transforms.
Each plant is deterministic and contributes a single batch per material.
"""

_garden_materials = None


def _garden_writer(x, y, z, height):
    global _garden_materials
    if _garden_materials is None:
        _garden_materials = (
            mat("Bark · umber", "#655143", rough=.83),
            mat("Bark · silver", "#8A745B", rough=.78),
            mat("Leaf · shaded", "#304A36", rough=.59),
            mat("Leaf · fern", "#496243", rough=.53),
            mat("Leaf · olive", "#687936", rough=.57),
            mat("Leaf · myrtle", "#627F4C", rough=.53),
            mat("Leaf · sage", "#82985C", rough=.52),
            mat("Leaf · shoot", "#A3B36B", rough=.54),
        )
    bins = [([], []) for _ in _garden_materials]

    def add(index, vertices, faces):
        coords, polys = bins[index]
        offset = len(coords)
        coords.extend((x + p[0] * height, y + p[1] * height, z + p[2] * height)
                      for p in vertices)
        polys.extend(tuple(offset + i for i in face) for face in faces)

    def finish():
        for (coords, polys), surface in zip(bins, _garden_materials):
            if polys:
                geo(coords, polys, surface)

    return add, finish


def tree(x, y, z, h, seed=0):
    """Fine branching, wind-pruned canopy. The spread is about 0.8 h."""
    from math import sin, cos, tau
    from mathutils import Vector
    from random import Random

    rng = Random(seed)
    u = rng.uniform
    add, finish = _garden_writer(x, y, z, h)
    up = Vector((0, 0, 1))
    phase = u(0, tau)
    golden = 2.39996322973
    bark = seed % 2

    def direction(a):
        return Vector((cos(a), sin(a), 0))

    wind = direction(phase)
    lateral = up.cross(wind)

    def sweep(path, widths, n):
        # Parallel transport along the stem avoids sudden twists at verticals.
        verts, faces = [], []
        side = lateral
        for k, (centre, radius) in enumerate(zip(path, widths)):
            tangent = (path[min(k+1, len(path)-1)] - path[max(0, k-1)]).normalized()
            normal = tangent.cross(side)
            if normal.length < 1.e-5:
                normal = tangent.cross(wind)
            normal.normalize()
            side = normal.cross(tangent)
            for i in range(n):
                a = tau * i / n
                verts.append(centre + radius * (side*cos(a) + normal*sin(a)))
                if k:
                    f = (k-1) * n + i
                    g = (k-1) * n + (i+1) % n
                    faces.append((f, g, g+n, f+n))
        add(bark, verts, faces)

    def bole(t):
        return (up*t + wind*(.062*t*t + .019*sin(8*t))
                + lateral*(.015*sin(12*t) + .028*t))

    sweep([bole(i/16) for i in range(16)],
          [.019*(1-i/17)**1.3 + (.012 if i == 0 else .001) for i in range(16)], 9)

    # Each terminal has seven alternate leaves. A raised midrib splits the
    # leaf into two planes so the canopy catches narrow highlights in close-up.
    for k in range(10):
        f = k / 9
        a = phase + k*golden + u(-.2, .2)
        out = direction(a)
        side = up.cross(out)
        fork = bole(.30 + .48*f)
        radius = (.248 - .184*f**2) * u(.80, 1.12)
        crown = (out*radius + wind*(.04+.045*f) + lateral*.03
                 + up*(.555 + .323*f + u(-.033, .033)))
        line = [fork.lerp(crown, i/5) + up*.027*sin(i*1.13)
                + side*(.013*sin(i*1.25) + u(-.005, .005)) for i in range(6)]
        line[0] = fork
        sweep(line, [.0095-.004*f, .0075-.003*f, .0058, .004, .003, .0018], 6)
        for j in range(5):
            origin = line[2 + j//2]
            b = a + j*golden
            spray = crown + direction(b)*u(.06, .112) + up*u(-.008, .048)
            joint = origin.lerp(spray, .56) + side*u(-.023, .023) + up*.018
            sweep([origin, joint, spray], [.0036, .0022, .0009], 4)
            shade = rng.choice((3, 4, 5)) + (k >= 8)
            for s in range(7):
                base = joint.lerp(spray, u(.35, 1.0))
                axis = b + s*golden + u(-.4, .4)
                end = spray + (direction(axis)*u(.042, .108)
                               + up*u(-.042, .064) + wind*.016)
                sweep([base, end], [.0012, .00045], 3)
                for m in range(7):
                    p = base.lerp(end, .24 + m*.126)
                    forward = direction(axis + (-1 if m % 2 else 1)*u(.52, 1.95))
                    across = up.cross(forward) + up*u(-.64, .64)
                    length = u(.031, .058)
                    tip = p + length*(forward + up*u(-.45, .66))
                    mid = p.lerp(tip, .46)
                    w = length*u(.186, .284)
                    shade_jitter = rng.choice((-1, 0, 0, 0, 1, 1))
                    color = max(2, min(7, shade + shade_jitter + (m == 6)))
                    add(color, [p, mid-across*w, mid+across*w, tip, mid+up*(w*.32)],
                        [(0, 1, 4), (1, 3, 4), (3, 2, 4), (2, 0, 4)])
    finish()


def shrub(x, y, z, h, seed=0):
    """Seven layered rosettes of arching leaves for the linear planters."""
    from math import sin, cos, tau
    from mathutils import Vector
    from random import Random

    rng = Random(seed)
    u = rng.uniform
    add, finish = _garden_writer(x, y, z, h)
    up = Vector((0, 0, 1))
    phase = u(0, tau)
    for i in range(7):
        b = phase + i*tau/6
        root = Vector((cos(b), sin(b), 0)) * (.28 if i else 0)
        size = u(.51, .76) if i else 1
        for j in range(17):
            a = b + j*2.399963 + u(-.16, .16)
            reach = j/16
            out = Vector((cos(a), sin(a), 0))
            side = up.cross(out) + up*u(-.18, .18)
            width = size*u(.055, .097)
            end = (root + out*size*(.075 + reach*.59)
                   + up*size*(u(.87, 1) - .82*reach**1.8))
            elbow = root.lerp(end, .53) + up*size*(.086 + .24*reach)
            elbow -= out*.065*size
            knee = elbow.lerp(end, .52) + up*size*(.05 + .045*reach)
            color = min(7, rng.choice((3, 4, 5, 6)) + (j < 4) - (j > 13))
            add(color, [root, elbow-side*width, elbow+up*width*.38, elbow+side*width,
                        knee-side*width*.78, knee+up*width*.29, knee+side*width*.78, end],
                [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3),
                 (4, 7, 5), (5, 7, 6)])
    finish()
