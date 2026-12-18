#!/usr/bin/env python3
"""Draws the detailed colouring pages into content_src/art/pictures.json.

    python3 tools/make_art.py

Each picture keeps a true-to-life outline and is then filled with pattern work the
way a colouring book does it, so there are dozens of shapes to colour instead of five.
The outline is drawn again on top as a line, so it stays crisp over the pattern.
"""
import json, math, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def f(n):
    return ('%.1f' % n).rstrip('0').rstrip('.')


def P(d):
    return '<path d="%s"/>' % d


def L(d):
    return '<path class="xl" d="%s"/>' % d


def C(x, y, r):
    return '<circle cx="%s" cy="%s" r="%s"/>' % (f(x), f(y), f(r))


def E(x, y, rx, ry, rot=0):
    t = ' transform="rotate(%s %s %s)"' % (f(rot), f(x), f(y)) if rot else ''
    return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s"%s/>' % (f(x), f(y), f(rx), f(ry), t)


def dot(x, y, r):
    return '<circle class="xf" cx="%s" cy="%s" r="%s"/>' % (f(x), f(y), f(r))


_n = [0]


def wrap(items):
    """The shape helpers return path data; this turns any of it into real shapes."""
    return [x if x.startswith('<') else P(x) for x in items]


def clip(shape, inside):
    """Everything in `inside` is cut to the outline of `shape`."""
    _n[0] += 1
    name = 'lpC%d' % _n[0]
    return ('<defs class="xl"><clipPath class="xl" id="%s"><path class="xl" d="%s"/></clipPath></defs>'
            '<g clip-path="url(#%s)">%s</g>' % (name, shape, name, ''.join(wrap(inside))))


def scallops(x0, y0, x1, y1, step, rise):
    """Rows of overlapping half circles filling a box: feathers, fur, petals."""
    out = []
    y, r = y0, 0
    while y <= y1:
        off = (step / 2) if r % 2 else 0
        x = x0 - step
        while x < x1 + step:
            out.append('M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (
                f(x + off), f(y), f(x + off + step * .5), f(y - rise), f(x + off + step), f(y),
                f(x + off + step * .5), f(y + rise * .35), f(x + off), f(y)))
            x += step
        y += rise * .82
        r += 1
    return out


def leafrow(x0, y0, x1, step, size, tilt=0.0):
    """A row of pointed leaves, used for husks, scales and tail feathers."""
    out = []
    x = x0
    while x <= x1:
        a = -math.pi / 2 + tilt
        tx, ty = x + math.cos(a) * size * 2, y0 + math.sin(a) * size * 2
        out.append('M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (
            f(x - size * .62), f(y0), f(x - size * .5), f(ty + size * .5), f(tx), f(ty),
            f(x + size * .5), f(ty + size * .5), f(x + size * .62), f(y0)))
        x += step
    return out


def lattice(x0, y0, x1, y1, step):
    """A diamond grid, the skin of a pineapple or the scales of a fish."""
    out = []
    y = y0
    row = 0
    while y <= y1:
        x = x0 + (step / 2 if row % 2 else 0)
        while x <= x1:
            out.append('M%s %s L%s %s L%s %s L%s %s Z' % (
                f(x), f(y - step * .55), f(x + step * .52), f(y), f(x), f(y + step * .55), f(x - step * .52), f(y)))
            x += step
        y += step * .82
        row += 1
    return out


def band(x0, y0, x1, y1, n, horizontal=True):
    """A shape cut into n stripes, for a melon, a tail or a trunk."""
    out = []
    for i in range(n):
        if horizontal:
            a = y0 + (y1 - y0) * i / n
            b = y0 + (y1 - y0) * (i + 1) / n
            out.append('M%s %s L%s %s L%s %s L%s %s Z' % (f(x0), f(a), f(x1), f(a), f(x1), f(b), f(x0), f(b)))
        else:
            a = x0 + (x1 - x0) * i / n
            b = x0 + (x1 - x0) * (i + 1) / n
            out.append('M%s %s L%s %s L%s %s L%s %s Z' % (f(a), f(y0), f(b), f(y0), f(b), f(y1), f(a), f(y1)))
    return out


