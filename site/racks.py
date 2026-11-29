# Regenerates site/racks.svg, from the repository root: python3 site/racks.py
# Isometric data hall: one rack drawn once, repeated in rows.
import math
C, Sn = math.cos(math.pi / 6), 0.5
W, H = 2560, 170
L, D, Z = 22, 30, 52          # rack length along the row, depth, height
def pt(u, v, z):              # u runs up-right along the row, v down-right (depth)
    return ((u + v) * C, (v - u) * Sn - z)
def poly(points, extra=''):
    d = ' '.join(f'{x:.1f},{y:.1f}' for x, y in (pt(*p) for p in points))
    return f'<polygon points="{d}"{extra}/>'
def line(a, b, extra=''):
    (x1, y1), (x2, y2) = pt(*a), pt(*b)
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"{extra}/>'
def rack(led):
    out = [poly([(0, 0, Z), (L, 0, Z), (L, D, Z), (0, D, Z)], ' fill="#262a33"'),
           poly([(0, 0, 0), (0, D, 0), (0, D, Z), (0, 0, Z)], ' fill="#1a1d22"'),
           poly([(0, D, 0), (L, D, 0), (L, D, Z), (0, D, Z)], ' fill="#22252d"'),
           poly([(3, D, 4), (L - 3, D, 4), (L - 3, D, Z - 4), (3, D, Z - 4)], ' fill="none" stroke-opacity=".7"')]
    out += [line((5, D, z), (L - 5, D, z), ' stroke-opacity=".55"') for z in range(9, Z - 6, 6)]
    for z, colour in led:
        x, y = pt(L - 7, D, z)
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.4" fill="{colour}" stroke="none"/>')
    return ''.join(out)
kinds = [[(13, '#b0d235')], [(31, '#c9bdff'), (37, '#c9bdff')], [], [(25, '#b0d235'), (43, '#c9bdff')]]
# Pods of two facing rows, every rack whole, on a floor outline.
N, AISLE, Y0 = 6, 26, 122
uses = []
def place(x0, y0, u, v, n):
    x, y = pt(u, v, 0)
    uses.append(f'<use href="#r{n % len(kinds)}" x="{x + x0:.1f}" y="{y + y0:.1f}"/>')
for p, x0 in enumerate(range(900, W - 200, 228)):
    span = 2 * D + AISLE
    floor = [pt(-5, -5, 0), pt(N * L + 5, -5, 0), pt(N * L + 5, span + 5, 0), pt(-5, span + 5, 0)]
    uses.append('<polygon fill="none" stroke-opacity=".4" stroke-dasharray="3 4" points="'
                + ' '.join(f'{x + x0:.1f},{y + Y0:.1f}' for x, y in floor) + '"/>')
    for row in (0, D + AISLE):                                # back row first
        for i in range(N - 1, -1, -1):                        # far racks first
            place(x0, Y0, i * L, row, i + p + (row > 0))
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMaxYMid slice">'
       '<defs>' + ''.join(f'<g id="r{n}">{rack(led)}</g>' for n, led in enumerate(kinds))
       + f'<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="860" x2="1650" y1="0" y2="0"><stop stop-color="#1c2023"/><stop offset="1" stop-color="#1c2023" stop-opacity="0"/></linearGradient></defs>'
       f'<rect width="{W}" height="{H}" fill="#1c2023"/>'
       '<g stroke="#7855fa" stroke-width="1.3" stroke-linejoin="round">' + ''.join(uses) + '</g>'
       f'<rect width="{W}" height="{H}" fill="url(#fade)"/></svg>\n')
open('site/racks.svg', 'w').write(svg)
print(len(uses), 'racks,', len(svg), 'bytes')
