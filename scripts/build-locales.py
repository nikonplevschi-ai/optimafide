"""Generate public HTML and per-language interface dictionaries. Requires beautifulsoup4."""
from pathlib import Path
import json
import re
from urllib.parse import urlsplit
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
HOST = 'https://optimafide.pages.dev'
LANGS = ('ro','ru','en')
TITLES = {'ro':'Optima Fide — fundație de binefacere în Republica Moldova','ru':'Optima Fide — благотворительный фонд в Республике Молдова','en':'Optima Fide — charitable foundation in the Republic of Moldova'}
NOTICES = {'ro':'Pentru primul mesaj sunt suficiente o întrebare scurtă și o modalitate de contact. Nu includeți diagnostice sau istoricul medical. Mesajul este transmis echipei prin Telegram.','ru':'Для первого обращения достаточно короткого вопроса и контакта для ответа. Пожалуйста, не указывайте диагнозы и медицинскую историю. Сообщение поступит команде через Telegram.','en':'For a first enquiry, a short question and a way to reach you are enough. Please omit diagnoses and medical history. Your message will reach our team through Telegram.'}
CENTER_DESC={'ro':'Centrul rezidențial Optima Fide din Goianul Nou. Programe de recuperare, sprijin pentru familie și prima consultație.','ru':'Реабилитационный центр Optima Fide в Гоянул Ноу. Программы восстановления, поддержка семьи и первая консультация.','en':'Optima Fide residential recovery centre in Goianul Nou. Explore recovery programmes, family support and the first consultation.'}
def route(lang, center):
    return '/' + (lang+'/' if lang!='ro' else '') + ('center/' if center else '')
def save(path,text):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(text,encoding='utf8')
def build(lang, center, common, extra):
    template = ROOT/'templates'/('center.html' if center else 'foundation.html')
    page=BeautifulSoup(template.read_text(encoding='utf8'),'html.parser')
    words=common | (extra if center else {})
    page.html['lang']=lang
    for attr,target in [('data-i18n',None),('data-i18n-alt','alt'),('data-i18n-aria-label','aria-label')]:
        for node in page.find_all(attrs={attr:True}):
            value=words.get(node[attr])
            if not value: continue
            if target: node[target]=value
            else:
                node.clear()
                node.append(BeautifulSoup(value,'html.parser') if '<' in value or '&' in value else value)
    url=route(lang,center)
    title=(words['reachCentre']+' · Optima Fide') if center else TITLES[lang]
    description=CENTER_DESC[lang] if center else words['rh_intro']
    page.title.string=title
    page.select_one('link[rel=canonical]')['href']=HOST+url
    page.select_one('meta[name=description]')['content']=description
    for key,val in [('title',title),('description',description),('url',HOST+url),('locale',{'en':'en_US','ru':'ru_MD','ro':'ro_MD'}[lang])]:
        page.select_one(f'meta[property="og:{key}"]')['content']=val
    if center: page.select_one('meta[property="og:image"]')['content']=HOST+'/assets/images/visual/center-social.jpg'
    for l in page.select('link[hreflang]'): l.decompose()
    for alt in (*LANGS,'x-default'):
        page.head.append(page.new_tag('link',rel='alternate',hreflang=alt,href=HOST+route(alt if alt in LANGS else 'ro',center)))
    for node in page.find_all(True):
        for attr in ['src','href','data-lightbox','imagesrcset','srcset']:
            value=node.get(attr,'')
            if attr in ('srcset','imagesrcset') and value:node[attr]=re.sub(r'(?<!/)assets/', '/assets/',value)
            elif value.startswith('center.html'):node[attr]=route(lang,True)+value[len('center.html'):]
            elif value.startswith('./'):node[attr]=route(lang,False)+value[2:]
            elif value and not value.startswith(('/','#','?')) and not urlsplit(value).scheme:node[attr]='/'+value
    for link in page.select('[data-lang]'):
        link['href']=route(link['data-lang'],center)
        if link['data-lang']==lang:link['aria-current']='page'
        link['class']=['active'] if link['data-lang']==lang else []
    # Categories and staff contact publication require the owner's written confirmation.
    headings=page.select('.partner-group')
    grids=page.select('.partners-grid')
    for heading in headings:heading.decompose()
    if grids:
        for grid in grids[1:]:
            for card in list(grid.select('.partner-card')):grids[0].append(card.extract())
            grid.decompose()
    for contact in page.select('.team-card a[href^="mailto:"],.team-card a[href^="tel:"]'):
        contact.decompose()
    for area in page.select('#telegramRequestMessage'):
        area.attrs.pop('required',None);area.attrs.pop('minlength',None)
        page.select_one('label[for="telegramRequestMessage"]').string={'ru':'Сообщение (по желанию)','ro':'Mesaj (opțional)','en':'Message (optional)'}[lang]
    for link in page.select('a[target="_blank"]'):link['rel']='noopener noreferrer'
    for other,locale in {'ro':'ro_MD','ru':'ru_MD','en':'en_US'}.items():
        if other!=lang:page.head.append(page.new_tag('meta',property='og:locale:alternate',content=locale))
    page.select_one('link[href="/assets/fonts/fonts.css"]')['href']='/assets/fonts/site-fonts.css'
    preload=page.select_one('link[as=font]')
    if preload:preload.decompose()
    for form in page.select('#contactForm,#intakeForm,#telegramRequestForm'):
        for optional in form.select('[name=name],textarea'):
            optional.attrs.pop('required',None)
            optional.attrs.pop('minlength',None)
        contact=form.select_one('[name=phone],[name=contact]')
        contact['required']=''
        if contact.get('id')=='telegramRequestContact':
            page.select_one('label[for=telegramRequestContact]').string={'ru':'Контакт для ответа','ro':'Contact pentru răspuns','en':'Contact for a reply'}[lang]
        consent=form.select_one('[type=checkbox]')
        if consent is None:
            label=page.new_tag('label',attrs={'class':'consent'})
            consent=page.new_tag('input',type='checkbox')
            label.append(consent);label.append(words['socialConsent'])
            form.select_one('[type=submit]').insert_before(label)
        consent['name']='consent';consent['required']=''
    settings=json.loads((ROOT/'templates/settings.json').read_text())
    enabled=settings['formsEnabled'] and bool(settings['consentVersion'])
    page.html['data-forms-enabled']='true' if enabled else 'false'
    page.html['data-consent-version']=settings['consentVersion'] or ''
    if not enabled:
        for form in page.select('#contactForm,#intakeForm,#telegramRequestForm'):
            submit=form.select_one('[type=submit]')
            submit['disabled']=''
            submit.string={'ru':'Онлайн-отправка временно закрыта','ro':'Trimiterea online este temporar oprită','en':'Online submissions are temporarily closed'}[lang]
    qiwi=page.select_one('[data-i18n=donationQiwiText]')
    if qiwi:
        qiwi.string={'ru':'Доступность оплаты через QIWI уточняйте у фонда.','ro':'Verificați disponibilitatea plății prin QIWI cu fundația.','en':'Please check QIWI payment availability with the foundation.'}[lang]
        if not settings['showQiwi']:
            qiwi.find_parent('article').decompose()
    if not settings['showQiwi']:
        for node in page.select('#qiwiGuideModal,[data-open-qiwi-guide]'):node.decompose()
    for form in page.select('#contactForm,#intakeForm,#telegramRequestForm'):
        note=page.new_tag('p',attrs={'class':'privacy-note'});note.string=NOTICES[lang]
        form.select_one('[type=submit]').insert_before(note)
    for control in page.select('#intakeForm [name=need],#intakeForm [name=support]'):
        wrapper=control.find_parent(class_='field')
        if wrapper:wrapper.decompose()
    for trap in page.select('input[name=website]'):
        trap['tabindex']='-1'
        trap['autocomplete']='off'
        trap.parent['hidden']=''
    voices=page.select_one('#voices')
    if voices: voices.decompose()
    for a in page.select('a[href$="#voices"]'):a['href']=route(lang,True)+'#familie'
    loader=page.select_one('script[src$="/languages.js"]')
    loader['src']=f'/assets/js/locales/{lang}-'+('center' if center else 'fund')+'.js'
    extra_loader=page.select_one('script[src$="/center-languages.js"]')
    if extra_loader:extra_loader.decompose()
    # Static HTML supplies editorial content. Keep runtime labels for interactive components.
    save(ROOT/loader['src'].lstrip('/'),'const translations = '+json.dumps({lang:words},ensure_ascii=False,separators=(',',':'))+';\n')
    old=next((s for s in page.head.find_all('script') if 'location.replace' in (s.string or '')),None)
    anchors=re.search(r'if \((\[.*?\])\.includes',old.string)[1] if old else '[]'
    if old:old.decompose()
    redirect=page.new_tag('script');redirect.string='''{const u=new URL(location.href),q=u.searchParams.get("lang"),l=["ro","en","ru"].includes(q)?q:document.documentElement.lang;
const center='''+str(center).lower()+'||'+anchors+'''.includes(u.hash.slice(1));
const path="/"+(l==="ro"?"":l+"/")+(center?"center/":"");
if(path!==u.pathname||q){u.searchParams.delete("lang");location.replace(path+u.search+u.hash)}}'''
    page.head.insert(1,redirect)
    save(ROOT/url.strip('/')/'index.html',str(page))
