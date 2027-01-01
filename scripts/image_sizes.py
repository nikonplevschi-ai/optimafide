"""Write width/height on local images so the browser reserves their space before they load."""
from functools import lru_cache
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parents[1]


@lru_cache(maxsize=None)
def image_size(path):
    """Return (width, height) of a PNG, JPEG or WebP file, or None for other formats."""
    data = path.read_bytes()
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', data[16:24])
    if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        kind = data[12:16]
        if kind == b'VP8X':
            return 1 + int.from_bytes(data[24:27], 'little'), 1 + int.from_bytes(data[27:30], 'little')
        if kind == b'VP8L':
            bits = int.from_bytes(data[21:25], 'little')
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
        width, height = struct.unpack('<HH', data[26:30])
        return width & 0x3FFF, height & 0x3FFF
    if data[:2] == b'\xff\xd8':
        position = 2
        while position < len(data):
            marker, length = data[position + 1], struct.unpack('>H', data[position + 2:position + 4])[0]
            if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
                height, width = struct.unpack('>HH', data[position + 5:position + 9])
                return width, height
            position += 2 + length
    return None


def add_image_sizes(page):
    for image in page.select('img[src^="/"]'):
        if image.get('width') or image.get('height'):
            continue
        size = image_size(ROOT / image['src'].split('?')[0].lstrip('/'))
        if size:
            image['width'], image['height'] = map(str, size)
