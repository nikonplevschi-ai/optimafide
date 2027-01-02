"""The thirty areas of work on the home page, built from templates/directions.json.

To add a photo: put the file in assets/images/directions/, then fill "image" and the three
"alt" texts of the area in templates/directions.json. "focus" (optional) is a CSS
object-position such as "50% 20%". "stock": true marks a
licensed photo that does not show the foundation's own work: the card then carries a visible
label. An area without a photo shows a drawn panel instead.
"""
from pathlib import Path
import json
from urllib.parse import quote

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'templates/directions.json').read_text(encoding='utf8'))
MAIL = 'mailto:optimafide.info@gmail.com?subject='
TEXT = {
    'ro': {'all': 'Toate cele treizeci de direcții', 'tabs': 'Domenii de activitate', 'carousel': 'Direcțiile de activitate', 'stock': 'Ilustrație'},
    'ru': {'all': 'Все тридцать направлений', 'tabs': 'Разделы деятельности', 'carousel': 'Направления деятельности', 'stock': 'Иллюстрация'},
    'en': {'all': 'All thirty areas of work', 'tabs': 'Fields of work', 'carousel': 'Areas of work', 'stock': 'Illustration'},
}
# One line drawing per group, for areas that have no photo yet.
ICONS = {
    1: '<path d="M32 27c-3-7-14-6-14 3 0 7 9 12 14 16 5-4 14-9 14-16 0-9-11-10-14-3Z"/><path d="M8 44c7-1 10 3 15 7h13c4 0 4 6 0 6H26M36 54l14-7c5-2 8 3 4 6L38 63H20L8 58"/>',
    2: '<path d="M32 22c-6-5-14-6-22-5v34c8-1 16 0 22 5 6-5 14-6 22-5V17c-8-1-16 0-22 5Zm0 0v34M17 26c3 0 6 .500 9 2M17 34c3 0 6 .500 9 2M38 28c3-1.500 6-2 9-2M38 36c3-1.500 6-2 9-2"/>',
    3: '<path d="M32 56C20 47 9 39 9 27c0-13 17-16 23-4 6-12 23-9 23 4 0 12-11 20-23 29Z"/><path d="M12 35h11l4-9 7 17 5-8h13"/>',
    4: '<path d="M8 33 32 13l24 20M14 29v26h36V29"/><path d="M32 49c-5-4-9-7-9-11 0-5 7-6 9-1 2-5 9-4 9 1 0 4-4 7-9 11Z"/>',
    5: '<path d="M10 24h44v30H10zM24 24v-6c0-2 1-4 4-4h8c3 0 4 2 4 4v6M10 37c14 6 30 6 44 0M32 38v6"/>',
    6: '<path d="M32 58V30M32 42c-12 0-19-7-19-19 12 0 19 7 19 19ZM32 34c0-12 7-20 20-20 0 13-8 20-20 20ZM16 58h32"/>',
}


def esc(text):
    return (text or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def area_words(lang):
    """Texts the page script needs when another card is chosen."""
    words = {'allActivities': TEXT[lang]['all'], 'areaPartner': DATA['actions']['partner'][lang], 'areaSupport': DATA['actions']['support'][lang]}
    for key, action in DATA['actions'].items():
        words[f'areaAction_{key}'] = action[lang]
    for key, status in DATA['statuses'].items():
        words[f'areaStatus_{key}'] = status[lang]
        words[f'areaForms_{key}'] = status['forms'][lang]
    for area in DATA['directions']:
        n, text = area['id'], area[lang]
        words[f'area{n}Title'] = text['title']
        words[f'area{n}Detail'] = text['detail']
        words[f'area{n}Forms'] = text['forms']
    return words


def mail(title):
    return MAIL + quote('Optima Fide · ' + title)


def card(area, lang):
    n, text = area['id'], area[lang]
    action = DATA['actions'][area['action']]
    if area['image']:
        focus = f' style="object-position:{esc(area["focus"])}"' if area.get('focus') else ''
        media = f'<img src="{esc(area["image"])}" alt="{esc(text["alt"])}"{focus} loading="lazy" decoding="async">'
        if area.get('stock'):
            media += f'<small class="directions-card-stock" aria-hidden="true">{esc(TEXT[lang]["stock"])}</small>'
    else:
        media = (f'<div class="directions-card-slot" aria-hidden="true"><svg viewBox="0 0 64 72" focusable="false">{ICONS[area["group"]]}</svg></div>')
    href = mail(text['title']) if action['href'].startswith('mailto:') else action['href']
    more = (f'<a class="of-more" data-page-link="directions/{area["page"]}" href="directions/{area["page"]}"><span data-i18n="directionMore"></span> <span aria-hidden="true">→</span></a>'
            if area['page'] else '')
    return (f'<article class="directions-card carousel-card" data-direction="{n}" data-group="{area["group"]}" data-status="{area["status"]}" id="activity-{n}">{media}'
            f'<div class="directions-card-copy"><div class="activity-signature"><span>{n:02d}</span><em>{esc(text["accent"])}</em></div>'
            f'<h3>{esc(text["title"])}</h3><p>{esc(text["text"])}</p>'
            f'<small class="of-status" data-status="{area["status"]}">{esc(DATA["statuses"][area["status"]][lang])}</small>'
            f'<a class="activity-button" data-i18n="areaAction_{area["action"]}" href="{esc(href)}">{esc(action[lang])}</a>{more}</div></article>')


def render_directions(page, lang):
    """Fill the carousel, the section buttons, the full list and the detail panel of the home page."""
    areas = DATA['directions']

    def fill(node, markup):
        node.clear()
        node.append(BeautifulSoup(markup, 'html.parser'))

    stage = page.select_one('.directions-carousel .carousel-stage')
    stage['aria-label'] = TEXT[lang]['carousel']
    fill(stage, '\n'.join(card(area, lang) for area in areas))
    page.select_one('.directions-carousel .carousel-dots')['aria-label'] = TEXT[lang]['carousel']

    tabs = page.select_one('.of-area-tabs')
    tabs['aria-label'] = TEXT[lang]['tabs']
    fill(tabs, ''.join(
        f'<button type="button" data-area-group="{group["id"]}" aria-pressed="{"true" if group["id"] == 1 else "false"}">'
        f'{esc(group[lang])} <b>{sum(a["group"] == group["id"] for a in areas)}</b></button>' for group in DATA['groups']))

    fill(page.select_one('#directions .rh-index > div'), ''.join(
        f'<section><p>{esc(group[lang])}</p>' + ''.join(
            f'<a href="#activity-{a["id"]}"><b>{a["id"]:02d}</b> {esc(a[lang]["title"])}</a>' for a in areas if a['group'] == group['id'])
        + '</section>' for group in DATA['groups']))

    first = areas[0]
    status = DATA['statuses'][first['status']]
    page.select_one('#directionDetailStatus').string = status[lang]
    page.select_one('#directionDetailStatus')['data-status'] = first['status']
    page.select_one('#directionDetailTitle').string = first[lang]['title']
    page.select_one('#directionDetailText').string = first[lang]['detail']
    page.select_one('#directionDetailFormsTitle').string = status['forms'][lang]
    fill(page.select_one('#directionDetailForms'), ''.join(f'<li>{esc(item)}</li>' for item in first[lang]['forms']))
    action = page.select_one('#directionAction')
    action.string = DATA['actions'][first['action']][lang]
    action['href'] = DATA['actions'][first['action']]['href']
    partner = page.select_one('#directionPartner')
    partner.string = DATA['actions']['partner'][lang]
    partner['href'] = mail(first[lang]['title'])
