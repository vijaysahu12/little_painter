#!/usr/bin/env python3
"""Draws the Indian folk-art colouring pages into content_src/folk/designs.json.

    python3 tools/make_folk.py

Each design is built from closed shapes so that a child can fill every one of them.
The shapes follow the way each tradition is actually drawn: lotus rings and creepers
for Odisha's jhoti, loops around a grid of dots for a Tamil kolam, and so on.
"""
import json, math, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W, H = 400, 300
CX, CY = 200, 150


def f(n):
    return ('%.1f' % n).rstrip('0').rstrip('.')


def pt(cx, cy, r, a):
    return cx + r * math.cos(a), cy + r * math.sin(a)


def path(d, cls=None):
    return '<path%s d="%s"/>' % (' class="%s"' % cls if cls else '', d)


def circle(cx, cy, r, cls=None):
    return '<circle%s cx="%s" cy="%s" r="%s"/>' % (' class="%s"' % cls if cls else '', f(cx), f(cy), f(r))


def petal(cx, cy, r0, r1, a, half, fat=1.55):
    """One petal: it sits on the circle of radius r0 and points out to r1."""
    bx1, by1 = pt(cx, cy, r0, a - half)
    bx2, by2 = pt(cx, cy, r0, a + half)
    tx, ty = pt(cx, cy, r1, a)
    c1x, c1y = pt(cx, cy, (r0 + r1) * .5, a - half * fat)
    c2x, c2y = pt(cx, cy, (r0 + r1) * .5, a + half * fat)
    return 'M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (f(bx1), f(by1), f(c1x), f(c1y), f(tx), f(ty),
                                                   f(c2x), f(c2y), f(bx2), f(by2))


def ring(n, r0, r1, start=0.0, gap=1.0, fat=1.55, cx=CX, cy=CY):
    """A ring of n petals; gap<1 leaves space between them."""
    half = math.pi / n * gap
    return [petal(cx, cy, r0, r1, start + i * 2 * math.pi / n, half, fat) for i in range(n)]


def leafring(n, r, size, start=0.0, cx=CX, cy=CY):
    """Small leaves lying along a circle, the creeper border of a jhoti."""
    out = []
    for i in range(n):
        a = start + i * 2 * math.pi / n
        x, y = pt(cx, cy, r, a)
        ax, ay = math.cos(a + math.pi / 2), math.sin(a + math.pi / 2)
        ox, oy = math.cos(a), math.sin(a)
        out.append('M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (
            f(x - ax * size), f(y - ay * size),
            f(x + ox * size * 1.1), f(y + oy * size * 1.1), f(x + ax * size), f(y + ay * size),
            f(x - ox * size * 1.1), f(y - oy * size * 1.1), f(x - ax * size), f(y - ay * size)))
    return out


def scallops(n, r, bump, start=0.0, cx=CX, cy=CY):
    """A rope of half circles running round the design."""
    out = []
    for i in range(n):
        a0 = start + i * 2 * math.pi / n
        a1 = start + (i + 1) * 2 * math.pi / n
        x0, y0 = pt(cx, cy, r, a0)
        x1, y1 = pt(cx, cy, r, a1)
        mx, my = pt(cx, cy, r + bump, (a0 + a1) / 2)
        out.append('M%s %s Q%s %s %s %s Z' % (f(x0), f(y0), f(mx), f(my), f(x1), f(y1)))
    return out


def diamond(x, y, w, h):
    return 'M%s %s L%s %s L%s %s L%s %s Z' % (f(x), f(y - h), f(x + w), f(y), f(x), f(y + h), f(x - w), f(y))


def tri(x, y, w, h, up=True):
    s = -1 if up else 1
    return 'M%s %s L%s %s L%s %s Z' % (f(x), f(y + s * h), f(x + w), f(y - s * h), f(x - w), f(y - s * h))


