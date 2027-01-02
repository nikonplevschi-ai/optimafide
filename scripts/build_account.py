"""The personal account page in three languages. Run through scripts/build-locales.py.

The page is static. assets/js/account.js talks to /api/account/ in _worker.js and
shows one [data-view] at a time.
"""
from build_pages import LANGS, esc, frag, route, save, shell

ICON = ('<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
         'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{}</svg>')
ICONS = {
    'help': ICON.format('<path d="M12 20S4 15 4 9.3A4.1 4.1 0 0 1 12 7.600a4.100 4.100 0 0 1 8 1.700C20 15 12 20 12 20Z"/>'),
    'join': ICON.format('<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.5-3.500 2.800-5.300 6-5.300s5.500 1.800 6 5.300M16 5.300a3 3 0 0 1 0 5.600M17.500 14c2 .6 3.200 2.300 3.500 5"/>'),
    'give': ICON.format('<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C9 7 7.500 6 7.500 4.600 7.500 2.500 11 2.600 12 7ZM12 7c3 0 4.500-1 4.500-2.400C16.500 2.500 13 2.600 12 7Z"/>'),
}

TEXT = {
    'ru': {
        'title': 'Личный кабинет', 'description': 'Вход и регистрация в личном кабинете фонда Optima Fide.',
        'back': 'На сайт фонда', 'over': 'Ваше пространство',
        'lead': 'Зарегистрируйтесь и получите личный код. Почта и телефон не нужны.',
        'loading': 'Открываем кабинет…',
        'noscript': 'Для личного кабинета нужен включённый JavaScript. Вы всегда можете позвонить нам: +373 79 002 064.',
        'closedTitle': 'Кабинет скоро откроется',
        'closedText': 'Сейчас личный кабинет недоступен. Если вам нужна помощь, позвоните или напишите нам.',
        'call': 'Позвонить', 'tabRegister': 'Регистрация', 'tabLogin': 'Вход',
        'registerTitle': 'Создать кабинет', 'registerText': 'Код создастся сам. Вместе с паролем он открывает ваш кабинет.',
        'name': 'Как к вам обращаться', 'nameHint': 'Необязательно. Можно указать имя без фамилии или псевдоним.',
        'password': 'Придумайте пароль', 'passwordHint': 'Не короче 10 символов. Удобно взять несколько слов подряд.',
        'agree': 'Мне есть 16 лет, и я прочитал(а),', 'agreeLink': 'как хранятся мои данные',
        'register': 'Зарегистрироваться',
        'loginTitle': 'Войти в кабинет', 'loginText': 'Введите личный код, который вы получили при регистрации, и пароль.',
        'code': 'Личный код', 'loginPassword': 'Пароль', 'login': 'Войти', 'forgot': 'Забыли пароль?',
        'recoverTitle': 'Новый пароль', 'recoverText': 'Понадобится ключ восстановления с карточки, которую вы сохранили при регистрации.',
        'recovery': 'Ключ восстановления', 'newPassword': 'Новый пароль', 'recover': 'Сменить пароль и войти', 'toLogin': 'Вернуться ко входу',
        'savedOver': 'Сохраните сейчас', 'savedTitle': 'Ваш личный код',
        'savedText': 'С этим кодом и паролем вы входите в кабинет.',
        'recoveryText': 'Поможет, если вы забудете пароль. Показываем один раз, у фонда его копии нет.',
        'download': 'Скачать карточку', 'copy': 'Скопировать код', 'savedCheck': 'Код и ключ у меня сохранены', 'enter': 'Перейти в кабинет',
        'since': 'Кабинет открыт', 'logout': 'Выйти', 'steps': 'С чего начать',
        'helpTitle': 'Получить помощь', 'helpText': 'Расскажите, что случилось. Ответим и подскажем первый шаг.',
        'joinTitle': 'Стать волонтёром', 'joinText': 'Посмотрите, где сейчас нужны руки и время.',
        'giveTitle': 'Поддержать фонд', 'giveText': 'Реквизиты и способы сделать пожертвование.',
        'settings': 'Настройки', 'setName': 'Имя', 'save': 'Сохранить',
        'setPassword': 'Сменить пароль', 'currentPassword': 'Текущий пароль', 'changePassword': 'Сменить пароль',
        'myData': 'Мои данные', 'myDataText': 'Всё, что хранится в вашем кабинете, одним файлом.', 'downloadData': 'Скачать мои данные',
        'remove': 'Удалить кабинет', 'removeText': 'Кабинет и все его данные удалятся сразу. Вернуть их нельзя.', 'removeButton': 'Удалить навсегда',
        'privacyTitle': 'Как хранятся ваши данные',
        'privacy': [
            ('Кто отвечает', 'Фонд Optima Fide, Республика Молдова. Вопросы и просьбы: optimafide.info@gmail.com, +373 79 002 064.'),
            ('Что мы храним', 'Личный код, имя, если вы его указали, дату регистрации и дату последнего входа. Пароль и ключ восстановления хранятся только в зашифрованном виде, прочитать их мы не можем.'),
            ('Чего мы не просим', 'Почту, телефон, адрес, диагнозы и документы. Не пишите их в поле имени.'),
            ('Зачем', 'Чтобы кабинет открывался только вам. Основание: ваше согласие при регистрации. Отозвать его можно, удалив кабинет.'),
            ('Где и как долго', 'В базе данных Cloudflare, которая обслуживает наш сайт; серверы могут находиться за пределами Молдовы. Кабинет, в который не входили два года, удаляется. Для защиты от подбора пароля сохраняется отпечаток сетевого адреса. Через час он не нужен и стирается при следующем открытии кабинета кем-либо.'),
            ('Cookie', 'Один технический файл, который держит вход открытым 7 дней. Рекламы и слежения нет.'),
            ('Ваши права', 'Посмотреть, исправить, скачать и удалить данные можно в самом кабинете. Жалобу можно подать в Национальный центр по защите персональных данных: datepersonale.md.'),
            ('Если вам нет 16 лет', 'Кабинет пока не для вас, но помощь доступна: позвоните нам сами или вместе со взрослым, которому доверяете.'),
        ],
        'show': 'Показать', 'hide': 'Скрыть',
    },
    'ro': {
        'title': 'Contul meu', 'description': 'Autentificare și înregistrare în contul personal Optima Fide.',
        'back': 'Pe site-ul fundației', 'over': 'Spațiul dumneavoastră',
        'lead': 'Înregistrați-vă și primiți un cod personal. Nu este nevoie de e-mail sau telefon.',
        'loading': 'Se deschide contul…',
        'noscript': 'Contul personal are nevoie de JavaScript activat. Ne puteți suna oricând: +373 79 002 064.',
        'closedTitle': 'Contul personal se deschide în curând',
        'closedText': 'Acum contul personal nu este disponibil. Dacă aveți nevoie de ajutor, sunați-ne sau scrieți-ne.',
        'call': 'Sunați', 'tabRegister': 'Înregistrare', 'tabLogin': 'Autentificare',
        'registerTitle': 'Creați un cont', 'registerText': 'Codul se creează singur. Împreună cu parola, vă deschide contul.',
        'name': 'Cum să vă spunem', 'nameHint': 'Opțional. Puteți scrie doar prenumele sau un pseudonim.',
        'password': 'Alegeți o parolă', 'passwordHint': 'Cel puțin 10 caractere. Câteva cuvinte la rând sunt o alegere bună.',
        'agree': 'Am împlinit 16 ani și am citit', 'agreeLink': 'cum sunt păstrate datele mele',
        'register': 'Înregistrare',
        'loginTitle': 'Intrați în cont', 'loginText': 'Introduceți codul personal primit la înregistrare și parola.',
        'code': 'Cod personal', 'loginPassword': 'Parolă', 'login': 'Intrați', 'forgot': 'Ați uitat parola?',
        'recoverTitle': 'Parolă nouă', 'recoverText': 'Aveți nevoie de cheia de recuperare de pe cardul salvat la înregistrare.',
        'recovery': 'Cheie de recuperare', 'newPassword': 'Parolă nouă', 'recover': 'Schimbați parola și intrați', 'toLogin': 'Înapoi la autentificare',
        'savedOver': 'Salvați acum', 'savedTitle': 'Codul dumneavoastră personal',
        'savedText': 'Cu acest cod și cu parola intrați în cont.',
        'recoveryText': 'Vă ajută dacă uitați parola. O arătăm o singură dată, iar fundația nu are o copie.',
        'download': 'Descărcați cardul', 'copy': 'Copiați codul', 'savedCheck': 'Am salvat codul și cheia', 'enter': 'Mergeți la cont',
        'since': 'Cont deschis la', 'logout': 'Ieșiți', 'steps': 'De unde începeți',
        'helpTitle': 'Primiți ajutor', 'helpText': 'Spuneți-ne ce s-a întâmplat. Vă răspundem și vă arătăm primul pas.',
        'joinTitle': 'Deveniți voluntar', 'joinText': 'Vedeți unde este nevoie acum de timp și de ajutor.',
        'giveTitle': 'Susțineți fundația', 'giveText': 'Rechizite și modalități de a dona.',
        'settings': 'Setări', 'setName': 'Nume', 'save': 'Salvați',
        'setPassword': 'Schimbați parola', 'currentPassword': 'Parola actuală', 'changePassword': 'Schimbați parola',
        'myData': 'Datele mele', 'myDataText': 'Tot ce este păstrat în contul dumneavoastră, într-un singur fișier.', 'downloadData': 'Descărcați datele mele',
        'remove': 'Ștergeți contul', 'removeText': 'Contul și toate datele lui se șterg imediat. Nu pot fi recuperate.', 'removeButton': 'Ștergeți definitiv',
        'privacyTitle': 'Cum sunt păstrate datele dumneavoastră',
        'privacy': [
            ('Cine răspunde', 'Fundația Optima Fide, Republica Moldova. Întrebări și cereri: optimafide.info@gmail.com, +373 79 002 064.'),
            ('Ce păstrăm', 'Codul personal, numele, dacă l-ați scris, data înregistrării și data ultimei autentificări. Parola și cheia de recuperare sunt păstrate doar în formă criptată, noi nu le putem citi.'),
            ('Ce nu cerem', 'E-mail, telefon, adresă, diagnostice sau documente. Vă rugăm să nu le scrieți în câmpul pentru nume.'),
            ('De ce', 'Pentru ca acest cont să se deschidă doar pentru dumneavoastră. Temei: consimțământul dat la înregistrare. Îl puteți retrage ștergând contul.'),
            ('Unde și cât timp', 'În baza de date Cloudflare, care deservește site-ul nostru; serverele se pot afla în afara Moldovei. Contul în care nu s-a intrat doi ani este șters. Pentru protecția împotriva ghicirii parolei păstrăm o amprentă a adresei de rețea. După o oră nu mai este necesară și se șterge la următoarea deschidere a unui cont de către oricine.'),
            ('Cookie', 'Un singur fișier tehnic, care menține autentificarea 7 zile. Fără publicitate și fără urmărire.'),
            ('Drepturile dumneavoastră', 'Puteți vedea, corecta, descărca și șterge datele chiar în cont. Plângerile se depun la Centrul Național pentru Protecția Datelor cu Caracter Personal: datepersonale.md.'),
            ('Dacă nu aveți 16 ani', 'Contul nu este încă pentru dumneavoastră, dar ajutorul este disponibil: sunați-ne singuri sau împreună cu un adult de încredere.'),
        ],
        'show': 'Arată', 'hide': 'Ascunde',
    },
    'en': {
        'title': 'My account', 'description': 'Sign in to or create an Optima Fide personal account.',
        'back': 'Foundation website', 'over': 'Your space',
        'lead': 'Register and get a personal code. No email or phone number needed.',
        'loading': 'Opening your account…',
        'noscript': 'The personal account needs JavaScript. You can always call us: +373 79 002 064.',
        'closedTitle': 'Accounts are opening soon',
        'closedText': 'Personal accounts are not available right now. If you need help, please call or write to us.',
        'call': 'Call', 'tabRegister': 'Register', 'tabLogin': 'Sign in',
        'registerTitle': 'Create an account', 'registerText': 'Your code is made for you. Together with your password, it opens your account.',
        'name': 'What should we call you?', 'nameHint': 'Optional. A first name or a nickname is fine.',
        'password': 'Choose a password', 'passwordHint': 'At least 10 characters. A few words in a row work well.',
        'agree': 'I am 16 or older and have read', 'agreeLink': 'how my data is kept',
        'register': 'Register',
        'loginTitle': 'Sign in', 'loginText': 'Enter the personal code you got when you registered, and your password.',
        'code': 'Personal code', 'loginPassword': 'Password', 'login': 'Sign in', 'forgot': 'Forgot your password?',
        'recoverTitle': 'New password', 'recoverText': 'You will need the recovery key from the card you saved when you registered.',
        'recovery': 'Recovery key', 'newPassword': 'New password', 'recover': 'Change password and sign in', 'toLogin': 'Back to sign in',
        'savedOver': 'Save this now', 'savedTitle': 'Your personal code',
        'savedText': 'You sign in with this code and your password.',
        'recoveryText': 'It helps if you forget your password. We show it once, and the foundation has no copy.',
        'download': 'Download the card', 'copy': 'Copy the code', 'savedCheck': 'I have saved the code and the key', 'enter': 'Go to my account',
        'since': 'Account opened', 'logout': 'Sign out', 'steps': 'Where to start',
        'helpTitle': 'Get help', 'helpText': 'Tell us what happened. We will reply and suggest a first step.',
        'joinTitle': 'Volunteer', 'joinText': 'See where time and hands are needed now.',
        'giveTitle': 'Support the foundation', 'giveText': 'Bank details and ways to donate.',
        'settings': 'Settings', 'setName': 'Name', 'save': 'Save',
        'setPassword': 'Change password', 'currentPassword': 'Current password', 'changePassword': 'Change password',
        'myData': 'My data', 'myDataText': 'Everything kept in your account, in one file.', 'downloadData': 'Download my data',
        'remove': 'Delete account', 'removeText': 'The account and all its data are deleted at once. This cannot be undone.', 'removeButton': 'Delete for good',
        'privacyTitle': 'How your data is kept',
        'privacy': [
            ('Who is responsible', 'The Optima Fide foundation, Republic of Moldova. Questions and requests: optimafide.info@gmail.com, +373 79 002 064.'),
            ('What we keep', 'Your personal code, your name if you gave one, the date you registered and the date you last signed in. The password and the recovery key are kept only in scrambled form that we cannot read.'),
            ('What we do not ask for', 'Email, phone, address, diagnoses or documents. Please do not put them in the name field.'),
            ('Why', 'So that your account opens only for you. Legal basis: the consent you give when you register. You can withdraw it by deleting the account.'),
            ('Where and for how long', 'In a database at Cloudflare, which runs our website; its servers may be outside Moldova. An account nobody has signed in to for two years is deleted. To stop password guessing we keep a fingerprint of the network address. After an hour it is no longer needed and is erased the next time anyone opens the account page.'),
            ('Cookies', 'One technical cookie that keeps you signed in for 7 days. No advertising and no tracking.'),
            ('Your rights', 'You can see, correct, download and delete your data in the account itself. Complaints go to the National Center for Personal Data Protection: datepersonale.md.'),
            ('If you are under 16', 'The account is not for you yet, but help is: call us yourself or together with an adult you trust.'),
        ],
        'show': 'Show', 'hide': 'Hide',
    },
}


