#!/usr/bin/env python3
"""Fetches the artwork (public domain or CC0, through Wikimedia Commons) and builds the game's pictures.

    python3 -I scripts/fetch_assets.py [--sheets DIR]

- Sources are kept in assets-src/ and never downloaded twice. Download addresses come from the Commons
  imageinfo API, as Wikimedia asks of scripts: the original file for the small portraits, a thumbnail of a
  standard width (960 px) for the large scans. 3 s between two downloads; on HTTP 429, wait (at least a
  minute, or as long as the server asks) and try again.
- Faces: each portrait is brought to 196x236 px; an 88 px square around the face centre given in
  scripts/crops.json is enlarged to 128x128 px (JPEG quality 88) -> src/assets/faces/<id>.jpg.
  A portrait without a centre in crops.json is skipped (and reported).
- Pages: the painted side, downloaded 1920 px wide, cut to its ruled frame (box in FOLIOS), at most
  800 px wide, JPEG quality 76 -> src/assets/folios/<id>.jpg.
- --sheets DIR also writes contact sheets, to check by eye: the portraits with a 20 px grid
  (to read face centres), then every face.
"""
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-src'
FACES = ROOT / 'src' / 'assets' / 'faces'
FOLIO_OUT = ROOT / 'src' / 'assets' / 'folios'
CROPS = ROOT / 'scripts' / 'crops.json'

API = 'https://commons.wikimedia.org/w/api.php'
USER_AGENT = 'shahnameh-puzzle-asset-fetcher/1.0'
PAUSE = 3  # seconds between two downloads
WAIT_429 = 60  # seconds to wait after "too many requests" (or longer if the server says so)
TRIES = 6
THUMB_WIDTH = 960  # one of Wikimedia's standard thumbnail widths
PORTRAIT_SIZE = (196, 236)
FACE_BOX = 88
FACE_SIZE = 128
FOLIO_THUMB_WIDTH = 1920
FOLIO_MAX_WIDTH = 800
PARCHMENT = (243, 230, 200)


def tahmasp(name: str) -> str:
    return f'{name} (The Shahnama of Shah Tahmasp).png'


# id -> Commons file: a detail of one figure from the Shahnama of Shah Tahmasp (Tabriz, c. 1525-1535).
# Left out: Akvan (a div), Bahman (upside down, no readable face), and Gulnar, Manuchihr, Shida, Sikandar,
# Sindukht (a white frame is drawn over the face in the Commons file).
PORTRAITS = {
    'afrasiyab': tahmasp('Afrasiyab'),
    'anoushirvan': tahmasp('Nushirvan'),
    'arjasp': tahmasp('Arjasp'),
    'ashkabous': tahmasp('Ashkabus'),
    'azadeh': tahmasp('Azada'),
    'bahram-gour': tahmasp('Bahram Gur'),
    'barbad': tahmasp('Barbad'),
    'bijan': tahmasp('Bizhan'),
    'esfandiyar': tahmasp('Isfandiyar'),
    'garsivaz': tahmasp('Garsivaz'),
    'giv': tahmasp('Giv'),
    'gordafarid': tahmasp('Gurdafarid'),
    'gordiyeh': tahmasp('Gurdiya'),
    'gorgin': tahmasp('Gurgin'),
    'goshtasp': tahmasp('Gushtasp'),
    'gostaham': tahmasp('Gustaham'),
    'goudarz': tahmasp('Gudarz'),
    'hajir': tahmasp('Hajir'),
    'houman': tahmasp('Human'),
    'houshang': tahmasp('Hushang'),
    'iraj': tahmasp('Iraj'),
    'jamasp': tahmasp('Jamasp'),
    'jamshid': tahmasp('Jamshid'),
    'keyoumars': tahmasp('Gayumars'),
    'manijeh': tahmasp('Manizha'),
    'mehrab': tahmasp('Mihrab'),
    'nowzar': tahmasp('Prince Nauzar'),
    'pilsam': tahmasp('Pilsam'),
    'siamak': tahmasp('Siyamak'),
    'siavash': tahmasp('Siyavush'),
    'sohrab': tahmasp('Suhrab'),
    'soudabeh': tahmasp('Sudaba'),
    'tahmineh': tahmasp('Tahmina'),
    'tahmouras': tahmasp('Tahmuras'),
}

