#!/usr/bin/env python3
"""Puts the app's modules into the shared index.html. Run after editing anything in modules/
or games/shooting_star/:

    python3 tools/build.py [path/to/index.html]

Each module folder may hold core.js (logic, tested with node), puppets.js (art), ui.js, ui.css and ui.html.
Every part goes between its own RC-<NAME>-... markers, so running the build again is safe."""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'android/app/src/main/assets/index.html')
MODULES = ['voice', 'folk', 'art', 'shell', 'guide', 'quiz', 'story', 'learn', 'crossword', 'detective']          # load order

CSS_ANCHOR = '</style>'
HTML_ANCHOR = '\n<script>\n/* ==========='
JS_ANCHOR = '/* Android back button: returns true'
INIT_ANCHOR = '\n</script>\n</body>'
INIT_LINE = '\nRC.init(); /* RC-INIT */'


def read(module, name):
    path = os.path.join(ROOT, 'modules', module, name)
    if not os.path.exists(path):
        return ''
    text = open(path, encoding='utf-8').read()
    # the export line is only for node tests
    text = re.sub(r"(?m)^if\(typeof module!=='undefined'\)module\.exports=.*$", '', text)
    return text.strip()


def put(page, begin, end, content, anchor):
    """Replace the block between the markers, or add it just before the anchor."""
    if begin in page:
        a = page.index(begin)
        b = page.index(end) + len(end)
        return page[:a] + begin + '\n' + content + '\n' + end + page[b:]
    if not content:
        return page
    i = page.index(anchor)
    return page[:i] + begin + '\n' + content + '\n' + end + '\n' + page[i:]


def build(path):
    subprocess.run([sys.executable, os.path.join(ROOT, 'games/shooting_star/build.py'), path],
                   check=True, stdout=subprocess.DEVNULL)
    page = open(path, encoding='utf-8').read()
    for m in MODULES:
        up = m.upper()
        page = put(page, '/* RC-%s-CSS-BEGIN */' % up, '/* RC-%s-CSS-END */' % up, read(m, 'ui.css'), CSS_ANCHOR)
        page = put(page, '<!-- RC-%s-HTML-BEGIN -->' % up, '<!-- RC-%s-HTML-END -->' % up, read(m, 'ui.html'), HTML_ANCHOR)
    # all logic first, then all screens
    for part, names in (('CORE', ('core.js', 'puppets.js')), ('UI', ('ui.js',))):
        for m in MODULES:
            up = m.upper()
            code = '\n'.join(filter(None, (read(m, n) for n in names)))
            page = put(page, '/* RC-%s-%s-BEGIN */' % (up, part), '/* RC-%s-%s-END */' % (up, part), code, JS_ANCHOR)
    if 'RC-INIT' not in page and 'RC-SHELL-UI-BEGIN' in page:
        i = page.rindex(INIT_ANCHOR)
        page = page[:i] + INIT_LINE + page[i:]
    open(path, 'w', encoding='utf-8').write(page)
    return len(page)


if __name__ == '__main__':
    print('ok', build(sys.argv[1] if len(sys.argv) > 1 else INDEX))