def rays(cx, cy, r0, r1, n, half, start=0.0):
    """Petals or feathers thrown out from a point."""
    out = []
    for i in range(n):
        a = start + i * 2 * math.pi / n
        b1 = (cx + r0 * math.cos(a - half), cy + r0 * math.sin(a - half))
        b2 = (cx + r0 * math.cos(a + half), cy + r0 * math.sin(a + half))
        tip = (cx + r1 * math.cos(a), cy + r1 * math.sin(a))
        c1 = (cx + (r0 + r1) * .5 * math.cos(a - half * 1.5), cy + (r0 + r1) * .5 * math.sin(a - half * 1.5))
        c2 = (cx + (r0 + r1) * .5 * math.cos(a + half * 1.5), cy + (r0 + r1) * .5 * math.sin(a + half * 1.5))
        out.append('M%s %s Q%s %s %s %s Q%s %s %s %s Z' % (
            f(b1[0]), f(b1[1]), f(c1[0]), f(c1[1]), f(tip[0]), f(tip[1]),
            f(c2[0]), f(c2[1]), f(b2[0]), f(b2[1])))
    return out


def crescent(cx, cy, R, r, a0, a1, steps=26):
    """A thick curved band: the body of a banana, a moon, a slice of melon."""
    pts = []
    for i in range(steps + 1):
        a = math.radians(a0 + (a1 - a0) * i / steps)
        pts.append('%s %s' % (f(cx + R * math.cos(a)), f(cy + R * math.sin(a))))
    for i in range(steps + 1):
        a = math.radians(a1 + (a0 - a1) * i / steps)
        pts.append('%s %s' % (f(cx + r * math.cos(a)), f(cy + r * math.sin(a))))
    return 'M' + ' L'.join(pts) + ' Z'


def eye(x, y, r):
    return [C(x, y, r), C(x, y, r * .52), dot(x + r * .18, y - r * .16, r * .2)]


GROUND = '<ellipse class="s" cx="200" cy="268" rx="150" ry="18"/>'


# ---------------------------------------------------------------- fruits
APPLE = 'M200 92 C168 60 104 72 96 140 C88 212 148 258 200 240 C252 258 312 212 304 140 C296 72 232 60 200 92 Z'
def apple():
    s = [GROUND, P(APPLE)]
    s += [clip(APPLE, rays(200, 166, 12, 86, 8, .3) + [C(200, 166, 16)] + scallops(88, 104, 314, 246, 54, 32))]
    s += [P('M194 96 C192 70 198 50 210 36 L224 44 C212 58 208 74 208 96 Z')]
    s += [P('M216 58 C244 24 284 28 298 40 C280 74 240 78 216 58 Z')]
    s += [L('M226 56 Q258 44 288 42'), L('M240 52 l8 -12'), L('M256 47 l9 -11'), L('M272 44 l8 -10')]
    s += [L('M122 136 Q114 170 128 200')]
    return s


MELON = 'M60 150 A140 140 0 0 0 340 150 Z'
def watermelon():
    s = [GROUND, P(MELON)]
    inner = 'M78 150 A122 122 0 0 0 322 150 Z'
    s += [P(inner)]
    s += [clip(inner, rays(200, 150, 0, 124, 7, .17, math.pi / 14))]
    for i, (x, y) in enumerate([(130, 196), (170, 220), (212, 224), (252, 206), (288, 176), (150, 172), (200, 190), (250, 170)]):
        s += ['<path class="xf" d="M%s %s Q%s %s %s %s Q%s %s %s %s Z"/>' % (
            f(x), f(y - 9), f(x + 6), f(y), f(x), f(y + 9), f(x - 6), f(y), f(x), f(y - 9))]
    s += [L('M60 150 L340 150')]
    return s


