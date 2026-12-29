"""Photo helper for Adam & Alvy (us/).

    python us/tools/photos.py scan
        Lists every photo in us/inbox/ with the date it was taken (from the
        camera's EXIF data, else the file name, e.g. WhatsApp or IMG_2026...),
        and which folders have a notes.txt. Also writes us/inbox/_scan.txt.

    python us/tools/photos.py sort [--go]
        For a messy dump: groups every photo in us/inbox/ (subfolders too) into
        one folder per day, e.g. "2026-09-26 first date" (names come from the
        date memos in data.js). Exact copies go to _duplicates, photos with no
        trustworthy date to undated. Only shows the plan unless --go is given;
        moves are logged in us/inbox/_moves.txt. Folders that already start
        with a date or hold a notes.txt are left alone.

    python us/tools/photos.py small
        Run after adding photos to data.js: makes a light copy of every photo
        used on the page (us/small/), for the reel and the albums, and notes
        their shapes in us/small/sizes.js. Tapping a photo in an album still
        opens the full one. Copies that are up to date are left alone.

    python us/tools/photos.py sheet "<inbox folder>"
        Numbered contact sheets of a folder, for choosing the best photos, with
        time, sharpness (compare within a day; low = maybe blurry) and GPS.
        Saved to us/inbox/_sheets/.

    python us/tools/photos.py export "<inbox folder>" <photo> [<photo> ...] [--name slug]
        Prepares chosen photos for the site: turned upright, at most 1600px on
        the long side, JPEG, with ALL metadata removed (including GPS location).
        Saved to us/photos/<date>-<slug>/ and printed as paths for data.js.

The inbox is git-ignored; only the prepared copies in us/photos/ are published.
"""
import hashlib
import json
import os
import re
import shutil
import sys
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageStat

try:  # iPhone HEIC photos, if the optional plugin is installed
    import pillow_heif
    pillow_heif.register_heif_opener()
    HEIC = True
except ImportError:
    HEIC = False

US = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX = os.path.join(US, 'inbox')
PHOTOS = os.path.join(US, 'photos')
IMAGE_EXT = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'}
LONG_EDGE = 1600
QUALITY = 82
SMALL_EDGE = 640

# file-name dates: WhatsApp Image 2026-09-26 at 20.01.24, IMG_20260926_201024,
# PXL_20260926_..., Screenshot_20260926-..., 20260926_201024, 2026-09-26 ...
# Telegram export: photo_12@26-09-2026_20-10-24.jpg (the day it was SENT)
NAME_PATTERNS = [
    re.compile(r'@(?P<d>\d\d)-(?P<m>\d\d)-(?P<y>20\d\d)_(?P<H>\d\d)-(?P<M>\d\d)-(?P<S>\d\d)'),
    re.compile(r'(?P<y>20\d\d)-(?P<m>\d\d)-(?P<d>\d\d) at (?P<H>\d\d)\.(?P<M>\d\d)\.(?P<S>\d\d)'),
    re.compile(r'(?P<y>20\d\d)(?P<m>\d\d)(?P<d>\d\d)[_-](?P<H>\d\d)(?P<M>\d\d)(?P<S>\d\d)'),
    re.compile(r'(?P<y>20\d\d)-(?P<m>\d\d)-(?P<d>\d\d)'),
    re.compile(r'(?P<y>20\d\d)(?P<m>\d\d)(?P<d>\d\d)'),
]


def taken(path):
    """(datetime, source) for when a photo was taken; source is exif, name or file."""
    try:
        with Image.open(path) as im:
            exif = im.getexif()
            raw = exif.get_ifd(0x8769).get(36867) or exif.get(306)   # DateTimeOriginal, DateTime
            if raw:
                return datetime.strptime(str(raw).strip()[:19], '%Y:%m:%d %H:%M:%S'), 'exif'
    except Exception:
        pass
    name = os.path.basename(path)
    for pat in NAME_PATTERNS:
        m = pat.search(name)
        if not m:
            continue
        g = {k: int(v) for k, v in m.groupdict().items()}
        try:
            return datetime(g['y'], g['m'], g['d'], g.get('H', 0), g.get('M', 0), g.get('S', 0)), 'name'
        except ValueError:
            continue
    return datetime.fromtimestamp(os.path.getmtime(path)), 'file'


