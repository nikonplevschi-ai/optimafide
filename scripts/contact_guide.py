"""Build the direct-contact guide when online submissions are disabled."""
from bs4 import BeautifulSoup

COPY = {
    'ru': ('С чего начать?', 'Получить помощь и консультацию', 'Позвонить', 'Договориться о посещении центра', 'Обсудить партнёрство и сотрудничество', 'Расскажите о вашей организации или предложите совместный проект.', 'Написать фонду'),
    'ro': ('Cu ce să încep?', 'Ajutor și consiliere', 'Sunați-ne', 'Stabiliți o vizită la centru', 'Parteneriate și colaborare', 'Prezentați-ne organizația dumneavoastră sau propuneți un proiect comun.', 'Scrieți fundației'),
    'en': ('Where can I start?', 'Get help and advice', 'Call us', 'Arrange a visit to the centre', 'Discuss a partnership', 'Tell us about your organisation or suggest a project we could work on together.', 'Email the foundation')
}
ICONS = [
    'M3 4h18v12H9l-5 4v-4H3z M7 8h10 M7 12h6',
    'M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M8 16h3',
    'M3 8l5-3 4 2 4-2 5 3-4 6-4-3-3 2-3-2 M6 13l5 5 3 1 4-4',
]

def contact_guide(page, form, directory, lang):
    title, help_title, call, visit, partnership, invitation, email = COPY[lang]
    info = page.select_one('#contacte .reach-info')
    guide = page.new_tag('section', attrs={'class':'contact-guide','aria-labelledby':'contact-guide-heading'})
    heading = page.new_tag('h3', id='contact-guide-heading')
    heading.string = title
    guide.append(heading)
    for index, name in enumerate((help_title, visit, partnership)):
        row = page.new_tag('article', attrs={'class':'guide-row contact-help-card' if index==0 else 'guide-row'})
        svg = BeautifulSoup(f'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="{ICONS[index]}"/></svg>','html.parser').svg
        row.append(svg)
        body = page.new_tag('div')
        subheading = page.new_tag('h4')
        subheading.string = name
        body.append(subheading)
        if index==0:
            for selector in ['[data-i18n=contactMessageText]', '.contact-message-example', '.contact-message-actions']:
                body.append(info.select_one(selector).extract())
            action = page.new_tag('a',href=directory.select_one('a[href^="tel:"]')['href'])
            action.string = call
        elif index==1:
            body.append(info.select_one('[data-i18n=contactVisitText]').extract())
            action = info.select_one('[data-i18n=contactVisitButton]').extract()
        else:
            text = page.new_tag('p')
            text.string = invitation
            body.append(text)
            action = page.new_tag('a',href=directory.select_one('a[href^="mailto:"]')['href'])
            action.string = email
        action['class']='guide-contact-link'
        body.append(action)
        row.append(body)
        guide.append(row)
    info.decompose()
    form.replace_with(guide)