PINE = 'M200 60 C150 60 124 108 124 160 C124 220 158 250 200 250 C242 250 276 220 276 160 C276 108 250 60 200 60 Z'
def pineapple():
    s = [GROUND, P(PINE)]
    s += [clip(PINE, lattice(118, 84, 288, 250, 40))]
    s += leafrow(156, 70, 244, 30, 18, -0.5)
    s += leafrow(144, 60, 256, 36, 22, 0)
    s += leafrow(166, 46, 234, 32, 19, 0.5)
    return s


MANGO = 'M112 196 C100 134 166 88 232 100 C294 112 318 164 292 208 C266 252 180 264 138 238 C122 228 116 212 112 196 Z'
def mango():
    s = [GROUND, P(MANGO)]
    s += [clip(MANGO, scallops(92, 110, 322, 260, 56, 34))]
    s += [P('M226 102 L230 72 L244 74 L240 104 Z')]
    s += [P('M240 74 C266 46 300 50 312 62 C296 90 262 94 240 74 Z')]
    s += [L('M250 72 Q278 62 304 60')]
    return s


BANANA = crescent(206, 36, 186, 128, 152, 34)
def banana():
    s = [GROUND, P(BANANA)]
    s += [clip(BANANA, band(44, 40, 380, 260, 7, False))]
    s += [P('M52 116 C34 102 40 76 62 72 C80 70 90 84 86 100 Z')]
    s += [P('M338 126 C358 114 378 126 374 144 C370 160 348 160 340 146 Z')]
    return s


STRAW = 'M200 78 C132 78 104 120 104 158 C104 212 156 252 200 252 C244 252 296 212 296 158 C296 120 268 78 200 78 Z'
def strawberry():
    s = [GROUND, P(STRAW)]
    seeds = []
    for r in range(7):
        y = 100 + r * 21
        n = 7 - abs(r - 2)
        for i in range(n):
            x = 200 + (i - (n - 1) / 2) * 25 + (12 if r % 2 else 0)
            seeds.append(E(x, y, 4.6, 6.6, 12))
    s += [clip(STRAW, seeds)]
    s += rays(200, 80, 8, 48, 6, .3, math.pi)
    s += [C(200, 74, 11), P('M196 72 L198 40 L208 40 L206 72 Z')]
    return s


GRAPE = 'M200 60 C150 60 120 100 120 150 C120 215 160 252 200 252 C240 252 280 215 280 150 C280 100 250 60 200 60 Z'
def grapes():
    s = [GROUND]
    rows = [(1, 92), (2, 120), (3, 150), (4, 180), (3, 212), (2, 240)]
    for n, y in rows:
        for i in range(n):
            s.append(C(200 + (i - (n - 1) / 2) * 44, y, 23))
    s += [P('M196 84 L198 48 L210 48 L208 84 Z')]
    s += [P('M206 56 C236 24 276 30 290 44 C270 76 230 78 206 56 Z')]
    s += [L('M216 54 Q250 42 280 44')]
    return s


CHERRY = 'M0 0'
def cherry():
    s = [GROUND]
    for cx, cy in ((146, 196), (258, 206)):
        s += [C(cx, cy, 46)]
        s += [clip(C(cx, cy, 46).replace('<circle', '<path').replace('/>', '/>') if False else
                   'M%s %s a46 46 0 1 0 92 0 a46 46 0 1 0 -92 0' % (f(cx - 46), f(cy)),
                   rays(cx, cy, 6, 44, 6, .3))]
    s += [L('M146 150 C156 100 190 72 212 64'), L('M258 160 C250 110 226 78 212 64')]
    s += [P('M206 46 C226 22 258 26 268 38 C252 62 222 64 206 46 Z')]
    return s