def jhoti():
    """Odisha: the rice-paste lotus the women draw at the doorstep in Margasira."""
    s = [circle(CX, CY, 15)]
    s += ring(8, 14, 40, 0, .9)
    s += ring(8, 38, 50, math.pi / 8, .85)
    s += ring(16, 48, 74, 0, .92, 1.5)
    s += [circle(CX, CY, 80, 'xl')]
    s += ring(16, 80, 100, math.pi / 16, .9)
    s += leafring(24, 110, 7.5)
    s += scallops(28, 122, 8)
    s += [circle(CX, CY, 134, 'xl')]
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        x, y = pt(CX, CY, 150, a)
        s += [petal(x, y, 0, 15, a, .85)]
    return s


def alpana():
    """West Bengal: rice paste drawn with the fingertips, a lotus and paddy sheaves."""
    s = [circle(CX, CY, 12)]
    s += ring(6, 11, 34, 0, .95)
    s += ring(12, 32, 58, math.pi / 12, .9)
    s += ring(12, 56, 86, 0, .8, 1.8)
    s += leafring(18, 98, 9)
    for i in range(6):
        a = i * math.pi / 3
        x, y = pt(CX, CY, 118, a)
        s += [petal(x, y, 0, 20, a, .6), circle(x, y, 4)]
    s += scallops(24, 136, 6)
    return s


def kolam():
    """Tamil Nadu: loops drawn around a grid of dots, in one unbroken line."""
    s = []
    step = 44
    for r in range(-2, 3):
        for c in range(-2, 3):
            if abs(r) + abs(c) > 3:
                continue
            s.append(circle(CX + c * step, CY + r * step, 3.4))
    for r in range(-2, 2):
        for c in range(-2, 2):
            if abs(r) + abs(c) > 2:
                continue
            x, y = CX + c * step + step / 2, CY + r * step + step / 2
            s.append(diamond(x, y, 15, 15))
            s.append(diamond(x, y, 7, 7))
    s += ring(8, 92, 118, math.pi / 8, .82)
    s += leafring(16, 128, 7)
    s += scallops(26, 140, 6)
    return s


def rangoli():
    """Maharashtra: a bright festival rangoli of petals and little lamps."""
    s = [circle(CX, CY, 18), circle(CX, CY, 9, 'xl')]
    s += ring(12, 17, 46, 0, .88)
    s += ring(12, 44, 70, math.pi / 12, .8, 1.9)
    s += ring(24, 70, 92, 0, .95, 1.4)
    for i in range(8):
        a = math.pi / 8 + i * math.pi / 4
        x, y = pt(CX, CY, 112, a)
        s += ['M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (f(x - 11), f(y + 6), f(x), f(y + 16), f(x + 11), f(y + 6),
                                                      f(x), f(y - 4), f(x - 11), f(y + 6)),
              petal(x, y - 10, 0, 14, -math.pi / 2, .5)]
    s += scallops(32, 128, 6)
    return s


def mandana():
    """Rajasthan: white geometry on a red clay wall, with a peacock at the centre."""
    s = []
    s.append(diamond(CX, CY, 26, 34))
    s.append(diamond(CX, CY, 13, 18))
    for i in range(8):
        a = i * math.pi / 4
        x, y = pt(CX, CY, 56, a)
        s.append(diamond(x, y, 14, 18))
    for i in range(16):
        a = math.pi / 16 + i * math.pi / 8
        x, y = pt(CX, CY, 92, a)
        s.append(tri(x, y, 11, 13, i % 2 == 0))
    s += scallops(24, 118, 7)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        x, y = pt(CX, CY, 132, a)
        s.append(circle(x, y, 9))
    return s


def aipan():
    """Uttarakhand: white rice paste on red earth, squares turned corner to corner."""
    s = [circle(CX, CY, 13), circle(CX, CY, 6, 'xl')]
    s += ring(8, 13, 42, 0, .82)
    for i in range(8):
        a = math.pi / 8 + i * math.pi / 4
        x, y = pt(CX, CY, 58, a)
        s.append(diamond(x, y, 12, 12))
    s += ring(16, 72, 98, 0, .9, 1.4)
    s += leafring(20, 112, 7)
    s += scallops(22, 126, 7)
    return s