def folders():
    for entry in sorted(os.listdir(INBOX)):
        full = os.path.join(INBOX, entry)
        if os.path.isdir(full) and not entry.startswith('_'):
            yield entry, full


def images(folder):
    return sorted(f for f in os.listdir(folder) if os.path.splitext(f)[1].lower() in IMAGE_EXT)


def scan():
    if not os.path.isdir(INBOX):
        sys.exit('No us/inbox/ folder yet.')
    out, total = [], 0
    for name, full in folders():
        files = images(full)
        total += len(files)
        notes = os.path.exists(os.path.join(full, 'notes.txt'))
        out.append(f'\n== {name}  ({len(files)} photos, {"notes.txt" if notes else "NO notes.txt"})')
        for f in files:
            ext = os.path.splitext(f)[1].lower()
            if ext in ('.heic', '.heif') and not HEIC:
                out.append(f'   {f:<48} HEIC: export it as JPEG first (or: pip install pillow-heif)')
                continue
            when, src = taken(os.path.join(full, f))
            flag = '' if src != 'file' else '   (guess: file date, may be wrong)'
            try:
                with Image.open(os.path.join(full, f)) as im:
                    size = f'{im.width}x{im.height}'
            except Exception:
                size = 'unreadable'
            out.append(f'   {f:<48} {when:%Y-%m-%d %H:%M}  {src:<4}  {size}{flag}')
    out.insert(0, f'{total} photos in {sum(1 for _ in folders())} folders')
    text = '\n'.join(out)
    print(text)
    with open(os.path.join(INBOX, '_scan.txt'), 'w', encoding='utf-8') as fh:
        fh.write(text + '\n')


def memo_names():
    """{'2026-09-26': 'first date'} from the date memos in data.js."""
    with open(os.path.join(US, 'data.js'), encoding='utf-8') as fh:
        found = re.findall(r"title: '([^'\n]+)', date: '(\d{4}-\d\d-\d\d)'", fh.read())
    return {day: re.sub(r'[^\w -]', '', title).strip().lower() for title, day in found}