# id -> (Commons file, box (left, top, right, bottom) with the 196x236 portrait shape, in its 960 px thumbnail).
DETAILS = {
    'rostam': (
        "Rustam recovers Rakhsh from Afrasiyab's herd, illustrated folio (f.295r.) "
        'from The Shahnameh of Shah Tahmasp (detail 13).jpg',
        (0, 150, 960, 1306),
    ),
}

# id -> Commons file: whole pages of the manuscript, from the Metropolitan Museum of Art (CC0).
# The painted side of each folio (the MET's DP2602xx photos show the text side), and the box of its
# ruled frame (painting and text panels, without the illuminated margins) in the FOLIO_THUMB_WIDTH thumbnail.
FOLIOS = {
    'kay-kavus-sky': ('"Kai Kavus Ascends to the Sky", Folio 134r from the Shahnama (Book of Kings) '
                      'of Shah Tahmasp MET DP107137.jpg', (684, 604, 1736, 2284)),
    'fereydoun-manouchehr': ('"Faridun Embraces Manuchihr", Folio 59v from the Shahnama (Book of Kings) '
                             'of Shah Tahmasp MET DP107121.jpg', (236, 656, 1312, 2332)),
    'siavash-soudabeh': ('"Siyavush Stands Accused by Sudaba before Kai Kavus", Folio 163v from the Shahnama '
                         '(Book of Kings) of Shah Tahmasp MET DP107139.jpg', (240, 648, 1316, 2256)),
    'rostam-div-king': ('"Rustam Brings the Div King to Kai Kavus for Execution", Folio 127v from the Shahnama '
                        '(Book of Kings) of Shah Tahmasp MET DP107135.jpg', (212, 664, 1256, 2328)),
}


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    for attempt in range(TRIES):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == TRIES - 1:
                raise SystemExit(f'fetch_assets: HTTP {error.code} for {url}')
            retry_after = error.headers.get('Retry-After', '')
            wait = max(WAIT_429, int(retry_after) if retry_after.isdigit() else 0)
            print(f'  429, waiting {wait} s', flush=True)
            time.sleep(wait)
    raise AssertionError('unreachable')


def file_urls(files: dict[str, int | None]) -> dict[str, str]:
    """Download address of each Commons file: the original (width None) or a thumbnail of that width."""
    urls: dict[str, str] = {}
    for width in set(files.values()):
        names = [name for name, w in files.items() if w == width]
        for k in range(0, len(names), 50):
            params = {'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url', 'format': 'json',
                      'titles': '|'.join(f'File:{name}' for name in names[k : k + 50])}
            if width:
                params['iiurlwidth'] = str(width)
            query = json.loads(fetch(f'{API}?{urllib.parse.urlencode(params)}'))['query']
            sent = {n['to']: n['from'] for n in query.get('normalized', [])}
            for page in query['pages'].values():
                info = page['imageinfo'][0]
                urls[sent.get(page['title'], page['title']).removeprefix('File:')] = info['thumburl'] if width else info['url']
    return urls


def download_missing() -> None:
    wanted = {SRC / 'folios' / f'{fid}.jpg': (name, FOLIO_THUMB_WIDTH) for fid, (name, _box) in FOLIOS.items()}
    wanted |= {SRC / 'details' / f'{cid}.jpg': (name, THUMB_WIDTH) for cid, (name, _box) in DETAILS.items()}
    wanted |= {SRC / 'portraits' / f'{cid}.png': (name, None) for cid, name in PORTRAITS.items()}
    missing = {dest: source for dest, source in wanted.items() if not dest.exists()}
    if not missing:
        return
    urls = file_urls(dict(missing.values()))
    for dest, (name, _width) in missing.items():
        data = fetch(urls[name])
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        print(f'  downloaded {dest.relative_to(ROOT)} ({len(data) // 1024} KB)', flush=True)
        time.sleep(PAUSE)