def warli():
    """Maharashtra: the Warli wall painting, dancers round the drummer."""
    s = [circle(CX, CY, 16)]
    s += ring(10, 16, 30, 0, .5, 1.2)
    people = []
    for i in range(10):
        a = i * 2 * math.pi / 10
        x, y = pt(CX, CY, 92, a)
        people += [tri(x, y - 9, 11, 11, True), tri(x, y + 9, 11, 11, False), circle(x, y - 24, 8)]
        people.append(path('M%s %s L%s %s M%s %s L%s %s' % (f(x - 14), f(y - 14), f(x + 14), f(y - 14),
                                                            f(x - 9), f(y + 22), f(x + 9), f(y + 22)), 'xl'))
    s += people
    s += scallops(28, 128, 6)
    return s


def madhubani():
    """Bihar: a Madhubani fish, the sign of good luck, inside a patterned border."""
    s = ['M112 150 Q162 100 248 150 Q162 200 112 150 Z']
    s += ['M248 150 L296 122 L296 178 Z']
    s += [circle(148, 143, 8), circle(148, 143, 3.5, 'xl')]
    for i in range(5):
        x = 166 + i * 17
        hgt = 24 - abs(i - 2) * 3
        s.append('M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (f(x), f(150 - hgt), f(x + 9), f(150),
                                                         f(x), f(150 + hgt), f(x - 9), f(150), f(x), f(150 - hgt)))
    s += ring(16, 114, 138, 0, .86, 1.5)
    s += scallops(30, 146, 5)
    return s


def pookalam():
    """Kerala: the Onam flower carpet, ring upon ring of petals."""
    s = [circle(CX, CY, 16)]
    s += ring(8, 15, 38, 0, .95)
    s += ring(16, 36, 58, math.pi / 16, .95)
    s += ring(16, 56, 80, 0, .95)
    s += ring(24, 78, 102, math.pi / 24, .95)
    s += leafring(28, 114, 8)
    s += scallops(30, 128, 7)
    return s


def muggu():
    """Andhra Pradesh: a muggu, curved loops threaded around a grid of dots."""
    s = []
    step = 40
    for r in range(-2, 3):
        for c in range(-2, 3):
            if abs(r) + abs(c) > 3:
                continue
            s.append(circle(CX + c * step, CY + r * step, 3.4))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        x, y = pt(CX, CY, 56, a)
        s.append(petal(x, y, 0, 34, a, .7))
    s += ring(8, 58, 92, 0, .8, 1.8)
    s += leafring(20, 106, 8)
    s += scallops(24, 122, 7)
    return s


def phulkari():
    """Punjab: the phulkari, flower upon flower stitched in bands."""
    s = []
    for row in range(-2, 3):
        y = CY + row * 46
        for col in range(-3, 4):
            x = CX + col * 46 + (23 if row % 2 else 0)
            if (x - CX) ** 2 / 1.6 + (y - CY) ** 2 > 130 ** 2:
                continue
            s += ring(6, 5, 19, 0, .92, 1.5, x, y)
            s.append(circle(x, y, 5))
    s += scallops(28, 140, 7)
    return s


def gond():
    """Madhya Pradesh: a Gond peacock, its body filled with rows of marks."""
    body = 'M168 206 C140 198 134 164 156 146 C180 128 214 140 220 168 C226 196 198 214 168 206 Z'
    s = [body]
    s += [circle(150, 128, 20)]
    s += ['M140 112 L132 92 L150 98 Z']
    s += ['M136 126 L108 118 L112 134 Z']
    for i in range(7):
        a = -2.5 + i * .36
        x, y = pt(226, 176, 96, a)
        s.append(petal(226, 176, 52, 104, a, .17))
        s.append(circle(x, y, 9))
        s.append(circle(x, y, 4))
    s += ['M172 206 L168 240 L182 240 Z', 'M196 204 L196 240 L210 240 Z']
    s += scallops(26, 138, 6)
    return s


