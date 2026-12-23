"""Draw the header at one logical pixel per two CSS pixels. Requires Pillow."""
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageColor

OUT = Path(__file__).resolve().parent.parent / 'public'
random.seed(21)
width, height = 600, 108
sky = Image.new('RGB', (width, height))
d = ImageDraw.Draw(sky)
choice = random.choice
ri = random.randint


def blend(a, b, gap):
    return tuple(round(i + (j - i) * gap) for i, j in zip(ImageColor.getrgb(a), ImageColor.getrgb(b)))


def rect(x0, y0, x1, y1, color):
    d.rectangle((x0, y0, x1, y1), color)


def poly(points, color):
    d.polygon(points, color)


def star(x, y, size, color='#ffffff'):
    d.line((x - size, y, x + size, y), color)
    d.line((x, y - size - 1, x, y + size + 1), color)
    if size > 2:
        rect(x - 1, y - 1, x + 1, y + 1, color)


def cloud(x, base, n, size, colors):
    # Draw stepped cloud banks with a highlight and two coloured undersides.
    m = Image.new('L', sky.size)
    mask = ImageDraw.Draw(m)
    for _ in range(n):
        cx = x + ri(-size * 2, size * 2)
        r = ri(max(1, size // 4), size)
        cy = base - int(r * .42)
        mask.ellipse((cx - r, cy - r, cx + r, cy + r), 255)
    mask.rectangle((x - size * 2 - 6, base - 3, x + size * 2 + 6, base + 3), 255)
    mask.rectangle((0, base + 1, width, height), 0)
    for offset, c in zip([0, 3, 8], colors):
        sky.paste(c, (0, 0, width, height), m)
        m = m.transform(sky.size, Image.Transform.AFFINE, (1, 0, 3, 0, 1, -offset - 3))
        ImageDraw.Draw(m).rectangle((0, base + 1, width, height), 0)
    for i in range(5):
        sx = x + ri(-3 * size, 3 * size)
        sy = base + ri(0, 3)
        rect(sx, sy, sx + ri(4, 15), sy, colors[0])


for y in range(86):
    d.line((0, y, width, y), blend('#a8aeff', '#ffddf0', y / 85))
for i in range(110):
    x, y = ri(204, 600), ri(0, 78)
    rect(x, y, x + ri(0, 1), y, choice(['#d6d7ff', '#ebdafe', '#fbeafd']))
for (x, y, r) in [(261, 55, 11), (344, 32, 10), (554, 20, 11), (496, 46, 7),
                  (614, 45, 14), (293, 68, 7), (203, 27, 7), (402, 49, 4)]:
    cloud(x, y, 9, r, ['#fff1fd', '#eee0ff', '#e9d8ff'])
for (x, y, r) in [(227, 84, 14), (322, 80, 13), (383, 77, 9), (513, 81, 19), (593, 73, 16)]:
    cloud(x, y, 10, r, ['#fffafa', '#ffe6f0', '#f3dafd'])

# Island skyline and lighthouse
for x, y, scale, c in [(225, 85, 9, '#c2b4fb'), (250, 87, 12, '#aea4f7'),
                        (536, 80, 8, '#bbaafa'), (291, 84, 7, '#b2a0f3'),
                        (563, 85, 16, '#9892ec'), (335, 83, 5, '#beb4ff')]:
    poly([(x-2*scale, y), (x-scale, y-scale//2), (x, y-scale), (x+scale, y-5), (x+2*scale, y)], c)
    for i in range(20):
        xx = ri(x - scale, x + scale)
        yy = ri(y - scale, y - scale//2)
        rect(xx, yy, xx+ri(2, 5), y, c)
for x in [274, 285, 292, 550, 557, 561, 566, 589, 596]:
    y = ri(68, 79)
    rect(x, y-4, x+5, 85, '#9b90e9')
    rect(x+4, y-3, x+6, 85, '#847de0')
    poly([(x-1, y-4), (x+2, y-7), (x+7, y-4)], '#7460ca')
    rect(x+1, y-2, x+2, y-1, '#fff1b2')
for x in [572]:
    rect(x+2, 43, x+2, 56, '#634bad')
    rect(x+3, 44, x+8, 46, '#ff7b9a')
    poly([(x-2, 60), (x+6, 60), (x+10, 82), (x-5, 82)], '#5642aa')
    poly([(x-1, 61), (x+5, 61), (x+8, 79), (x-3, 79)], '#f9f4ff')
    rect(x-2, 66, x+6, 69, '#ff8eaa')
    rect(x-3, 75, x+7, 78, '#ff8eaa')
    rect(x+1, 71, x+2, 73, '#654561')
    rect(x-4, 58, x+8, 60, '#654cb6')
    rect(x-2, 52, x+6, 57, '#7858c1')
    rect(x-1, 53, x+5, 57, '#fff0a3')
    rect(x, 53, x+3, 56, '#ffffff')
    poly([(x-4, 52), (x+2, 47), (x+8, 52)], '#714574')
    poly([(x-2, 51), (x+2, 48), (x+6, 51)], '#ff8397')
    for i in range(22):
        xx = ri(x-15, x+25)
        y = ri(79, 85)
        rect(xx, y, xx+ri(1, 4), 86, '#6f6bc9')

for y in range(84, height):
    d.line((0, y, width, y), blend('#81d5ff', '#8179ed', (y - 84) / 25))
for _ in range(365):
    x, y, w = ri(130, width), ri(84, 107), ri(1, 13)
    rect(x, y, x+w, y, choice(['#81bbff', '#8a9bff', '#aae3ff', '#93ceff', '#eadfff']))
for i in range(42):
    x, y = ri(265, width), ri(85, 107)
    rect(x, y, x+ri(2, 7), y, '#fff7f7')

# Low-contrast fade leaves the title and share button readable.
for x in range(385):
    a = min(1, max(0, (x-132)/253))
    a = a*a*(3-2*a)
    for y in range(height):
        pixel = sky.getpixel((x, y))
        base = blend('#efedff', '#e6e5ff', y/108)
        sky.putpixel((x, y), tuple(round(l*(1-a)+r*a) for l, r in zip(base, pixel)))

for x, y in [(326, 41), (338, 37), (550, 34), (543, 29), (304, 47)]:
    d.line([(x-3,y-1),(x-1,y),(x,y+1),(x+2,y-1),(x+3,y-1)], '#7f70d7', 1)
for x, y, r in [(290, 21, 2), (315, 63, 3), (372, 20, 3), (475, 11, 2),
                (492, 32, 3), (570, 28, 2), (229, 16, 2), (258, 83, 3), (552, 64, 3)]:
    star(x, y, r)


def coin(x, y, r, squish=0):
    w = r-squish
    for dx, dy, extra, c in [(1,1,1,'#704098'), (1,1,0,'#f88736'), (0,-1,0,'#ba5a38'),
                              (0,-1,1,'#ffcd3a'),(0,-1,2,'#ffef6e'),(0,-1,3,'#ed902a')]:
        pad = extra if c != '#704098' else -1
        if w-pad <= 0: continue
        d.ellipse((x-w+pad+dx, y-r+pad+dy, x+w-pad+dx, y+r-pad+dy), c)
    if w>4:
        d.ellipse((x-w+3, y-r+3, x+w-3, y+r-4), '#ffbc2b')
        poly([(x-2,y-1),(x,y-4),(x+2,y-1),(x,y+2)],'#fff8a9')
        rect(x-w+3,y-r+1,x-w+5,y-r+1,'#fffbdc')
    else:
        d.line((x,y-r+1,x,y+r-1), '#fff98e',1)
    star(x-w+1,y-r+1,1)


def drop(x, y, size):
    colors=['#5c71e4','#51c6ff','#bffbff']
    for i,c in enumerate(colors):
        r=size-i
        if r<1: break
        d.ellipse((x-r, y-r-i//2, x+r, y+r-i//2), c)
    d.point((x-1,y-1), '#ffffff')


def splash(x,y,f):
    def shape(pts,c):
        poly([(x+f*a,y+b) for a,b in pts],c)
    base=[(-10,0),(0,-17),(3,-14),(4,-20),(14,-24),(16,-22),(9,-15),(11,-10),
          (15,-12),(21,-18),(31,-19),(27,-15),(20,-12),(18,-7),(26,-8),(30,-4),
          (35,-9),(43,-10),(40,-5),(37,-1),(44,1),(53,0),(59,4),(30,8),(19,6),(-20,5)]
    for offset, c in [(4, '#6d88ed'), (2, '#6cd2ff'), (0, '#f2fbff')]:
        shape([(a,b+offset) for a,b in base],c)
    shape([(-10,0),(1,-7),(6,-13),(6,-7),(13,-5),(18,-8),(17,-4),(28,-3),
           (23,-1),(38,2),(30,3),(15,1),(6,0),(-5,4)],'#b5e5ff')


splash(472,88,1)
splash(400,88,-1)
for x,y,r in [(396,55,2),(359,65,2),(373,57,3),(504,65,3),(524,71,2),(493,60,2),
              (385,73,2),(531,82,2),(352,74,1),(420,17,2),(402,11,2),(430,13,1)]:
    drop(x,y,r)
for x,y,r,sq in [(345,58,7,1),(379,35,6,2),(453,14,7,0),(530,42,8,1),
                 (509,19,5,0),(546,75,5,2),(327,88,4,2)]:
    coin(x,y,r,sq)

# A violet whale with a coin fountain.
ink = '#352981'
whale = Image.new('RGBA', (140, 100))
p = ImageDraw.Draw(whale)


def hull(points, fill, border=ink, size=2):
    p.polygon(points, fill)
    if border:
        p.line(points + [points[0]], border, width=size, joint='curve')


def block(x, y, w, h, fill):
    p.rectangle((x, y, x+w-1, y+h-1), fill)


# fountain
hull([(41,34),(40,24),(36,19),(30,18),(25,19),(23,17),(25,13),(32,12),
      (38,14),(41,18),(43,11),(47,7),(53,6),(56,8),(55,11),(50,12),(46,16),
      (44,23),(50,19),(56,19),(58,21),(56,23),(50,23),(46,25),(44,33)],'#54d3ff','#4c50c3')
p.line([(26,15),(32,14),(36,16),(39,19)],'#e6fbff',2)
p.line([(53,8),(48,9),(45,12),(44,15)],'#e6fbff',2)
# back fin
hull([(24,62),(17,72),(12,77),(14,80),(26,79),(36,73)], '#5740c5')
# flukes
hull([(105,53),(102,44),(98,39),(97,32),(99,27),(103,24),(108,29),
      (114,32),(118,38),(121,33),(128,30),(135,29),(139,27),(138,37),
      (134,43),(129,46),(122,47),(116,55),(110,61)],'#6455eb')
hull([(99,32),(102,26),(106,31),(114,34),(118,39),(117,43),
      (111,40),(107,34)],'#94b7ff',None)
hull([(118,42),(123,35),(135,32),(136,30),(134,35),(125,38),(121,42)],'#a5ddff',None)
hull([(129,44),(122,45),(115,53),(112,51),(118,44),(124,43),(133,40)],'#4437b4',None)
# body
body=[(6,51),(10,43),(18,36),(29,31),(41,29),(53,29),(64,31),(73,35),(82,41),
      (93,47),(100,49),(107,48),(111,45),(115,45),(117,50),(113,58),(107,65),
      (99,71),(91,76),(82,80),(66,84),(44,84),(31,82),(22,78),(14,72),(9,66),(6,60)]
hull(body,'#6964fb')
hull([(12,45),(21,37),(34,32),(48,30),(60,32),(67,35),(74,40),
      (62,37),(55,38),(47,37),(37,39),(27,39),(18,44),(10,55)],'#939cff',None)
hull([(32,33),(45,31),(55,31),(62,33),(44,34),(40,36),(31,36),(21,39)],'#b3d4ff',None)
hull([(9,63),(17,62),(24,61),(31,62),(44,61),(52,58),(65,56),(73,51),
      (81,51),(89,54),(96,55),(103,54),(111,50),(115,47),(114,53),
      (108,62),(99,69),(85,77),(66,82),(47,83),(29,80),(19,75)],'#5344d1',None)
hull([(74,73),(87,69),(99,64),(108,58),(111,55),(107,62),(98,70),(81,78),(62,82)],'#3e31ae',None)
hull([(16,70),(29,65),(38,64),(53,66),(63,71),(73,73),(84,73),(93,71),
      (87,76),(77,80),(64,83),(43,83),(31,81),(23,78)],'#b3c9ff',None)
hull([(15,70),(25,66),(34,65),(49,66),(62,72),(72,75),(78,76),
      (69,79),(53,80),(37,79),(25,76),(20,74)],'#f7fbff',None)
for x in [25,33,41,49]:
    p.line([(x,69),(x+1,73),(x+5,77)],'#cddaff',2)
p.line(body + [body[0]],ink,2,joint='curve')
# cheek and eyes
for x,y in [(16,52),(51,50)]:
    block(x+1,y,4,8,'#211f58')
    block(x,y+1,6,6,'#211f58')
    block(x+1,y+1,2,2,'white')
    block(x+3,y+6,1,1,'#9c95f2')
for x,y in [(12,61),(55,59)]:
    block(x,y,8,3,'#ff93bd')
    block(x+2,y-1,4,5,'#ff93bd')
    block(x+1,y,3,1,'#ffbbce')
p.line([(28,57),(29,60),(32,61),(34,60),(36,57),(37,59),(40,60),(43,58),(44,55)],'#282059',2)
# near fin
hull([(67,61),(72,61),(80,65),(87,70),(93,78),(92,81),(87,82),
      (79,80),(72,76),(67,72),(64,67)],'#5447d7')
p.line([(67,61),(71,62),(76,64),(83,69),(87,74)],'#a1b8ff',2)
hull([(68,64),(73,64),(80,68),(84,74),(81,75),(72,71)],'#7377fd',None)
block(25,40,6,2,'#e2faff')
block(29,39,6,2,'#e2faff')
block(21,43,3,2,'#e2faff')
block(62,46,4,2,'#99abff')
block(70,48,3,2,'#99abff')
block(67,51,2,2,'#99abff')
block(97,53,7,1,'#c5d3ff')

# The innkeeper wears a carnival half-mask tilted up to one side.
def mask():
    # Mask ribbons behind the brim
    hull([(75,38),(85,36),(94,32),(99,31),(96,36),(99,39),(90,40),(81,42)],'#e9496d','#632358',1)
    hull([(80,39),(91,40),(96,44),(91,44),(90,48),(82,43)],'#a52c57','#642458',1)
    block(91,36,3,1,'#ffb840')
    hull([(75,34),(79,20),(85,16),(85,22),(80,31)],'#f45368','#70214e',1)
    hull([(75,33),(77,23),(79,19),(81,21),(79,30)],'#ffb940','#70214e',1)
    # Pearl porcelain, coral lining, cutouts and small brass fittings.
    hull([(49,21),(53,24),(61,26),(67,30),(74,30),(82,33),(89,32),
          (87,37),(83,42),(79,45),(72,45),(66,41),(61,44),(59,39),
          (53,37),(49,33),(48,27)],'#ffe7a1','#572050',2)
    hull([(50,25),(59,28),(65,32),(68,33),(72,32),(80,34),(86,34),
          (83,39),(79,42),(73,43),(66,38),(61,41),(60,37),(54,35),(50,31)],'#ffffff',None)
    hull([(51,25),(60,28),(65,31),(63,33),(59,30),(54,30)],'#e53559',None)
    hull([(67,33),(73,31),(79,33),(85,34),(81,36),(78,35),(73,34),(69,36)],'#e53559',None)
    hull([(54,30),(58,31),(61,34),(58,34),(55,33)],'#442457',None)
    hull([(69,37),(73,36),(79,37),(76,39),(72,39)],'#442457',None)
    p.line([(70,39),(73,41),(77,41)],'#ee3854',1)
    p.line([(53,33),(56,35),(58,35)],'#ee3854',1)
    hull([(65,30),(68,31),(68,34),(65,36),(63,33)],'#fdaa27','#ad473a',1)
    block(65,32,2,1,'#fffbcd')
    block(81,38,2,2,'#d72d57')
    block(81,40,1,3,'#f2b336')
    block(80,43,3,3,'#ffe064')
    block(81,46,1,2,'#6e233e')
    block(80,48,3,3,'#e23465')
    block(81,49,1,1,'#ffce52')


mask()
sky.paste(whale,(386,-1),whale)
# catch light
star(462,40,2)
coin(403,9,5)
star(493,54,1)
for x,y in [(417,86),(483,80),(500,89),(397,89),(377,93),(354,83),(525,93),(480,98),(450,91)]:
    star(x,y,ri(1,3))
for x,y,k in [(400,89,-1),(478,89,1)]:
    poly([(x-3*k,y+2),(x+2*k,y-3),(x+9*k,y-4),(x+14*k,y-10),(x+17*k,y-11),
          (x+16*k,y-5),(x+24*k,y-7),(x+22*k,y-1),(x+34*k,y-2),(x+34*k,y+2),
          (x+14*k,y+4),(x+4*k,y+3)],'#fffaff')
    rect(x-12,y+5,x+8,y+5,'#e3edff')
for x, y in [(428,95),(459,91),(432,87),(359,86),(468,99),(396,91),(497,95),(482,88)]:
    rect(x,y,x+ri(6,20),y,'#c9eeff')
for x,y,r,s in [(480,74,6,1),(376,82,5,0),(556,91,4,1)]:
    coin(x,y,r,s)
sky.save(OUT / 'tide.png',optimize=True)
preview = OUT.parent / '.cache'
if preview.exists():
    sky.resize((1200,216), Image.Resampling.NEAREST).save(preview / 'header.png')

# Compact mark for the nav and favicon.
stamp = Image.new('RGBA',(42,36))
p=ImageDraw.Draw(stamp)
hull([(12,14),(10,9),(5,8),(5,6),(10,5),(14,8),(16,3),(19,1),(23,2),
      (23,4),(19,5),(17,9),(17,15)],'#6350ee',None)
hull([(1,19),(4,15),(10,12),(17,12),(24,14),(30,18),(34,18),(30,13),
      (30,9),(34,10),(37,13),(41,10),(41,17),(38,21),(35,22),(32,28),(26,32),
      (19,34),(10,33),(4,30),(1,26)],'#6043e6',None)
hull([(4,27),(10,24),(16,25),(22,29),(28,28),(23,31),(13,32),(7,30)],'white',None)
block(7,19,3,4,'#25176c')
block(17,19,3,4,'#25176c')
block(10,14,6,2,'#a99fff')
block(20,23,4,2,'#ffb4ce')
block(3,23,4,2,'#ffb4ce')
block(12,22,3,2,'#26176a')
hull([(18,8),(22,11),(26,12),(32,14),(29,17),(26,18),(21,16),(19,15)],'#fff8dc','#9f2750',1)
p.line([(20,11),(23,14),(24,14)],'#dd3555',1)
block(26,15,3,1,'#8e2856')
block(25,12,1,2,'#f6a42b')
stamp.resize((168,144),Image.Resampling.NEAREST).save(OUT/'whale.png')
