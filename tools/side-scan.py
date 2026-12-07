# Side-view outline scan (face tracing framework, see docs/characters/chibi-character-design.md).
# usage: python3 tools/side-scan.py <png> <eyeX> <eyeY> <E px> <startX> <dir: 1 facing left, -1 facing right>
# prints the front depth behind the eye-line front per row (E below the eyes) and the jaw underside per depth, in E.
import sys
from PIL import Image
f,ex,ey,E,x0,dir=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6])
im=Image.open(f).convert('L'); px=im.load(); W,H=im.size
dark=lambda x,y: px[x,y]<95
# front profile: first dark pixel scanning from x0 inward (dir=+1 facing left)
front={}
for r in [i/10 for i in range(-2,11)]:
  y=int(ey+r*E); x=x0
  while 0<x<W and not dark(x,y): x+=dir
  front[r]=x
f0=front[0]
print('front depth (E) behind eye-line front:',' '.join(f'{r:.1f}:{(front[r]-f0)*dir/E:.2f}' for r in front))
# underside: per depth d behind f0, scan down from eye+0.7E to first dark
out=[]
for d in [i/10 for i in range(0,16)]:
  x=int(f0+dir*d*E); y=int(ey+.75*E)
  while y<H-1 and not dark(x,y): y+=1
  out.append(f'{d:.1f}:{(y-ey)/E:.2f}')
print('underside (E below eye):',' '.join(out))
