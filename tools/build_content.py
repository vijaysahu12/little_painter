#!/usr/bin/env python3
"""Check the lesson files in content_src/ and write the class packs the app loads.

    python3 tools/build_content.py [--src content_src] [--out android/.../assets/content]

Source files are  <src>/g<class>/<subject>/<topic>.json.  Nothing is written
unless every topic passes."""
import argparse, json, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SUBJECTS = ('maths', 'science', 'english', 'gk')
ANGLES = ('journey', 'everyday', 'mystery')
PUPPETS = ('girl', 'boy', 'woman', 'man', 'grandmother', 'grandfather', 'detective')
POSES = ('stand', 'walk', 'wave', 'think', 'cheer')
BACKGROUNDS = ('home', 'school', 'city', 'village', 'mountains', 'river', 'market',
               'office', 'bus', 'train', 'park', 'night')


def limits(grade):
    """(fewest panels, most panels, caption length, typed letters, typed words)"""
    if grade <= 2:
        return 5, 7, 60, 8, 1
    if grade <= 5:
        return 6, 8, 90, 16, 2
    return 7, 10, 140, 24, 4


class Bad(Exception):
    pass


def need(ok, why):
    if not ok:
        raise Bad(why)


def unique(items, what):
    ids = [i.get('id') for i in items]
    need(all(ids), '%s without an id' % what)
    for i in ids:
        need(ids.count(i) == 1, 'duplicate %s id %s' % (what, i))


def one_blank(text, where):
    need(isinstance(text, str) and len(re.findall(r'_{2,}', text)) == 1 and '____' in text,
         '%s must contain ____ exactly once' % where)


def check_topic(t):
    need(re.match(r'^[a-z0-9-]+$', t.get('id', '')), 'id must be small letters, digits and -')
    grade = t.get('grade')
    need(isinstance(grade, int) and 1 <= grade <= 10, 'grade must be 1 to 10')
    need(t.get('subject') in SUBJECTS, 'unknown subject %r' % t.get('subject'))
    need(t.get('title', {}).get('en'), 'title.en is missing')
    facts = t.get('facts')
    need(isinstance(facts, dict) and facts, 'no facts')
    fewest, most, caption, letters, words = limits(grade)

    questions = t.get('questions') or []
    need(questions, 'no questions')
    unique(questions, 'question')
    stories = t.get('stories') or []
    need(1 <= len(stories) <= 3, 'a topic has 1 to 3 stories')
    unique(stories, 'story')
    story_ids = [s['id'] for s in stories]

    tested = set()
    for q in questions:
        where = 'question %s' % q['id']
        need(q.get('fact') in facts, '%s: unknown fact %r' % (where, q.get('fact')))
        tested.add(q['fact'])
        one_blank(q.get('text', {}).get('en'), where)
        for story, text in q.get('textByStory', {}).items():
            need(story in story_ids, '%s: textByStory names unknown story %s' % (where, story))
            one_blank(text.get('en'), '%s for story %s' % (where, story))
        answer = q.get('answer')
        need(isinstance(answer, str) and answer.strip(), '%s: no answer' % where)
        if q.get('type') == 'mcq':
            options = q.get('options') or []
            need(len(options) == 4 and len(set(o.strip().lower() for o in options)) == 4 and answer in options,
                 '%s: needs 4 different options including the answer' % where)
        elif q.get('type') == 'recall':
            need(answer.isdigit() and len(answer) <= letters
                 or re.match(r'^[A-Za-z]+( [A-Za-z]+)*$', answer) and len(answer) <= letters and len(answer.split()) <= words,
                 '%s: "%s" cannot be typed on the keypad (letters or digits only, %d characters, %d words)'
                 % (where, answer, letters, words))
        else:
            raise Bad('%s: type must be mcq or recall' % where)

    for s in stories:
        where = 'story %s' % s['id']
        need(s.get('angle') in ANGLES, '%s: unknown angle %r' % (where, s.get('angle')))
        need(s.get('title', {}).get('en'), '%s: title.en is missing' % where)
        panels = s.get('panels') or []
        need(fewest <= len(panels) <= most, '%s: %d panels, class %d needs %d to %d'
             % (where, len(panels), grade, fewest, most))
        taught = set()
        for n, p in enumerate(panels, 1):
            at = '%s panel %d' % (where, n)
            need(p.get('bg') in BACKGROUNDS, '%s: unknown background %r' % (at, p.get('bg')))
            for a in p.get('actors', []):
                need(a.get('puppet') in PUPPETS, '%s: unknown puppet %r' % (at, a.get('puppet')))
                need(a.get('pose') in POSES, '%s: unknown pose %r' % (at, a.get('pose')))
            text = p.get('caption', {}).get('en', '')
            need(0 < len(text) <= caption, '%s: caption has %d characters, limit %d' % (at, len(text), caption))
            for f in p.get('facts', []):
                need(f in facts, '%s: unknown fact %r' % (at, f))
                taught.add(f)
        for f in sorted(tested - taught):
            raise Bad('%s never teaches fact %s, which a question tests' % (where, f))


