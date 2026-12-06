"""Room builder: frame with doors + painting helpers."""
DOORS = {'low': (11, 14), 'high': (3, 6), 'mid': (7, 10), 'tall': (3, 14), 'bridge': (9, 12)}
class Room:
    def __init__(s, id, zone, x, y, w=1, h=1, name=None, top=(), bottom=(), left=(), right=(), sky=False, **kw):
        s.d = dict(id=id, zone=zone, x=x, y=y, w=w, h=h, **kw)
        if name: s.d['name'] = name
        s.W = w*30; s.H = h*17
        s.g = [['#']*s.W for _ in range(s.H)]
        s.ents = []
        for y in range(1, s.H-2):
            for x in range(1, s.W-1): s.g[y][x] = '.'
        if sky:
            for x in range(1, s.W-1): s.g[0][x] = '.'
        for c in top: s.vdoor(c, 0)
        for c in bottom:
            s.vdoor(c, s.H-1); s.vdoor(c, s.H-2)
        for spec in left: s.hdoor(spec, 0)
        for spec in right: s.hdoor(spec, s.W-1)
    def vdoor(s, c, y, x0=13, w=4):
        for x in range(c*30+x0, c*30+x0+w): s.g[y][x] = '.'
    def hdoor(s, spec, x):
        if isinstance(spec, int): spec = (spec, 'low')
        c, kind = spec
        rows = DOORS[kind] if isinstance(kind, str) else kind
        for y in range(c*17+rows[0], c*17+rows[1]+1): s.g[y][x] = '.'
    def fill(s, x0, y0, x1, y1, ch='#'):
        for y in range(y0, y1+1):
            for x in range(x0, x1+1): s.g[y][x] = ch
    def stair(s, cx, pts):
        s.plat(cx*30+13, 1, 4)
        for (x, y, w) in pts: s.plat(x, y, w)
    def plat(s, x, y, w, ch='='):
        for i in range(w): s.g[y][x+i] = ch
    def put(s, x, y, ch):
        s.g[y][x] = ch
    def ent(s, type, x, y, **kw):
        s.ents.append(dict(type=type, x=x, y=y, **kw))
    def done(s):
        s.d['rows'] = [''.join(r) for r in s.g]
        if s.ents: s.d['ents'] = s.ents
        return s.d