def portrait(cid: str) -> Image.Image:
    """The figure at 196x236 px on parchment (some portraits have a transparent background)."""
    if cid in DETAILS:
        _name, box = DETAILS[cid]
        image = Image.open(SRC / 'details' / f'{cid}.jpg').crop(box)
    else:
        image = Image.open(SRC / 'portraits' / f'{cid}.png')
    image = image.convert('RGBA').resize(PORTRAIT_SIZE, Image.LANCZOS)
    flat = Image.new('RGB', PORTRAIT_SIZE, PARCHMENT)
    flat.paste(image, mask=image.getchannel('A'))
    return flat


def face(image: Image.Image, centre: list[int]) -> Image.Image:
    half = FACE_BOX // 2
    left = min(max(centre[0] - half, 0), PORTRAIT_SIZE[0] - FACE_BOX)
    top = min(max(centre[1] - half, 0), PORTRAIT_SIZE[1] - FACE_BOX)
    return image.crop((left, top, left + FACE_BOX, top + FACE_BOX)).resize((FACE_SIZE, FACE_SIZE), Image.LANCZOS)


def sheet(tiles: list[tuple[str, Image.Image]], columns: int) -> Image.Image:
    w, h = tiles[0][1].size
    rows = (len(tiles) + columns - 1) // columns
    out = Image.new('RGB', (columns * (w + 8), rows * (h + 22)), 'white')
    draw = ImageDraw.Draw(out)
    for i, (label, tile) in enumerate(tiles):
        x, y = (i % columns) * (w + 8), (i // columns) * (h + 22)
        out.paste(tile, (x, y + 18))
        draw.text((x + 2, y + 3), label, fill='black')
    return out


def gridded(image: Image.Image) -> Image.Image:
    """Twice the size, with a line every 20 px of the 196x236 portrait (darker every 100 px)."""
    big = image.resize((PORTRAIT_SIZE[0] * 2, PORTRAIT_SIZE[1] * 2), Image.LANCZOS)
    draw = ImageDraw.Draw(big)
    for v in range(0, max(PORTRAIT_SIZE), 20):
        colour = (200, 0, 0) if v % 100 == 0 else (0, 120, 255)
        if v < PORTRAIT_SIZE[0]:
            draw.line([(2 * v, 0), (2 * v, big.height)], fill=colour, width=1)
        if v < PORTRAIT_SIZE[1]:
            draw.line([(0, 2 * v), (big.width, 2 * v)], fill=colour, width=1)
    return big


def main() -> None:
    sheets = Path(sys.argv[sys.argv.index('--sheets') + 1]) if '--sheets' in sys.argv else None
    download_missing()

    crops = {k: v for k, v in json.loads(CROPS.read_text()).items() if not k.startswith('_')}
    FACES.mkdir(parents=True, exist_ok=True)
    portraits = {cid: portrait(cid) for cid in [*PORTRAITS, *DETAILS]}
    missing = [cid for cid in portraits if cid not in crops]
    for cid, centre in crops.items():
        face(portraits[cid], centre).save(FACES / f'{cid}.jpg', quality=88)
    print(f'faces: {len(crops)} written to {FACES.relative_to(ROOT)}; no centre yet: {", ".join(missing) or "none"}')

    FOLIO_OUT.mkdir(parents=True, exist_ok=True)
    for fid, (_name, box) in FOLIOS.items():
        page = Image.open(SRC / 'folios' / f'{fid}.jpg').convert('RGB')
        if box:
            page = page.crop(box)
        if page.width > FOLIO_MAX_WIDTH:
            page = page.resize((FOLIO_MAX_WIDTH, round(page.height * FOLIO_MAX_WIDTH / page.width)), Image.LANCZOS)
        page.save(FOLIO_OUT / f'{fid}.jpg', quality=76, optimize=True, progressive=True)
    print(f'pages: {len(FOLIOS)} written to {FOLIO_OUT.relative_to(ROOT)}')

    if sheets:
        sheets.mkdir(parents=True, exist_ok=True)
        ids = list(portraits)
        for k in range(0, len(ids), 8):
            sheet([(cid, gridded(portraits[cid])) for cid in ids[k : k + 8]], 4).save(sheets / f'portraits-{k // 8 + 1}.png')
        sheet([(cid, Image.open(FACES / f'{cid}.jpg')) for cid in crops], 8).save(sheets / 'faces.png')
        print(f'contact sheets in {sheets}')


if __name__ == '__main__':
    main()