# ---------------------------------------------------------------- animals and birds
CATB = 'M200 128 C140 128 112 170 112 206 C112 244 150 258 200 258 C250 258 288 244 288 206 C288 170 260 128 200 128 Z'
CATH = 'M200 56 C150 56 128 92 128 124 C128 160 160 180 200 180 C240 180 272 160 272 124 C272 92 250 56 200 56 Z'
def cat():
    s = [GROUND]
    s += [P('M300 240 C340 232 348 190 326 164 C318 186 306 200 288 208 Z')]
    s += [clip('M300 240 C340 232 348 190 326 164 C318 186 306 200 288 208 Z', band(286, 160, 350, 244, 4, False))]
    s += [P(CATB)]
    s += [clip(CATB, scallops(98, 146, 302, 262, 52, 32))]
    s += [P('M136 78 L150 36 L186 66 Z'), P('M264 78 L250 36 L214 66 Z')]
    s += [P('M148 74 L156 50 L174 68 Z'), P('M252 74 L244 50 L226 68 Z')]
    s += [P(CATH)]
    s += [clip(CATH, scallops(118, 78, 284, 186, 48, 30))]
    s += eye(172, 116, 15) + eye(228, 116, 15)
    s += [P('M200 136 L190 148 L210 148 Z')]
    s += [L('M200 148 L200 158 M200 158 Q188 168 178 160 M200 158 Q212 168 222 160')]
    s += [L('M120 128 L68 118 M120 140 L66 140 M120 152 L70 162'),
          L('M280 128 L332 118 M280 140 L334 140 M280 152 L330 162')]
    for x in (168, 200, 232):
        s += [E(x, 254, 13, 9)]
    return s


ELEB = 'M126 140 C92 140 72 178 72 210 C72 244 112 258 176 258 C240 258 276 244 276 210 C276 176 252 140 214 140 Z'
EHEAD = 'M246 96 C204 96 180 128 180 166 C180 206 210 230 250 230 C292 230 318 202 318 162 C318 122 288 96 246 96 Z'
def elephant():
    s = [GROUND, P(ELEB)]
    s += [clip(ELEB, scallops(66, 158, 282, 262, 52, 32))]
    s += [P(EHEAD)]
    s += [clip(EHEAD, scallops(176, 104, 322, 232, 48, 30))]
    EAR = 'M190 120 C152 102 116 116 112 156 C108 198 144 220 182 206 Z'
    s += [P(EAR)]
    s += [clip(EAR, rays(148, 160, 8, 58, 6, .28))]
    TRUNK = 'M270 222 C262 250 268 278 288 286 C308 278 312 248 300 220 Z'
    s += [P(TRUNK)]
    s += [clip(TRUNK, band(258, 220, 316, 290, 4))]
    s += [P('M308 150 C330 146 342 162 334 180 C324 198 302 194 298 176 Z')]
    s += eye(262, 146, 12)
    s += [P('M240 228 L234 258 L252 258 Z')]
    for x in (108, 150, 192):
        s += [E(x, 254, 14, 10)]
    return s


DOGB = 'M126 156 C102 156 90 186 90 214 C90 244 124 258 180 258 C238 258 272 244 272 214 C272 186 252 156 220 156 Z'
DOGH = 'M186 70 C148 70 126 102 126 136 C126 172 154 192 188 192 C224 192 252 170 252 134 C252 100 226 70 186 70 Z'
def dog():
    s = [GROUND]
    s += [P('M272 212 C312 202 322 164 302 142 C296 166 286 182 266 190 Z')]
    s += [P(DOGB)]
    s += [clip(DOGB, scallops(84, 170, 278, 262, 52, 32))]
    EARL = 'M126 96 C92 92 74 128 86 168 C96 200 124 204 134 178 Z'
    EARR = 'M250 96 C284 92 302 128 290 168 C280 200 252 204 242 178 Z'
    for e in (EARL, EARR):
        s += [P(e)]
        s += [clip(e, band(70, 90, 306, 206, 4))]
    s += [P(DOGH)]
    s += [clip(DOGH, scallops(124, 74, 254, 130, 46, 28))]
    s += eye(166, 124, 14) + eye(214, 124, 14)
    s += [P('M190 148 C166 148 154 164 156 178 C158 192 176 198 190 198 C204 198 222 192 224 178 C226 164 214 148 190 148 Z')]
    s += [E(190, 160, 15, 11), C(190, 160, 5)]
    s += [L('M190 172 L190 182 M190 182 Q178 192 168 184 M190 182 Q202 192 212 184')]
    for x in (124, 164, 206):
        s += [E(x, 254, 14, 10)]
    return s


