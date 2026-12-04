from pathlib import Path
from bs4 import BeautifulSoup
from html import escape
import json
import hashlib

ROOT = Path(__file__).resolve().parents[1]
LANG = {
    'ru': ('Сейчас без интернета. Доступны сведения о фонде, центре и контакты.', 'Фонд', 'Реабилитационный центр', 'Контакты'),
    'ro': ('Sunteți offline. Informațiile despre fundație, centru și datele de contact sunt disponibile.', 'Fundație', 'Centrul de recuperare', 'Contacte'),
    'en': ('You are offline. Foundation information, centre information and contacts are available.', 'Foundation', 'Recovery centre', 'Contacts')
}

def build_offline_worker():
    pages = {}
    for lang, (notice, fund, centre, contacts) in LANG.items():
        prefix = '/' if lang == 'ro' else f'/{lang}/'
        for is_centre in (False, True):
            url = prefix + ('center/' if is_centre else '')
            page = BeautifulSoup((ROOT / url.strip('/') / 'index.html').read_text(encoding='utf8'), 'html.parser')
            content = []
            for section in page.select('#about, #directions, #recovery, #include, #for-whom, #familie'):
                for node in section.select('h1,h2,h3,p'):
                    value = node.get_text(' ', strip=True)
                    if value and value not in content:
                        content.append(value)
            contact = page.select_one('#contacte')
            links = {}
            for link in contact.select('a[href^="tel:"],a[href^="mailto:"]'):
                address = link['href'].split('?')[0]
                links[address] = escape(address.split(':', 1)[1])
            contact_links = ' · '.join(f'<a href="{escape(address,quote=True)}">{label}</a>' for address,label in links.items())
            languages = ' · '.join(f'<a lang="{other}" href="{("/"+other if other!="ro" else "")+("/center/" if is_centre else "/")}">{other.upper()}</a>' for other in LANG)
            pages[url] = f'''<!doctype html><html lang="{lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(page.title.string)}</title><style>body{{background:#faf7f0;color:#203b34;max-width:52rem;margin:auto;padding:clamp(1rem,5vw,3rem);font:1.05rem/1.65 system-ui;overflow-wrap:anywhere}}h1,h2{{font-family:Georgia,serif}}a{{color:#17513e}}aside{{padding:1rem;border-left:3px solid #b89b55;background:#ecf0e8}}</style><script defer src="/app/offline.js"></script><header>Optima Fide · {languages}</header><h1>{escape(centre if is_centre else fund)}</h1><aside>{notice}</aside><nav><a href="{prefix}">{fund}</a> · <a href="{prefix}center/">{centre}</a></nav><main><h2>{contacts}</h2><p>{contact_links}</p><p>{escape(contact.select_one('[data-i18n=addressText]').get_text())}</p>{''.join('<p>'+escape(t)+'</p>' for t in content)}</main></html>'''
    for route, path in [('/app/','app/index.html'),('/app/start.js','app/start.js'),('/app/offline.js','app/offline.js')]:
        pages[route] = (ROOT/path).read_text(encoding='utf-8-sig')
    serialized = json.dumps(pages,ensure_ascii=False,separators=(',',':'))
    handler = (ROOT/'scripts/offline-worker.js').read_text(encoding='utf8')
    version = hashlib.sha256((serialized+handler).encode()).hexdigest()[:20]
    (ROOT/'sw.js').write_bytes((f'const CACHE = "optima-public-{version}";\nconst documents = {serialized};\n'+handler).encode())