common=json.loads((ROOT/'assets/js/languages.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
extra_source=(ROOT/'assets/js/center-languages.js').read_text(encoding='utf8')
for lang in LANGS:
    extra=json.loads(re.search(r'Object.assign\(translations\.'+lang+r', (.*?)\);',extra_source,re.S)[1])
    for center in (False,True):build(lang,center,common[lang],extra)
urls=[]
for center in (False,True):
    alternatives=''.join('<xhtml:link rel="alternate" hreflang="'+other+'" href="'+HOST+route(other if other in LANGS else 'ro',center)+'"/>' for other in (*LANGS,'x-default'))
    urls.extend('<url><loc>'+HOST+route(lang,center)+'</loc>'+alternatives+'</url>' for lang in LANGS)
save(ROOT/'sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+''.join(urls)+'</urlset>')

# Only the exact compatibility scripts emitted above may execute inline.
import hashlib, base64
policies=set()
for lang in LANGS:
    for center in (False,True):
        html=BeautifulSoup((ROOT/route(lang,center).strip('/')/'index.html').read_text(encoding='utf8'),'html.parser')
        for script in html.select('script:not([src])'):
            if script.string:
                digest=base64.b64encode(hashlib.sha256(str(script.string).encode()).digest()).decode()
                policies.add("'sha256-"+digest+"'")
headers="""/*
  Referrer-Policy: strict-origin-when-cross-origin
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=(self)
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000
"""
csp="default-src 'self'; script-src 'self' "+" ".join(sorted(policies))+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; font-src 'self'; connect-src 'self' https://optima-fide-telegram-requests.constractoptimafide.workers.dev; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'"
save(ROOT/'_headers',headers+"  Content-Security-Policy: "+csp+"\n")
