"""Generate public HTML and per-language interface dictionaries. Requires beautifulsoup4."""
from pathlib import Path
import json
import re
from urllib.parse import urlsplit
from bs4 import BeautifulSoup
from image_sizes import add_image_sizes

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
    if lang=='en':
        for key,value in words.items():
            words[key]=re.sub(r'\b(program|center)(s?)\b',lambda m: ('programme' if m[1].lower()=='program' else 'centre').capitalize() + m[2] if m[1][0].isupper() else ('programme' if m[1]=='program' else 'centre')+m[2],value,flags=re.I)
    if lang=='ru':
        words.update(teamAnastasiaName='Анастасия Плевская',teamRoleTudor='Консультант «равный — равному»',pkg2Title='Программа с проживанием')
        for key,value in words.items():
            words[key]=value.replace('Резиденциальная программа восстановления','Программа восстановления с проживанием').replace('Резиденциальный формат','Формат с проживанием').replace('резиденциальная программа','программа с проживанием')
    words['accountLink']={'ro':'Contul meu','ru':'Личный кабинет','en':'My account'}[lang]
    words['badgeDuration']={'ro':'Durată flexibilă','ru':'Гибкая продолжительность','en':'Flexible programme duration'}[lang]
    words['badgeFamily']={'ro':'Sprijin pentru familie','ru':'Поддержка семьи','en':'Family support'}[lang]
    words['direction10Text']={'ru':'Программа объединяет психологическую помощь, консультирование «равный — равному», групповые занятия, поддержку семьи и подготовку к самостоятельной жизни.','en':'The programme combines psychological support, peer counselling, group sessions, family support and preparation for independent living.','ro':'Programul reunește sprijin psihologic, consiliere de la egal la egal, sesiuni de grup, sprijin pentru familie și pregătire pentru o viață independentă.'}[lang]
    if lang=='ru':words['rh_rehab']='Реабилитационный центр'
    words['routeBegin']={'ro':'Pornește traseul','ru':'Начать маршрут','en':'Start route'}[lang]
    page.html['lang']=lang
    for attr,target in [('data-i18n',None),('data-i18n-alt','alt'),('data-i18n-aria-label','aria-label')]:
        for node in page.find_all(attrs={attr:True}):
            value=words.get(node[attr])
            if not value: continue
            if target: node[target]=value
            else:
                node.clear()
                node.append(BeautifulSoup(value,'html.parser') if '<' in value or '&' in value else value)
    for logo in page.select('img.partner-logo'):
        # The adjacent translated partner name identifies the logo.
        logo['alt']=''
    url=route(lang,center)
    title=(words['reachCentre']+' · Optima Fide') if center else TITLES[lang]
    description=CENTER_DESC[lang] if center else words['rh_intro']
    page.title.string=title
    page.select_one('link[rel=canonical]')['href']=HOST+url
    page.select_one('meta[name=description]')['content']=description
    for key,val in [('title',title),('description',description),('url',HOST+url),('locale',{'en':'en_GB','ru':'ru_RU','ro':'ro_RO'}[lang])]:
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
    for link in page.select('[data-page-link]'):
        # Links to standalone pages (directions, Weekend Together) stay in the page's language.
        link['href']=route(lang,False)+link['data-page-link']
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
        # Contacts the owner has explicitly approved for publication stay visible.
        if contact.find_parent(attrs={'data-contact-approved':True}):continue
        contact.decompose()
    for area in page.select('#telegramRequestMessage'):
        area.attrs.pop('required',None);area.attrs.pop('minlength',None)
        page.select_one('label[for="telegramRequestMessage"]').string={'ru':'Сообщение (по желанию)','ro':'Mesaj (opțional)','en':'Message (optional)'}[lang]
    for link in page.select('a[target="_blank"]'):link['rel']='noopener noreferrer'
    for other,locale in {'ro':'ro_RO','ru':'ru_RU','en':'en_GB'}.items():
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
        note=page.new_tag('p',attrs={'class':'privacy-note'});note.string=NOTICES[lang] if enabled else {
            'ro':'Formularul este temporar închis. Sunați-ne sau folosiți e-mailul ori mesageria din secțiunea Contacte.',
            'ru':'Форма временно отключена. Позвоните нам или воспользуйтесь электронной почтой либо мессенджером в разделе «Контакты».',
            'en':'This form is temporarily closed. Please call us or use the email or messaging links in Contacts.'
        }[lang]
        form.select_one('[type=submit]').insert_before(note)
    for control in page.select('#intakeForm [name=need],#intakeForm [name=support]'):
        wrapper=control.find_parent(class_='field')
        if wrapper:wrapper.decompose()
    for trap in page.select('input[name=website]'):
        trap['tabindex']='-1'
        trap['autocomplete']='off'
        trap.parent['hidden']=''
    controls=page.select_one('.quiet-footer')
    controls['id']='reading-settings'
    shortcut=page.new_tag('a',href='#reading-settings',attrs={'class':'rh-skip'})
    shortcut.string=words['larger']+' · '+words['contrast']
    page.select_one('.rh-skip').insert_after(shortcut)
    directory=page.select_one('.reach-directory')
    directory['id']='direct-contacts'
    for selector in ['#intakeForm','#telegramRequestForm']:
        extra_form=page.select_one(selector)
        if extra_form:extra_form.decompose()
    form=page.select_one('#contactForm')
    if not enabled:
        from contact_guide import contact_guide
        contact_guide(page,form,directory,lang)
    elif settings.get('privacyPolicyUrl'):
        policy=page.new_tag('a',href=settings['privacyPolicyUrl'])
        policy.string={'ro':'Confidențialitate','ru':'Политика конфиденциальности','en':'Privacy policy'}[lang]
        form.select_one('[name=consent]').parent.append(policy)
    for a in page.select('a'):
        if a.get('data-i18n') in ['telegramCta','firstTelegram']:
            a['href']=directory.select_one('a[href*="t.me"]')['href']
            a.attrs.pop('data-contact-modal',None)
        elif a.get('data-i18n')=='rh_rehab':
            a['href']=route(lang,True)
        elif a.get('href') in ['#intakeForm','#contactForm','#telegramRequestForm'] or a.get_text(strip=True) in ['Мне нужна помощь','I need help','Am nevoie de ajutor']:
            a['href']='#direct-contacts'
        if a.get('href','').startswith('mailto:') and '?subject=' in a['href']:
            from urllib.parse import quote
            card=a.find_parent('article')
            heading=card.select_one('h3') if card else None
            a['href']=a['href'].split('?')[0]+'?subject='+quote('Optima Fide · '+(heading or a).get_text(' ',strip=True))
    faq=page.select_one('#faq')
    if faq:
        weekend=page.new_tag('a',href=route(lang,False)+'#weekend-together')
        weekend.string=words['weekendTitle']
        faq.select_one('.container').append(weekend)
    for motto in page.select('.signature-motto small'):
        if motto.get('lang')!=lang:motto.decompose()
    for node in page.select('.team-function,[data-i18n=illustrativeNote]'):node.decompose()
    for photo in page.select('img[src]'):
        if '/visual/' in photo['src'] and photo['src'].split('/')[-1] in {'community-life.webp','group-session.webp','personal-consultation.webp','wellness-activity.webp','spaces-yard.webp','family-support.webp','outdoor-recovery.webp'}:
            photo.decompose()
    counter=page.select_one('#projectCount')
    if counter and len(page.select('.rh-project-entry'))<=1:counter.parent['hidden']=''
    for selector,key in [('#directionDetailKicker','directionsEyebrow'),('#directionDetailTitle','direction1Title'),('#directionDetailText','direction1Detail'),('#directionAction','activityAction1')]:
        node=page.select_one(selector)
        if node:node.string=(words.get(key) or words['direction1Text'])+(' · 01' if selector.endswith('Kicker') else '')
    for link in page.select('.mobile-cta [data-contact-modal],a[data-contact-modal][href="#"]'):
        link['href']='#direct-contacts'
    if center:
        # Keep the original photograph and the historic fragment beside its complete section.
        for old_id,new_id in [('visual-program','include'),('life-center','conditii')]:
            old=page.find(id=old_id)
            destination=page.find(id=new_id).select_one('.container')
            alias=page.new_tag('div',id=old_id)
            destination.insert(0,alias)
            for image in old.select('img'):
                figure=image.find_parent('figure')
                if figure is None:
                    figure=page.new_tag('figure',attrs={'class':'story-photo'})
                    figure.append(image.extract())
                alias.append(figure.extract())
            for link in old.select('a[href]'):alias.append(link.extract())
            old.decompose()
    descriptions={
        'center-therapy-room.jpg':('Sala pentru întâlniri de grup','Зал для групповых встреч','Group meeting room'),
        'center-bedroom.jpg':('Cameră de locuit','Жилая комната','Bedroom'),
        'center-stairs.jpg':('Scara interioară a centrului','Лестница внутри центра','Staircase inside the centre'),
        'life-center.webp':('Spațiile centrului Optima Fide','Помещения центра Optima Fide','Optima Fide centre facilities'),
        'tourism-bonjour-cafe.webp':('Pauză la Bonjour Cafe','Остановка в Bonjour Cafe','A break at Bonjour Cafe'),
        'tourism-rocks-owner.webp':('Peisaj stâncos','Скалистый пейзаж','Rocky landscape'),
        'tourism-center-chapel.webp':('Capela centrului','Часовня центра','The centre chapel'),
        'day-album.webp':('Viața de zi cu zi în centru','Повседневная жизнь центра','Daily life at the centre'),
        'group-support-owner.jpg':('Întâlnire de grup','Групповая встреча','Group meeting'),
        'foundation-logo.webp':('Emblema Optima Fide','Эмблема Optima Fide','Optima Fide emblem'),
        'accreditation-certificate-from-pdf':('Certificatul de acreditare Optima Fide','Сертификат аккредитации Optima Fide','Optima Fide accreditation certificate')
    }
    for image in page.select('img[src]'):
        name=Path(image['src']).name
        names=descriptions.get(name) or descriptions.get(Path(name).stem)
        if names:image['alt']=names[LANGS.index(lang)]
        elif not image.get('alt') and name.endswith(('.jpg','.webp','.png')) and not image.get('class')==['partner-logo']:
            container=image.find_parent(['figure','article','button'])
            caption=container.select_one('figcaption,h3') if container else None
            if container and container.name=='button' and not caption:
                # A photo button has no caption of its own: use the heading of its card.
                card=container.find_parent('article')
                caption=card.select_one('h3') if card else None
            if caption:image['alt']=caption.get_text(' ',strip=True)
        if lang=='en':image['alt']=image.get('alt','').replace('at the center','at the centre')
    nav=page.select_one('.nav-links')
    page.select_one('#menuToggle')['aria-label']={'ro':'Meniu','ru':'Меню','en':'Menu'}[lang]
    page.select_one('.lang-switch')['aria-label']={'ro':'Limba','ru':'Язык','en':'Language'}[lang]
    nav['aria-label']={'ro':'Navigare principală','ru':'Основная навигация','en':'Main navigation'}[lang]
    labels={'ro':['Despre noi','Activitate','Proiecte','Centru','Media','Donații','Contacte'],
            'ru':['О фонде','Направления','Проекты','Центр','Медиа','Пожертвования','Контакты'],
            'en':['About','Activities','Projects','Centre','Media','Donate','Contact']}[lang]
    for link,label in zip(nav.select('a:not(.nav-secondary)'),labels,strict=True):
        link['aria-label']=link.get_text(strip=True)
        link.string=label
        link.attrs.pop('data-i18n',None) if link.get('data-i18n')!='rh_rehab' else None
        if center and link.get('data-i18n')=='rh_rehab':
            link['aria-current']='page'
            link['class']=['is-active']
    image_alt=page.select_one('meta[property="og:image:alt"]')
    if image_alt:image_alt['content']=title
    for key,val in [('title',title),('description',description),('image',page.select_one('meta[property="og:image"]')['content'])]:
        page.select_one(f'meta[name="twitter:{key}"]')['content']=val
    add_image_sizes(page)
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
    if not page.select_one('meta[name="theme-color"]'):
        page.head.append(page.new_tag('meta',attrs={'name':'theme-color','content':'#102B50'}))
    page.head.append(page.new_tag('link',rel='manifest',href='/manifest.webmanifest'))
    page.head.append(page.new_tag('script',src='/assets/js/install-app.js',defer=''))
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
csp="default-src 'self'; script-src 'self' "+" ".join(sorted(policies))+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; font-src 'self'; worker-src 'self'; connect-src 'self' https://tile.openstreetmap.org https://optima-fide-telegram-requests.constractoptimafide.workers.dev; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'"
# File names carry no content hash, so only fonts, which never change in place, get a long life.
# HTML, CSS and JavaScript keep the Pages default and are revalidated on every visit.
caching="""/assets/fonts/compact/*
  Cache-Control: public, max-age=31536000, immutable
/assets/images/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/assets/icons/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/favicon.ico
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
"""
save(ROOT/'_headers',headers+"  Content-Security-Policy: "+csp+"\n"+caching)


from offline_build import build_offline_worker
build_offline_worker()

# Standalone pages for each area of work and for Weekend Together.
from build_pages import build_pages
build_pages()

# Registration, sign-in and the personal account.
from build_account import build_account
build_account()
