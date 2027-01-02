"""Standalone pages for ten longer-standing areas of work and for Weekend Together.

Built from the already generated language pages, so header, footer, styles and
texts stay identical to the main site. Only existing texts are used. Run through
scripts/build-locales.py (it calls build_pages() at the end).
"""
from pathlib import Path
import copy
import json
import re
from bs4 import BeautifulSoup
from directions import mail
from image_sizes import add_image_sizes, image_size

ROOT = Path(__file__).resolve().parents[1]
HOST = 'https://optimafide.pages.dev'
LANGS = ('ro', 'ru', 'en')
# Number of the texts in languages.js (direction1Title...), address, photo and contact link of each page.
# The thirty cards on the home page have their own texts in templates/directions.json.
PAGES = [
    (1, 'social-support', 'assets/images/directions/social-support.webp', '#contacte'),
    (2, 'mobile-outreach', 'assets/images/directions/mobile-community-support.webp', 'mail'),
    (3, 'children-education', 'assets/images/directions/children-education.webp', 'mail'),
    (4, 'family-support', 'assets/images/directions/family-support.webp', 'center/#familie'),
    (5, 'humanitarian-aid', 'assets/images/directions/refugee-humanitarian.webp', 'mail'),
    (6, 'skills-employment', 'assets/images/directions/education-skills.webp', 'mail'),
    (7, 'prevention', 'assets/images/gallery/gallery-students-visit.webp', 'mail'),
    (8, 'social-services-information', 'assets/images/directions/social-services-information.webp', 'mail'),
    (9, 'ecology', '', '#community'),
    (10, 'rehabilitation', 'assets/images/gallery/gallery-group-session.webp', 'center/#consultatie'),
]
UI = {
    'ro': {'back': 'Toate direcțiile', 'kicker': 'Direcția', 'help': 'Cum vă putem ajuta', 'call': 'Sunați', 'prev': 'Direcția anterioară',
           'next': 'Următoarea direcție', 'home': 'Pagina fundației', 'weekendBack': 'Înapoi la fundație'},
    'ru': {'back': 'Все направления', 'kicker': 'Направление', 'help': 'Как мы можем помочь', 'call': 'Позвонить', 'prev': 'Предыдущее направление',
           'next': 'Следующее направление', 'home': 'Главная страница фонда', 'weekendBack': 'Назад на сайт фонда'},
    'en': {'back': 'All areas of work', 'kicker': 'Area of work', 'help': 'How we can help', 'call': 'Call', 'prev': 'Previous area',
           'next': 'Next area', 'home': 'Foundation home', 'weekendBack': 'Back to the foundation'},
}


def route(lang, path=''):
    return '/' + ('' if lang == 'ro' else lang + '/') + path


def words_for(lang):
    source = (ROOT / 'assets/js/locales' / f'{lang}-fund.js').read_text(encoding='utf8')
    return json.loads(source.split('=', 1)[1].strip().rstrip(';'))[lang]


def shell(lang, path, title, description, image):
    """Return (soup, main) of a page that reuses the language page's head, header and footer."""
    page = BeautifulSoup((ROOT / route(lang).strip('/') / 'index.html').read_text(encoding='utf8'), 'html.parser')
    for script in page.select('head script:not([src])'):
        script.decompose()  # language redirect and site-wide structured data belong to the home page only
    for node in page.select('body > :not(header):not(footer):not(.mobile-cta):not(.rh-skip)'):
        node.decompose()
    for script in page.select('script[src]'):
        if not script['src'].endswith(('arrive.js', 'install-app.js')):
            script.decompose()
    page.title.string = title
    url = HOST + route(lang, path)
    page.select_one('link[rel=canonical]')['href'] = url
    page.select_one('meta[name=description]')['content'] = description
    for key, value in (('title', title), ('description', description), ('url', url), ('image:alt', title)):
        tag = page.select_one(f'meta[property="og:{key}"]')
        if tag:
            tag['content'] = value
    if image:
        page.select_one('meta[property="og:image"]')['content'] = HOST + '/' + image
        page.select_one('meta[name="twitter:image"]')['content'] = HOST + '/' + image
        for side, value in zip(('width', 'height'), image_size(ROOT / image)):
            page.select_one(f'meta[property="og:image:{side}"]')['content'] = str(value)
    page.select_one('meta[name="twitter:title"]')['content'] = title
    page.select_one('meta[name="twitter:description"]')['content'] = description
    for link in page.select('link[rel=preload][as=image]'):
        link.decompose()
    for link in page.select('link[hreflang]'):
        link.decompose()
    for other in (*LANGS, 'x-default'):
        page.head.append(page.new_tag('link', rel='alternate', hreflang=other, href=HOST + route(other if other in LANGS else 'ro', path)))
    # In-page anchors of the header, footer and phone bar point back to the language home page.
    for anchor in page.select('a[href^="#"]'):
        anchor['href'] = route(lang) + anchor['href']
    for anchor in page.select('[data-contact-modal]'):
        del anchor['data-contact-modal']
        anchor['href'] = route(lang) + '#contacte'
    for anchor in page.select('.lang-switch [data-lang]'):
        anchor['href'] = route(anchor['data-lang'], path)
    for anchor in page.select('.nav-links a'):
        anchor.attrs.pop('aria-current', None)
    main = page.new_tag('main', id='top', attrs={'class': 'of-sub'})
    page.select_one('header.site-header').insert_after(main)
    for name in ('refresh-2026.js', 'page.js'):
        page.body.append(page.new_tag('script', src='/assets/js/' + name, defer=''))
    return page, main


