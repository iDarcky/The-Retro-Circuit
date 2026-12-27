"""Makes small copies of the photos on the homepage, so a phone loads far less.

Reads the photo addresses off a running copy of the site, saves each at 720 pixels on its longest side
in public/home/photos and lists them in components/landing/small-photos.json. A photo that is not in
that list (a new handheld, a changed photo) is simply shown at its full size, so run this again after
the homepage's handhelds change:

    pnpm build && pnpm start
    python3 scripts/shrink-home-photos.py            (needs Pillow; run from the repo root)
"""
import html, io, json, os, re, sys, urllib.request
from PIL import Image

SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000'
OUT, LIST = 'public/home/photos', 'components/landing/small-photos.json'
LONGEST = 720

page = html.unescape(urllib.request.urlopen(SITE + '/').read().decode()).replace('\\"', '"')
listed = json.load(open(LIST)) if os.path.exists(LIST) else {}
full = {small: src for src, small in listed.items()}
found = sorted({full.get(u, u) for u in re.findall(r'https://[^"\\ ]+/hardware-images/[^"\\ ]+|/cutouts/[^"\\ ]+|/home/photos/[^"\\ ]+', page)})

os.makedirs(OUT, exist_ok=True)
small, before, after = {}, 0, 0
for src in found:
    data = open('public' + src, 'rb').read() if src.startswith('/') else urllib.request.urlopen(src).read()
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    im.thumbnail((LONGEST, LONGEST), Image.LANCZOS)
    name = re.sub(r'\.\w+$', '.webp', src.rsplit('/', 1)[1])
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=80, method=6)
    if buf.tell() > len(data) * .8:
        continue  # already small
    open(f'{OUT}/{name}', 'wb').write(buf.getvalue())
    small[src] = f'/home/photos/{name}'
    before, after = before + len(data), after + buf.tell()

for name in set(os.listdir(OUT)) - {s.rsplit('/', 1)[1] for s in small.values()}:
    os.remove(f'{OUT}/{name}')
json.dump(small, open(LIST, 'w'), indent=4)
print(f'{len(small)} of {len(found)} photos: {before // 1024} KB became {after // 1024} KB')