PARB = 'M204 104 C156 104 126 148 126 194 C126 234 160 256 204 256 C248 256 280 234 280 194 C280 148 252 104 204 104 Z'
PWING = 'M200 134 C166 136 148 176 160 212 C172 242 212 248 230 220 C248 192 234 132 200 134 Z'
def parrot():
    s = [GROUND]
    TAIL = 'M262 218 C306 238 342 220 352 180 C316 202 286 206 258 194 Z'
    s += [P(TAIL)]
    s += [clip(TAIL, leafrow(264, 222, 348, 30, 20, .5))]
    s += [P(PARB)]
    s += [clip(PARB, scallops(120, 118, 286, 258, 50, 32))]
    s += [P(PWING)]
    s += [clip(PWING, leafrow(158, 150, 226, 28, 18, 0))]
    HEAD = 'M176 62 C140 62 120 92 130 122 C142 152 188 154 202 126 C216 98 206 62 176 62 Z'
    s += [P(HEAD)]
    s += [P('M178 36 C190 18 212 18 216 32 C206 44 192 52 182 58 Z')]
    s += eye(172, 96, 13)
    s += [P('M128 104 C104 100 94 120 106 136 C118 152 142 146 146 128 Z')]
    s += [L('M110 122 Q126 128 142 124')]
    for x in (188, 222):
        s += [E(x, 254, 12, 9)]
    return s


OWLB = 'M200 86 C144 86 112 134 112 186 C112 232 150 258 200 258 C250 258 288 232 288 186 C288 134 256 86 200 86 Z'
def owl():
    s = [GROUND, P(OWLB)]
    s += [clip(OWLB, scallops(102, 134, 298, 262, 52, 32))]
    s += [P('M120 150 C100 180 104 220 124 244 C142 226 146 192 140 160 Z')]
    s += [P('M280 150 C300 180 296 220 276 244 C258 226 254 192 260 160 Z')]
    s += [C(168, 134, 34), C(232, 134, 34)]
    s += eye(168, 134, 19) + eye(232, 134, 19)
    s += [P('M200 148 L188 166 L200 176 L212 166 Z')]
    s += [P('M128 92 L150 56 L172 86 Z'), P('M272 92 L250 56 L228 86 Z')]
    for x in (174, 226):
        s += [E(x, 254, 13, 9)]
    return s


BUTT = 'M0 0'
def butterfly():
    s = []
    wings = ['M196 150 C150 86 86 80 68 118 C50 158 104 198 190 178 Z',
             'M204 150 C250 86 314 80 332 118 C350 158 296 198 210 178 Z',
             'M194 156 C156 196 148 246 184 256 C208 262 200 206 198 176 Z',
             'M206 156 C244 196 252 246 216 256 C192 262 200 206 202 176 Z']
    for w in wings:
        s += [P(w)]
        s += [clip(w, rays(200, 150, 30, 130, 8, .18))]
    s += [E(200, 170, 12, 52), C(200, 104, 17)]
    s += [L('M192 92 C182 64 166 52 150 48'), L('M208 92 C218 64 234 52 250 48')]
    s += [C(150, 46, 7), C(250, 46, 7)]
    return s


