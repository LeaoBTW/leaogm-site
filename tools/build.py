"""Build the static pages: python3 tools/build.py (run from the repo root).

English templates live in src/*.html. Every element with data-i18n gets its
Portuguese text from src/pt.json. Output: en/, pt/ and the root index.html.
"""
import json, pathlib, copy
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent
PT = json.loads((ROOT / 'src/pt.json').read_text(encoding='utf-8'))

ROUTES = {  # page -> (en path, pt path)
    'home': ('/en', '/pt'),
    'resume': ('/en/resume', '/pt/curriculo'),
    'products': ('/en/products', '/pt/produtos'),
}
CV = {'en': '/assets/cv/Gabriel-Leao-Magalhaes-Resume-EN.pdf', 'pt': '/assets/cv/Gabriel-Leao-Magalhaes-Curriculo-PT.pdf'}
META_PT = {
    'home': ('Gabriel Leão Magalhães · Desenvolvedor de Software', 'Desenvolvedor de software de Juiz de Fora. Veja meu currículo ou os produtos que construo.'),
    'resume': ('Gabriel Leão Magalhães · Desenvolvedor de Software Júnior', 'Desenvolvedor júnior: TypeScript, Python e dados. Disponível para trabalho remoto.'),
    'products': ('Produtos · Gabriel Leão Magalhães', 'Apps e ferramentas construídos por Gabriel Leão Magalhães.'),
}

def build(page, lang):
    html = (ROOT / f'src/{page}.html').read_text(encoding='utf-8')
    soup = BeautifulSoup(html, 'html.parser')
    i = 0 if lang == 'en' else 1
    other = 1 - i
    soup.html['lang'] = 'en' if lang == 'en' else 'pt-BR'
    url = 'https://leaogm.com.br' + ROUTES[page][i]
    soup.find('link', rel='canonical')['href'] = url
    soup.find('meta', property='og:url')['content'] = url
    head = soup.head
    for l, idx in (('en', 0), ('pt-BR', 1)):
        head.append(soup.new_tag('link', rel='alternate', hreflang=l, href='https://leaogm.com.br' + ROUTES[page][idx]))
    if lang == 'pt':
        title, desc = META_PT[page]
        soup.title.string = title
        soup.find('meta', attrs={'name': 'description'})['content'] = desc
        soup.find('meta', property='og:title')['content'] = title
        soup.find('meta', property='og:description')['content'] = desc
        missing = []
        for el in soup.select('[data-i18n]'):
            k = el['data-i18n']
            if k not in PT:
                missing.append(k); continue
            el.clear()
            el.append(BeautifulSoup(PT[k], 'html.parser'))
        if missing:
            raise SystemExit(f'{page}: missing PT keys {missing}')
        for el in soup.select('[aria-label="Ver em português"]'):
            el['aria-label'] = 'View in English'; el['hreflang'] = 'en'
    for el in soup.select('[data-link]'):
        target = el['data-link']
        el['href'] = ROUTES[page][other] if target == 'alt' else ROUTES[target][i]
        del el['data-link']
    if lang == 'pt':
        for el in soup.select('[data-wa]'):
            el['href'] = el['href'].split('?')[0] + '?text=' + ('Oi%20Gabriel!%20Vi%20seu%20site%20e%20quero%20um%20site%20para%20o%20meu%20neg%C3%B3cio.' if 'website%20for' in el['href'] else 'Oi%20Gabriel!%20Vi%20seu%20site%20e%20queria%20conversar%20sobre%20um%20projeto.')
    for el in soup.select('[data-wa]'):
        del el['data-wa']
    for el in soup.select('.cv-link'):
        el['href'] = CV[lang]
    out = ROOT / ROUTES[page][i].strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text('<!DOCTYPE html>\n' + str(soup).replace('<!DOCTYPE html>', '').lstrip(), encoding='utf-8')
    return out

for page in ROUTES:
    for lang in ('en', 'pt'):
        print('built', build(page, lang).relative_to(ROOT))
