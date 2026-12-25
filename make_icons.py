"""Draws the Home Screen icons (no dependencies). Run: python make_icons.py"""
import os, struct, zlib
TOP, MID, LOW, SEA = (58, 20, 110), (255, 46, 147), (255, 170, 90), (7, 57, 75)
mix = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def inside(p, poly):
    x, y = p; hit = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: hit = not hit
    return hit

ARROW = [(.5, .24), (.72, .76), (.5, .64), (.28, .76)]
def colour(x, y):
    if inside((x, y), ARROW): return (255, 255, 255)
    if inside((.5 + (x - .5) / 1.18, .52 + (y - .52) / 1.18), ARROW): return (30, 10, 60)
    if y > .7:
        return mix(SEA, (31, 224, 208), .75 if int((y - .7) * 40) % 3 == 0 and abs(x - .5) < .36 - (y - .7) * .6 else 0)
    if (x - .5) ** 2 + (y - .5) ** 2 < .3 ** 2 and not (y > .5 and int((y - .5) * 50) % 3 == 0):
        return mix((255, 236, 150), (255, 120, 90), (y - .2) / .5)
    return mix(TOP, MID, y / .45) if y < .45 else mix(MID, LOW, (y - .45) / .25)

def png(n, path):
    rows = bytearray()
    for j in range(n):
        rows.append(0)
        for i in range(n):
            s = [colour((i + a) / n, (j + b) / n) for a in (.25, .75) for b in (.25, .75)]
            rows += bytes(int(sum(c[k] for c in s) / 4) for k in range(3))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b''))

here = os.path.dirname(os.path.abspath(__file__))
for n in (180, 192, 512): png(n, os.path.join(here, f'icon-{n}.png'))