# the colours each thing really has, offered as a hint before a child starts
PALETTES = {
    'apple': [['#e5383b', 'Apple red'], ['#c62828', 'Deep red'], ['#fdd835', 'Sunny yellow'],
              ['#43a047', 'Leaf green'], ['#8d5a3b', 'Stalk brown']],
    'banana': [['#fdd835', 'Banana yellow'], ['#f9a825', 'Ripe yellow'], ['#8d5a3b', 'Stalk brown'],
               ['#43a047', 'Raw green']],
    'mango': [['#fb8c00', 'Mango orange'], ['#fdd835', 'Golden'], ['#e5383b', 'Blushed red'],
              ['#43a047', 'Leaf green']],
    'strawberry': [['#e5383b', 'Berry red'], ['#f06292', 'Pink'], ['#fdd835', 'Seed yellow'],
                   ['#2e9e48', 'Leaf green']],
    'watermelon': [['#e5383b', 'Melon red'], ['#f06292', 'Pink'], ['#2e9e48', 'Rind green'],
                   ['#9ccc65', 'Pale green'], ['#3a2a20', 'Seed black']],
    'grapes': [['#8e24aa', 'Grape purple'], ['#b39ddb', 'Light purple'], ['#43a047', 'Leaf green'],
               ['#8d5a3b', 'Stem brown']],
    'cherry': [['#c62828', 'Cherry red'], ['#e5383b', 'Bright red'], ['#2e9e48', 'Stem green']],
    'pineapple': [['#f9a825', 'Golden yellow'], ['#fb8c00', 'Orange'], ['#8d5a3b', 'Brown'],
                  ['#2e9e48', 'Crown green']],
    'cat': [['#fb8c00', 'Ginger'], ['#f5c98a', 'Cream'], ['#9e9e9e', 'Grey'], ['#3a2a20', 'Black'],
            ['#f06292', 'Nose pink']],
    'dog': [['#8d5a3b', 'Brown'], ['#d7a86e', 'Light brown'], ['#f5f0e6', 'Cream'], ['#3a2a20', 'Black']],
    'elephant': [['#9e9e9e', 'Elephant grey'], ['#cfcfcf', 'Light grey'], ['#f06292', 'Ear pink'],
                 ['#fff8e1', 'Tusk white']],
    'butterfly': [['#fb8c00', 'Orange'], ['#8e24aa', 'Purple'], ['#1e88e5', 'Blue'],
                  ['#fdd835', 'Yellow'], ['#3a2a20', 'Black']],
    'parrot': [['#2e9e48', 'Parrot green'], ['#9ccc65', 'Light green'], ['#e5383b', 'Beak red'],
               ['#fdd835', 'Yellow'], ['#1e88e5', 'Blue']],
    'owl': [['#8d5a3b', 'Brown'], ['#d7a86e', 'Light brown'], ['#f9a825', 'Eye yellow'],
            ['#f5f0e6', 'Cream']],
}

PICTURES = [
    ('apple', 'fruits', 'Apple', apple),
    ('banana', 'fruits', 'Banana', banana),
    ('mango', 'fruits', 'Mango', mango),
    ('strawberry', 'fruits', 'Strawberry', strawberry),
    ('watermelon', 'fruits', 'Watermelon', watermelon),
    ('grapes', 'fruits', 'Grapes', grapes),
    ('cherry', 'fruits', 'Cherry', cherry),
    ('pineapple', 'fruits', 'Pineapple', pineapple),
    ('cat', 'animals', 'Cat', cat),
    ('dog', 'animals', 'Dog', dog),
    ('elephant', 'animals', 'Elephant', elephant),
    ('butterfly', 'animals', 'Butterfly', butterfly),
    ('parrot', 'birds', 'Parrot', parrot),
    ('owl', 'birds', 'Owl', owl),
]


def main():
    out = []
    for pid, cat, name, fn in PICTURES:
        shapes = wrap(fn())
        art = ''.join(shapes)
        n = art.count('<path d=') + art.count('<circle cx') + art.count('<ellipse cx')
        out.append({'id': pid + '-d', 'cat': cat, 'name': name, 'replaces': pid, 'art': art,
                    'palette': PALETTES.get(pid, [])})
        print('%-12s %-8s %3d shapes to colour' % (pid, cat, n))
    d = os.path.join(ROOT, 'content_src', 'art')
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'pictures.json'), 'w', encoding='utf-8') as fh:
        fh.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in out) + '\n]\n')
    print('wrote', len(out), 'pictures')


if __name__ == '__main__':
    main()
