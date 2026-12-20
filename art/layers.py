"""Convert the local-file-safe card textures to or from editable WebP files."""
from base64 import b64encode, b64decode
from pathlib import Path
import json
import sys

art = Path(__file__).resolve().parent
bundles = art / 'layers'
folder = Path(sys.argv[2]) if len(sys.argv) > 2 else art / 'images'
parts = ('plate', 'normal', 'special')
backs = folder / 'backs'
packs = ('garden', 'cosmos', 'dusk')


def uri(file):
    return 'data:image/webp;base64,' + b64encode(file.read_bytes()).decode()


def unpack(data, dest, key):
    for part, source in data.items():
        output = dest / f'{key}-{part}.webp'
        if not output.exists():
            output.write_bytes(b64decode(source.split(',', 1)[1]))


if sys.argv[1:2] == ['unpack']:
    backs.mkdir(parents=True, exist_ok=True)
    sources = (art / 'chart.js').read_text(encoding='utf8').split('const backArt = ', 1)[1]
    for key, data in json.loads(sources).items():
        unpack(data, backs, key)
    for path in bundles.glob('*.js'):
        data = json.loads(path.read_text(encoding='utf8').split(' = ', 1)[1])
        unpack(data, folder, path.stem)
elif sys.argv[1:2] == ['pack']:
    bundles.mkdir(exist_ok=True)
    if backs.is_dir():
        designs = {key: {part: uri(backs / f'{key}-{part}.webp') for part in ('scene', 'crest')} for key in packs}
        edge = 'data:image/svg+xml;base64,' + b64encode((art / 'edge.svg').read_bytes()).decode()
        script = 'const backEdge = ' + json.dumps(edge) + '\nconst backArt = ' + json.dumps(designs) + '\n'
        (art / 'chart.js').write_text(script, encoding='utf8')
    for plate in folder.glob('*-plate.webp'):
        key = plate.name.split('-')[0]
        data = {part: uri(folder / f'{key}-{part}.webp') for part in parts}
        (bundles / f'{key}.js').write_text(f'artwork["{key}"] = ' + json.dumps(data) + '\n', encoding='utf8')
else:
    sys.exit('python art/layers.py unpack|pack [directory]')