def markup(lang, t):
    t = {key: esc(value) if isinstance(value, str) else value for key, value in t.items()}
    home = route(lang)

    def password(key, label, complete, hint=''):
        described = f' aria-describedby="{key}-hint"' if hint else ''
        least = ' minlength="10"' if complete == 'new-password' else ''
        return (f'<div class="field"><label for="{key}">{label}</label><div class="ac-password">'
                f'<input id="{key}" name="{"next" if key == "set-next" else "password"}" type="password" autocomplete="{complete}"{least} maxlength="200" required{described}>'
                f'<button type="button" data-peek="{key}" data-show="{t["show"]}" data-hide="{t["hide"]}" aria-pressed="false">{t["show"]}</button></div>'
                + (f'<small id="{key}-hint">{hint}</small>' if hint else '') + '</div>')

    def code(key):
        return (f'<div class="field"><label for="{key}">{t["code"]}</label>'
                f'<input id="{key}" name="code" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="OF-XXXX-XXXX" maxlength="24" required></div>')

    def submit(label, kind='rh-gold-action'):
        return f'<p class="ac-message" role="alert" hidden></p><button class="{kind}" type="submit">{label}</button>'

    def step(key, href):
        return (f'<a class="ac-step" href="{home}{href}"><span class="ac-icon">{ICONS[key]}</span>'
                f'<strong>{t[key + "Title"]}</strong><span>{t[key + "Text"]}</span></a>')

    tabs = (f'<div class="ac-tabs"><button type="button" data-go="register">{t["tabRegister"]}</button>'
            f'<button type="button" data-go="login">{t["tabLogin"]}</button></div>')
    privacy = ''.join(f'<div><dt>{esc(term)}</dt><dd>{esc(text)}</dd></div>' for term, text in t['privacy'])
    return f'''<div class="foundation ac" id="account">
<section class="of-sub-hero of-sub-hero--plain ac-hero">
  <figure class="of-sub-media of-sub-media--plain" aria-hidden="true"></figure>
  <div class="of-sub-hero-copy">
    <a class="of-back" href="{home}"><span aria-hidden="true">←</span> {t['back']}</a>
    <p class="rh-over">{t['over']}</p>
    <h1>{t['title']}</h1>
    <p class="ac-lead">{t['lead']}</p>
  </div>
</section>
<div class="ac-body">
  <noscript><p class="ac-card">{t['noscript']}</p></noscript>
  <p class="ac-loading" data-view="loading" role="status" hidden>{t['loading']}</p>

  <section class="ac-card ac-narrow" data-view="closed" hidden>
    <h2 tabindex="-1">{t['closedTitle']}</h2><p>{t['closedText']}</p>
    <div class="ac-actions"><a class="rh-gold-action" href="tel:+37379002064">{t['call']} · +373 79 002 064</a>
    <a class="ac-quiet" href="https://t.me/optimafide_bot" target="_blank" rel="noopener noreferrer">Telegram</a></div>
  </section>

  <section class="ac-card ac-narrow" data-view="register" hidden>{tabs}
    <h2 tabindex="-1">{t['registerTitle']}</h2><p>{t['registerText']}</p>
    <form data-form="register" novalidate>
      <div class="field"><label for="reg-name">{t['name']}</label><input id="reg-name" name="name" maxlength="60" autocomplete="nickname" aria-describedby="reg-name-hint"><small id="reg-name-hint">{t['nameHint']}</small></div>
      {password('reg-password', t['password'], 'new-password', t['passwordHint'])}
      <div class="ac-agree"><input id="reg-agree" name="agreed" type="checkbox" required><span><label for="reg-agree">{t['agree']}</label> <a href="#account-privacy">{t['agreeLink']}</a></span></div>
      {submit(t['register'])}
    </form>
  </section>

  <section class="ac-card ac-narrow" data-view="login" hidden>{tabs}
    <h2 tabindex="-1">{t['loginTitle']}</h2><p>{t['loginText']}</p>
    <form data-form="login" novalidate>
      {code('log-code')}
      {password('log-password', t['loginPassword'], 'current-password')}
      {submit(t['login'])}
      <button class="ac-link" type="button" data-go="recover">{t['forgot']}</button>
    </form>
  </section>

  <section class="ac-card ac-narrow" data-view="recover" hidden>
    <h2 tabindex="-1">{t['recoverTitle']}</h2><p>{t['recoverText']}</p>
    <form data-form="recover" novalidate>
      {code('rec-code')}
      <div class="field"><label for="rec-key">{t['recovery']}</label><input id="rec-key" name="recovery" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" maxlength="40" required></div>
      {password('rec-password', t['newPassword'], 'new-password', t['passwordHint'])}
      {submit(t['recover'])}
      <button class="ac-link" type="button" data-go="login">{t['toLogin']}</button>
    </form>
  </section>

  <section class="ac-card ac-narrow ac-saved" data-view="saved" hidden>
    <p class="ac-over">{t['savedOver']}</p>
    <h2 tabindex="-1">{t['savedTitle']}</h2>
    <output class="ac-code" data-out="code"></output>
    <p>{t['savedText']}</p>
    <div class="ac-key"><strong>{t['recovery']}</strong><output data-out="recovery"></output><p>{t['recoveryText']}</p></div>
    <div class="ac-actions"><button class="rh-gold-action" type="button" data-do="card">{t['download']}</button>
    <button class="ac-quiet" type="button" data-do="copy">{t['copy']}</button></div>
    <p class="ac-message" role="status" hidden></p>
    <form data-form="saved"><div class="ac-agree"><input id="saved-check" type="checkbox" required><label for="saved-check">{t['savedCheck']}</label></div>
    <button class="ac-quiet" type="submit">{t['enter']}</button></form>
  </section>

  <div class="ac-home" data-view="home" hidden>
    <section class="ac-pass">
      <div><h2 tabindex="-1" data-out="hello"></h2><p>{t['since']} <span data-out="created"></span></p></div>
      <div class="ac-pass-code"><span>{t['code']}</span><output data-out="code"></output></div>
      <div class="ac-actions"><button type="button" data-do="copy">{t['copy']}</button><button type="button" data-do="logout">{t['logout']}</button></div>
      <p class="ac-message" role="status" hidden></p>
    </section>
    <section><h2>{t['steps']}</h2><div class="ac-steps">{step('help', '#contacte')}{step('join', '#volunteering')}{step('give', '#donatii')}</div></section>
    <section><h2>{t['settings']}</h2><div class="ac-settings">
      <details><summary>{t['setName']}</summary><form data-form="name" novalidate>
        <div class="field"><label for="set-name">{t['name']}</label><input id="set-name" name="name" maxlength="60" autocomplete="nickname"></div>{submit(t['save'])}</form></details>
      <details><summary>{t['setPassword']}</summary><form data-form="password" novalidate>
        {password('set-password', t['currentPassword'], 'current-password')}{password('set-next', t['newPassword'], 'new-password', t['passwordHint'])}{submit(t['changePassword'])}</form></details>
      <details><summary>{t['myData']}</summary><p>{t['myDataText']}</p><button class="ac-quiet" type="button" data-do="data">{t['downloadData']}</button></details>
      <details><summary>{t['remove']}</summary><p>{t['removeText']}</p><form data-form="delete" novalidate>
        {password('del-password', t['loginPassword'], 'current-password')}{submit(t['removeButton'], 'ac-danger')}</form></details>
    </div></section>
  </div>

  <details class="ac-privacy" id="account-privacy"><summary>{t['privacyTitle']}</summary><dl>{privacy}</dl></details>
</div>
</div>'''


def build_account():
    for lang in LANGS:
        t = TEXT[lang]
        page, main = shell(lang, 'account', f"{t['title']} · Optima Fide", t['description'], None)
        page.head.append(page.new_tag('meta', attrs={'name': 'robots', 'content': 'noindex'}))
        page.head.append(page.new_tag('link', rel='stylesheet', href='/assets/css/account.css'))
        for link in page.select('.header-account, .nav-account'):
            link['aria-current'] = 'page'
        main.append(frag(markup(lang, t)))
        page.body.append(page.new_tag('script', src='/assets/js/account.js', defer=''))
        save(page, lang, 'account')