# games keep their own content beside the lessons: <src>/<game>/<file>.json -> <out>/<game>.js
GAMES = {'crossword': ('puzzles.json', 'RC_CROSSWORD'), 'detective': ('cases.json', 'RC_DETECTIVE'),
         'folk': ('designs.json', 'RC_FOLK'), 'art': ('pictures.json', 'RC_ART')}


def read_games(src):
    out = {}
    for game, (name, var) in GAMES.items():
        path = os.path.join(src, game, name)
        if not os.path.exists(path):
            continue
        try:
            with open(path, encoding='utf-8') as f:
                out[game + '.js'] = 'window.%s=%s;\n' % (var, js(json.load(f)))
        except ValueError as e:
            sys.exit('%s: %s' % (path, e))
    return out


def read_topics(src):
    topics, seen = [], {}
    for folder, dirs, files in os.walk(src):
        dirs[:] = sorted(d for d in dirs if d not in GAMES)
        for name in sorted(files):
            if not name.endswith('.json'):
                continue
            path = os.path.join(folder, name)
            topic = {}
            try:
                with open(path, encoding='utf-8') as f:
                    topic = json.load(f)
                check_topic(topic)
                need(topic['id'] not in seen, 'duplicate topic id, also in %s' % seen.get(topic['id']))
            except (Bad, ValueError, AttributeError, TypeError, KeyError) as e:
                sys.exit('%s [%s]: %s' % (path, topic.get('id', '?') if isinstance(topic, dict) else '?', e))
            seen[topic['id']] = path
            topics.append(topic)
    return topics


def js(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=os.path.join(ROOT, 'content_src'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'android/app/src/main/assets/content'))
    args = ap.parse_args()

    topics = sorted(read_topics(args.src), key=lambda t: (t['grade'], t['subject'], t.get('order', 0), t['id']))
    packs, manifest = {}, []
    for t in topics:
        pack = 'g%d-%s' % (t['grade'], t['subject'])
        packs.setdefault(pack, []).append(t)
        manifest.append({'id': t['id'], 'pack': pack, 'grade': t['grade'], 'subject': t['subject'],
                         'order': t.get('order', 0), 'title': t['title']})

    os.makedirs(args.out, exist_ok=True)
    files = {pack + '.js': 'RC.content.addPack(%s);\n' % js({'id': pack, 'topics': ts}) for pack, ts in packs.items()}
    files.update(read_games(args.src))
    files['manifest.js'] = 'RC.content.setManifest(%s);\n' % js(manifest)
    for name, text in files.items():
        with open(os.path.join(args.out, name), 'w', encoding='utf-8') as f:
            f.write(text)
    print('%d topic(s), %d pack(s) -> %s' % (len(topics), len(packs), args.out))


if __name__ == '__main__':
    main()
