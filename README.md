# leaogm.com.br

Personal site of Gabriel Leão Magalhães, junior software developer.

Routes (English and Portuguese):

| Page | English | Português |
|---|---|---|
| Home (choose résumé or products) | `/en` | `/pt` |
| Résumé | `/en/resume` | `/pt/curriculo` |
| Products | `/en/products` | `/pt/produtos` |

`/` sends visitors to `/pt` or `/en` based on their browser language. `/curriculo`, `/produtos`, `/resume` and `/products` redirect to the right page (see `vercel.json`).

## Editing

Plain HTML, CSS and JavaScript. The English pages are templates in `src/`; Portuguese texts live in `src/pt.json`, keyed by each element's `data-i18n`. After editing, rebuild the `en/` and `pt/` folders:

```
pip install beautifulsoup4
python3 tools/build.py
```

- `main.js`: WebGL animated background and scroll effects
- `style.css`: layout and styles
- `assets/cv/`: résumé PDFs (EN and PT)

Hosted on Vercel, no build settings needed (the generated pages are committed).