def sohrai():
    """Jharkhand: a Sohrai wall, the tree of life with its birds."""
    s = ['M190 250 L190 150 L210 150 L210 250 Z']
    for side in (-1, 1):
        s += ['M200 186 C%s %s %s %s %s %s' % (f(200 + 30 * side), f(184), f(200 + 48 * side),
                                               f(172), f(200 + 58 * side), f(152))]
        s += [circle(200 + 58 * side, 146, 9)]
    for i in range(5):
        a = math.pi + .5 + i * .52
        x, y = pt(200, 150, 70, a)
        s.append(petal(200, 150, 18, 76, a, .2))
        s.append(circle(x, y, 13))
    s += [circle(200, 70, 26)]
    s += ring(10, 25, 42, 0, .9, 1.4, 200, 70)
    for x, turn in ((112, 1), (288, -1)):
        # a bird beside the tree: body, wing, head, beak, tail and two legs
        s += ['M%s %s C%s %s %s %s %s %s C%s %s %s %s %s %s Z'
              % (f(x - 26 * turn), f(228), f(x - 30 * turn), f(204), f(x - 2 * turn), f(196),
                 f(x + 16 * turn), f(206), f(x + 26 * turn), f(214), f(x + 10 * turn), f(234),
                 f(x - 26 * turn), f(228))]
        s += ['M%s %s C%s %s %s %s %s %s Z'
              % (f(x - 14 * turn), f(216), f(x - 4 * turn), f(204), f(x + 10 * turn), f(208),
                 f(x + 6 * turn), f(222))]
        s += [circle(x + 24 * turn, 196, 11)]
        s += [circle(x + 24 * turn, 196, 4)]
        s += ['M%s %s L%s %s L%s %s Z' % (f(x + 34 * turn), f(193), f(x + 48 * turn), f(197),
                                          f(x + 34 * turn), f(201))]
        s += ['M%s %s L%s %s L%s %s Z' % (f(x - 26 * turn), f(228), f(x - 48 * turn), f(214),
                                          f(x - 44 * turn), f(234))]
        for leg in (-8, 6):
            s += ['M%s %s L%s %s' % (f(x + leg * turn), f(232), f(x + leg * turn), f(248))]
    s += scallops(26, 138, 6)
    return s


def sathiya():
    """Gujarat: a sathiya at the doorstep at Diwali, lamps around a flower."""
    s = [circle(CX, CY, 14)]
    s += ring(8, 13, 46, 0, .9)
    s += ring(8, 44, 70, math.pi / 8, .85)
    for i in range(8):
        a = i * math.pi / 4
        x, y = pt(CX, CY, 98, a)
        s.append('M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (f(x - 15), f(y + 6), f(x), f(y + 18), f(x + 15), f(y + 6),
                                                         f(x), f(y - 2), f(x - 15), f(y + 6)))
        s.append(petal(x, y - 8, 0, 16, -math.pi / 2, .45))
    s += leafring(24, 120, 7)
    s += scallops(28, 134, 6)
    return s