def digest(path):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for block in iter(lambda: fh.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def free_path(folder, name, used):
    """A path in folder that neither exists nor is already planned."""
    stem, ext = os.path.splitext(name)
    out, n = os.path.join(folder, name), 2
    while os.path.exists(out) or out.lower() in used:
        out, n = os.path.join(folder, f'{stem} ({n}){ext}'), n + 1
    used.add(out.lower())
    return out


def sort(go):
    if not os.path.isdir(INBOX):
        sys.exit('No us/inbox/ folder yet.')
    loose, kept, other, heic = [], [], Counter(), 0
    for root, dirs, files in os.walk(INBOX):
        rel = os.path.relpath(root, INBOX)
        top = rel.split(os.sep)[0]
        if top.startswith('_'):
            dirs[:] = []
            continue
        done = rel != '.' and (top == 'undated' or re.match(r'\d{4}-\d\d-\d\d', top)
                               or os.path.exists(os.path.join(INBOX, top, 'notes.txt')))
        for f in sorted(files):
            ext = os.path.splitext(f)[1].lower()
            if re.search(r'_thumb\.\w+$', f):      # Telegram's small previews
                other['Telegram thumbnail'] += 1
            elif ext in ('.heic', '.heif') and not HEIC:
                heic += 1
            elif ext in IMAGE_EXT:
                (kept if done else loose).append(os.path.join(root, f))
            elif f not in ('_scan.txt', '_moves.txt', 'notes.txt'):
                other[ext or 'no extension'] += 1

    # only files of equal size can be copies, so only those are hashed
    sizes = defaultdict(list)
    for p in kept + loose:
        sizes[os.path.getsize(p)].append(p)
    twins = [p for group in sizes.values() if len(group) > 1 for p in group]
    with ThreadPoolExecutor(4) as pool:
        hashes = dict(zip(twins, pool.map(digest, twins)))
        dates = dict(zip(loose, pool.map(taken, loose)))

    names = memo_names()
    existing = {}
    for entry, _ in folders():
        existing.setdefault(entry[:10], entry)
    seen = {hashes[p] for p in kept if p in hashes}
    moves, used, days, sources = [], set(), Counter(), Counter()
    # best-dated copy first, so that is the one kept
    rank = {'exif': 0, 'name': 1, 'file': 2}
    for p in sorted(loose, key=lambda p: (rank[dates[p][1]], dates[p][0], p)):
        when, src = dates[p]
        if hashes.get(p) in seen:
            folder = '_duplicates'
        elif src == 'file' or when > datetime.now():
            folder = 'undated'
        else:
            day = f'{when:%Y-%m-%d}'
            folder = existing.get(day) or f'{day} {names.get(day, "")}'.strip()
            sources[src] += 1
        if p in hashes:
            seen.add(hashes[p])
        days[folder] += 1
        moves.append((p, free_path(os.path.join(INBOX, folder), os.path.basename(p), used)))

    for folder, n in sorted(days.items()):
        print(f'{n:>5}  {folder}')
    print(f'{len(loose)} photos: {sources["exif"]} dated by the camera, {sources["name"]} by file name '
          f'(WhatsApp/Telegram: the day it was sent)')
    if heic:
        print(f'{heic} HEIC photos skipped (pip install pillow-heif, then run again)')
    if other:
        print('left alone: ' + ', '.join(f'{n} {k}' for k, n in other.most_common()))
    if not go:
        print('Nothing moved. Run again with --go to do it.')
        return
    with open(os.path.join(INBOX, '_moves.txt'), 'a', encoding='utf-8') as log:
        for a, b in moves:
            os.makedirs(os.path.dirname(b), exist_ok=True)
            shutil.move(a, b)
            log.write(f'{os.path.relpath(a, INBOX)}\t{os.path.relpath(b, INBOX)}\n')
    print(f'Moved {len(moves)} photos.')


def gps(im):
    """'3.68512, 101.52034' or ''. Shown locally only; never exported."""
    try:
        tags = im.getexif().get_ifd(0x8825)
        def deg(v, ref):
            d = float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
            return -d if ref in ('S', 'W') else d
        return f'{deg(tags[2], tags[1]):.5f}, {deg(tags[4], tags[3]):.5f}'
    except Exception:
        return ''


def look(path):
    """(thumbnail, sharpness, gps, taken, date source), or None if unreadable."""
    try:
        when, src = taken(path)
        with Image.open(path) as im:
            where = gps(im)
            im.draft('RGB', (1600, 1600))
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((800, 800))
            edges = im.convert('L').filter(ImageFilter.Kernel((3, 3), (0, 1, 0, 1, -4, 1, 0, 1, 0), 1, 128))
            sharp = ImageStat.Stat(edges.crop((1, 1, im.width - 1, im.height - 1))).var[0]
            im.thumbnail((380, 380))
            return im, sharp, where, when, src
    except Exception:
        return None


def sheet(name):
    folder = os.path.join(INBOX, name)
    files = [f for f in images(folder) if HEIC or not f.lower().endswith(('.heic', '.heif'))]
    out_dir = os.path.join(INBOX, '_sheets')
    os.makedirs(out_dir, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        seen = list(zip(files, pool.map(look, [os.path.join(folder, f) for f in files])))
    for f, info in seen:
        if not info:
            print(f'unreadable: {f}')
    good = sorted(((f, i) for f, i in seen if i), key=lambda x: (x[1][3], x[0]))
    cols, rows, cell = 4, 4, 400
    for start in range(0, len(good), cols * rows):
        page = Image.new('RGB', (cols * cell, rows * (cell + 24)), 'white')
        draw = ImageDraw.Draw(page)
        for k, (f, (im, sharp, where, when, src)) in enumerate(good[start:start + cols * rows]):
            x, y = k % cols * cell, k // cols * (cell + 24)
            page.paste(im, (x + (cell - im.width) // 2, y + 24))
            draw.text((x + 8, y + 6), f'#{start + k + 1}  {when:%H:%M}  sharp {sharp:.0f}', fill='black')
            print(f'#{start + k + 1:<4} {f}  {when:%Y-%m-%d %H:%M} {src}  sharp {sharp:.0f}  {where or "no GPS"}')
        out = os.path.join(out_dir, f'{slugify(name)}-{start // (cols * rows) + 1:02d}.jpg')
        page.save(out, 'JPEG', quality=85)
        print(f'  -> {out}')


def slugify(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-') or 'photos'


def export(args):
    slug = None
    if '--name' in args:
        i = args.index('--name')
        slug = slugify(args[i + 1])
        args = args[:i] + args[i + 2:]
    if len(args) < 2:
        sys.exit('usage: photos.py export "<inbox folder>" <photo> [<photo> ...] [--name slug]')
    folder = os.path.join(INBOX, args[0])
    files = args[1:]
    stamps = [taken(os.path.join(folder, f))[0] for f in files]
    first = min(stamps)
    # folder names like "2026-09-26 first date" give the slug for free
    label = re.sub(r'^\s*\d{4}-\d\d-\d\d\s*', '', args[0])
    dest = os.path.join(PHOTOS, f'{first:%Y-%m-%d}-{slug or slugify(label)}')
    os.makedirs(dest, exist_ok=True)
    existing = len([f for f in os.listdir(dest) if f.endswith('.jpg')])
    for n, (f, when) in enumerate(sorted(zip(files, stamps), key=lambda p: p[1]), start=existing + 1):
        with Image.open(os.path.join(folder, f)) as im:
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((LONG_EDGE, LONG_EDGE), Image.LANCZOS)
            out = os.path.join(dest, f'{n:02d}.jpg')
            # saving without exif= drops every tag, GPS location included
            im.save(out, 'JPEG', quality=QUALITY, optimize=True, progressive=True)
        rel = os.path.relpath(out, US).replace(os.sep, '/')
        kb = os.path.getsize(out) // 1024
        print(f'{f}  ->  {rel}  ({when:%Y-%m-%d %H:%M}, {kb} KB)')


def small():
    """Light copies for the page. The name rule is repeated in us.js (smallOf)."""
    dest = os.path.join(US, 'small')
    os.makedirs(dest, exist_ok=True)
    with open(os.path.join(US, 'data.js'), encoding='utf-8') as f:
        srcs = sorted(set(re.findall(r"""['"]((?:\.\./)?[\w./ -]+\.(?:jpe?g|png|webp))['"]""", f.read(), re.I)))
    srcs = [s for s in srcs if s.startswith(('photos/', '../be_mine/'))]

    def one(src):
        name = re.sub(r'\.\w+$', '', re.sub(r'^(\.\./|photos/)', '', src)).replace('/', '_') + '.webp'
        full, out = os.path.normpath(os.path.join(US, src)), os.path.join(dest, name)
        if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(full):
            with Image.open(full) as im:
                im.draft('RGB', (SMALL_EDGE * 2, SMALL_EDGE * 2))
                im = ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((SMALL_EDGE, SMALL_EDGE), Image.LANCZOS)
                im.save(out, 'WEBP', quality=76, method=4)   # no exif= : no location or time inside
        with Image.open(out) as im:
            return src, im.size, os.path.getsize(out)

    with ThreadPoolExecutor(4) as pool:
        done = list(pool.map(one, srcs))
    with open(os.path.join(dest, 'sizes.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* made by us/tools/photos.py small: [width, height] of each photo, so an album page can be laid out before it loads */\n')
        f.write('window.US_SIZES = ' + json.dumps({s: size for s, size, _ in done}, indent=0) + ';\n')
    print(f'{len(done)} photos, {sum(b for *_, b in done) / 1e6:.1f} MB in us/small/')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'scan'
    if cmd == 'scan':
        scan()
    elif cmd == 'sort':
        sort('--go' in sys.argv[2:])
    elif cmd == 'sheet' and len(sys.argv) == 3:
        sheet(sys.argv[2])
    elif cmd == 'small':
        small()
    elif cmd == 'export':
        export(sys.argv[2:])
    else:
        sys.exit(__doc__)