def frag(markup):
    return BeautifulSoup(markup, 'html.parser')


def esc(text):
    return (text or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def build_pages():
    urls = []
    for lang in LANGS:
        words = words_for(lang)
        ui = UI[lang]
        home = BeautifulSoup((ROOT / route(lang).strip('/') / 'index.html').read_text(encoding='utf8'), 'html.parser')
        for index, (number, slug, image, action_href) in enumerate(PAGES):
            path = f'directions/{slug}'
            title = words[f'direction{number}Title']
            text = words[f'direction{number}Text']
            detail = words.get(f'direction{number}Detail')
            accent = words.get(f'activityAccent{number}', '')
            alt = words.get(f'direction{number}ImageAlt', title)
            action_href = mail(title) if action_href == 'mail' else route(lang) + action_href
            page, main = shell(lang, path, f'{title} · Optima Fide', text, image)
            def neighbour(other, label, cls):
                return (f'<a class="of-sub-neighbour {cls}" href="{route(lang, "directions/" + other[1])}">'
                        f'<span class="of-sub-neighbour-label">{label}</span>'
                        f'<strong>{esc(words[f"direction{other[0]}Title"])}</strong></a>')
            media = (f'<figure class="of-sub-media"><img src="/{image}" alt="{esc(alt)}" fetchpriority="high" decoding="async"></figure>'
                     if image else '<figure class="of-sub-media of-sub-media--plain" aria-hidden="true"></figure>')
            body = f'''<div class="foundation">
<section class="of-sub-hero{' of-sub-hero--plain' if not image else ''}">
  {media}
  <div class="of-sub-hero-copy">
    <a class="of-back" href="{route(lang)}#directions"><span aria-hidden="true">←</span> {ui['back']}</a>
    <p class="rh-over">{ui['kicker']}{' · ' + esc(accent) if accent else ''}</p>
    <h1>{esc(title)}</h1>
  </div>
</section>
<section class="of-sub-body">
  <div class="of-sub-text">
    <p class="of-sub-lead">{esc(text)}</p>
    {f'<p>{esc(detail)}</p>' if detail and detail != text else ''}
  </div>
  <aside class="of-sub-help">
    <h2>{ui['help']}</h2>
    <p>{esc(words.get('contactMessageNote', ''))}</p>
    <a class="rh-gold-action" href="{esc(action_href)}">{esc(words[f'activityAction{number}'])} <span aria-hidden="true">↗</span></a>
    <div class="of-sub-help-links">
      <a href="tel:+37379002064">{ui['call']} · +373 79 002 064</a>
      <a href="https://t.me/optimafide_bot" target="_blank" rel="noopener noreferrer">Telegram</a>
    </div>
  </aside>
</section>
<nav class="of-sub-nav" aria-label="{ui['back']}">
  {neighbour(PAGES[index - 1], '← ' + ui['prev'], 'is-prev')}
  {neighbour(PAGES[(index + 1) % len(PAGES)], ui['next'] + ' →', 'is-next')}
</nav>
</div>'''
            main.append(frag(body))
            save(page, lang, path)
            urls.append(path)

        # Weekend Together: the same section as on the home page, given its own address.
        section = home.select_one('#weekend-together')
        if section is not None:
            path = 'weekend'
            title = words.get('weekendTitle', 'Weekend') + ' · Optima Fide'
            image = 'assets/images/visual/family-help-owner.jpg'
            page, main = shell(lang, path, title, words.get('weekendText', ''), image)
            section = copy.copy(section)
            heading = section.select_one('#weekend-title')
            if heading is not None:
                heading.name = 'h1'
            for link in section.select('.of-more-btn'):
                link.decompose()
            for node in section.select('[data-reveal]'):
                del node['data-reveal']
            back = frag(f'<div class="of-sub-topline"><a class="of-back" href="{route(lang)}#weekend-together"><span aria-hidden="true">←</span> {ui["weekendBack"]}</a></div>')
            wrapper = frag('<div class="foundation of-weekend-page"></div>').div
            wrapper.append(back)
            wrapper.append(section)
            main.append(wrapper)
            save(page, lang, path)
            urls.append(path)

    # Add the new addresses to the sitemap written by build-locales.py.
    sitemap_path = ROOT / 'sitemap.xml'
    sitemap = sitemap_path.read_text(encoding='utf8')
    extra = ''
    for path in dict.fromkeys(urls):
        alternatives = ''.join(f'<xhtml:link rel="alternate" hreflang="{other}" href="{HOST + route(other if other in LANGS else "ro", path)}"/>'
                               for other in (*LANGS, 'x-default'))
        extra += ''.join(f'<url><loc>{HOST + route(lang, path)}</loc>{alternatives}</url>' for lang in LANGS)
    sitemap_path.write_text(sitemap.replace('</urlset>', extra + '</urlset>'), encoding='utf8')


def save(page, lang, path):
    # Flat files: Cloudflare Pages serves /ru/directions/x for ru/directions/x.html.
    target = ROOT / (route(lang, path).strip('/') + '.html')
    target.parent.mkdir(parents=True, exist_ok=True)
    add_image_sizes(page)
    html = str(page)
    if not html.lstrip().lower().startswith('<!doctype'):
        html = '<!DOCTYPE html>\n' + html
    target.write_text(html, encoding='utf8')


if __name__ == '__main__':
    build_pages()