# the colours each tradition really uses
PALETTES = {
    'odisha-jhoti': [['#ffffff', 'Rice white'], ['#b5502a', 'Earth red'], ['#e5383b', 'Red'],
                     ['#fdd835', 'Turmeric yellow']],
    'bengal-alpana': [['#ffffff', 'Rice white'], ['#b5502a', 'Earth red'], ['#fb8c00', 'Orange']],
    'tamil-kolam': [['#ffffff', 'Rice white'], ['#e5383b', 'Kumkum red'], ['#fdd835', 'Yellow'],
                    ['#8e24aa', 'Purple']],
    'maharashtra-rangoli': [['#e5383b', 'Red'], ['#fdd835', 'Yellow'], ['#1e88e5', 'Blue'],
                            ['#2e9e48', 'Green'], ['#8e24aa', 'Purple'], ['#fb8c00', 'Orange']],
    'rajasthan-mandana': [['#ffffff', 'Chalk white'], ['#b5502a', 'Clay red'], ['#8d5a3b', 'Brown']],
    'uttarakhand-aipan': [['#ffffff', 'Rice white'], ['#c62828', 'Geru red'], ['#fdd835', 'Yellow']],
    'maharashtra-warli': [['#ffffff', 'Rice white'], ['#8d5a3b', 'Mud brown'], ['#b5502a', 'Earth red']],
    'bihar-madhubani': [['#e5383b', 'Red'], ['#fdd835', 'Yellow'], ['#1e88e5', 'Blue'],
                        ['#2e9e48', 'Green'], ['#3a2a20', 'Black']],
    'kerala-pookalam': [['#fdd835', 'Marigold yellow'], ['#fb8c00', 'Marigold orange'],
                        ['#e5383b', 'Red'], ['#8e24aa', 'Purple'], ['#2e9e48', 'Leaf green']],
    'andhra-muggu': [['#ffffff', 'Rice white'], ['#e5383b', 'Kumkum red'], ['#fdd835', 'Yellow']],
    'punjab-phulkari': [['#fb8c00', 'Orange'], ['#e5383b', 'Red'], ['#fdd835', 'Golden'],
                        ['#f06292', 'Pink'], ['#8e24aa', 'Purple']],
    'mp-gond': [['#1e88e5', 'Peacock blue'], ['#2e9e48', 'Green'], ['#fdd835', 'Yellow'],
                ['#c62828', 'Deep red'], ['#3a2a20', 'Black']],
    'jharkhand-sohrai': [['#ffffff', 'Clay white'], ['#b5502a', 'Earth red'], ['#3a2a20', 'Soot black'],
                         ['#f9a825', 'Ochre']],
    'gujarat-sathiya': [['#e5383b', 'Red'], ['#fdd835', 'Yellow'], ['#fb8c00', 'Lamp orange'],
                        ['#2e9e48', 'Green'], ['#ffffff', 'White']],
}

DESIGNS = [
    ('odisha-jhoti', 'Odisha', 'Jhoti Chita', jhoti),
    ('bengal-alpana', 'West Bengal', 'Alpana', alpana),
    ('tamil-kolam', 'Tamil Nadu', 'Kolam', kolam),
    ('maharashtra-rangoli', 'Maharashtra', 'Rangoli', rangoli),
    ('rajasthan-mandana', 'Rajasthan', 'Mandana', mandana),
    ('uttarakhand-aipan', 'Uttarakhand', 'Aipan', aipan),
    ('maharashtra-warli', 'Maharashtra', 'Warli', warli),
    ('bihar-madhubani', 'Bihar', 'Madhubani', madhubani),
    ('kerala-pookalam', 'Kerala', 'Pookalam', pookalam),
    ('andhra-muggu', 'Andhra Pradesh', 'Muggu', muggu),
    ('punjab-phulkari', 'Punjab', 'Phulkari', phulkari),
    ('mp-gond', 'Madhya Pradesh', 'Gond', gond),
    ('jharkhand-sohrai', 'Jharkhand', 'Sohrai', sohrai),
    ('gujarat-sathiya', 'Gujarat', 'Sathiya', sathiya),
]


def main():
    out = []
    for pid, state, name, fn in DESIGNS:
        shapes = fn()
        art = ''.join(x if x.startswith('<') else path(x) for x in shapes)
        out.append({'id': pid, 'cat': 'india', 'state': state, 'name': name,
                    'say': name + ' from ' + state, 'art': art, 'palette': PALETTES.get(pid, [])})
        print('%-22s %s, %d shapes' % (pid, state, sum(1 for x in shapes if 'class="xl"' not in str(x))))
    d = os.path.join(ROOT, 'content_src', 'folk')
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'designs.json'), 'w', encoding='utf-8') as fh:
        fh.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in out) + '\n]\n')
    print('wrote', len(out), 'designs')


if __name__ == '__main__':
    main()
