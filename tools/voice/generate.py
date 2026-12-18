#!/usr/bin/env python3
"""Records the app's voice on this Mac with a local model (no internet, no credits).

Run it through voice_record.command. What it does is chosen by tools/voice/job.json:
  {"job":"try"}      makes one sample of a few lines, to hear the voice before recording everything
  {"job":"record"}   records every line of tools/voice/lines.json

The voice is Kokoro (Apache 2.0, so it may be used in an app that earns money).
tools/voice/generate_omnivoice.py keeps the older OmniVoice version, whose weights are
CC-BY-NC and so cannot be shipped commercially.
"""
import json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, '..', '..', 'android', 'app', 'src', 'main', 'assets', 'voice')
RATE = 24000
DEFAULTS = {'model': 'mlx-community/Kokoro-82M-bf16', 'voice_en': 'hf_alpha', 'lang_en': 'a',
            'voice_hi': 'hf_alpha', 'lang_hi': 'h', 'pitch': 1.30, 'tempo': 0.90}

import numpy as np
import soundfile as sf

NUMBER_WORDS = {w: str(i) for i, w in enumerate(
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen '
    'seventeen eighteen nineteen twenty'.split())}


def plain(text):
    """The words of a line, stripped down, so that two spellings of the same thing match."""
    text = text.lower().replace('colour', 'color').replace('favourite', 'favorite')
    text = ''.join(ch if (ch.isalnum() or '\u0900' <= ch <= '\u097f') and ch not in '\u0964\u0965' else ' ' for ch in text)
    return ''.join(NUMBER_WORDS.get(w, w) for w in text.split())


def listener():
    """A speech recogniser, used to catch garbled clips: f(path, language) -> text."""
    import mlx_whisper
    return lambda p, lang=None: mlx_whisper.transcribe(
        p, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language=lang)['text'].strip()


def raise_pitch(a, pitch):
    """Plays the sound faster, which lifts the pitch into a child's voice. No time stretching, so
    nothing warbles: the model is asked to speak slowly and this brings the speed back up."""
    import shutil, tempfile
    with tempfile.TemporaryDirectory() as d:
        src, out = os.path.join(d, 'a.wav'), os.path.join(d, 'b.wav')
        sf.write(src, a, RATE)
        subprocess.run([shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', '-i', src,
                        '-af', 'asetrate=%d,aresample=%d' % (round(RATE * pitch), RATE),
                        '-ar', str(RATE), '-ac', '1', out], check=True)
        return sf.read(out, dtype='float32')[0]


def tidy(a):
    """Cuts the silence at both ends and brings every clip to the same loudness."""
    peak = float(np.abs(a).max()) if len(a) else 0.0
    if peak <= 0:
        return a
    hop = int(RATE * 0.02)
    frames = np.array([np.abs(a[i:i + hop]).max() for i in range(0, len(a), hop)])
    loud = np.nonzero(frames > max(0.01, 0.04 * peak))[0]
    if len(loud):
        a = a[max(0, (loud[0] - 3) * hop): (loud[-1] + 6) * hop]
    voiced = a[np.abs(a) > 0.05 * peak]
    rms = float(np.sqrt(np.mean(voiced ** 2))) if len(voiced) else peak
    a = a * min(0.16 / max(rms, 1e-6), 0.95 / peak)
    fade = min(len(a) // 4, int(RATE * 0.008))
    if fade:
        a[:fade] *= np.linspace(0, 1, fade)
        a[-fade:] *= np.linspace(1, 0, fade)
    return a.astype(np.float32)


def speaker(job):
    """Returns say(text, lang, take) -> (as the model said it, as a child). `take` 0,1,2 say the
    same words a little differently. The first is kept so that the speech recogniser can check the
    words at a normal pitch, where it hears far better than on a child's voice."""
    cfg = dict(DEFAULTS)
    cfg.update(job)
    from mlx_audio.tts.utils import load_model
    print('loading', cfg['model'], flush=True)
    model = load_model(cfg['model'])
    voices = {'en': (cfg['voice_en'], cfg['lang_en']), 'hi': (cfg['voice_hi'], cfg['lang_hi'])}
    # the model speaks this slowly; raising the pitch afterwards brings the speed back to cfg['tempo']
    slow = cfg['tempo'] / cfg['pitch']

    def say(text, lang, take=0):
        voice, code = voices.get(lang, voices['en'])
        words, pace = text, slow
        if take % 3 == 1:
            words = text.rstrip('!.?\u0964') + '.'
        elif take % 3 == 2:
            words = text.rstrip('!.?\u0964') + '!'
        # a short line drawled slowly comes out mangled, so later takes speak closer to normal
        if take >= 3:
            pace = min(1.0, slow * (1.18 if take < 6 else 1.35))
        parts = []
        for r in model.generate(text=words, voice=voice, speed=pace, lang_code=code, verbose=False):
            a = r.audio if hasattr(r, 'audio') else r
            parts.append(np.asarray(a, dtype=np.float32).squeeze())
        grown = tidy(np.concatenate(parts))
        return grown, tidy(raise_pitch(grown, cfg['pitch']))

    return say


def try_voice(job):
    """One sample of a few lines, so the voice can be heard before everything is recorded."""
    out = os.path.join(HERE, 'samples', 'alt')
    os.makedirs(out, exist_ok=True)
    say, hear = speaker(job), listener()
    lines = job.get('texts') or [
        ['Yay! Good job champ!', 'en'], ['A for Apple', 'en'], ['The answer is twelve.', 'en'],
        ['Find the red stars with a heart on them!', 'en'], ['Pop the circles!', 'en'],
        ['\u0932\u093e\u0932 \u0924\u093e\u0930\u0947 \u0922\u0942\u0901\u0922\u094b, \u091c\u093f\u0928 \u092a\u0930 \u0926\u093f\u0932 \u092c\u0928\u093e \u0939\u0948!', 'hi'],
        ['\u0936\u093e\u092c\u093e\u0936, \u092c\u0939\u0941\u0924 \u092c\u0922\u093c\u093f\u092f\u093e!', 'hi']]
    parts, one = [], os.path.join(out, 'one.wav')
    for text, lang in lines:
        grown, a = say(text, lang)
        sf.write(one, grown, RATE)
        print('%-45s heard: %s' % (text[:45], hear(one, lang)), flush=True)
        parts += [a, np.zeros(int(RATE * 0.5), dtype=np.float32)]
    os.remove(one)
    whole = np.concatenate(parts)
    sf.write(os.path.join(out, 'try.wav'), whole, RATE)
    ffmpeg(os.path.join(out, 'try.wav'), os.path.join(out, 'try.mp3'), '128k', 'libmp3lame')
    print('made samples/alt/try.mp3  %.1f seconds' % (len(whole) / RATE), flush=True)


def ffmpeg(src, dst, rate, codec):
    import shutil
    subprocess.run([shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', '-i', src,
                    '-ac', '1', '-c:a', codec, '-b:a', rate, dst], check=True)


def write_manifest(done):
    body = ',\n'.join('%s:%s' % (json.dumps(k, ensure_ascii=False), json.dumps(v['file']))
                      for k, v in sorted(done.items()) if os.path.exists(os.path.join(ASSETS, v['file'])))
    with open(os.path.join(ASSETS, 'manifest.js'), 'w', encoding='utf-8') as f:
        f.write('window.RC_VOICE={%s};\n' % body)


def record(job):
    import difflib, hashlib
    with open(os.path.join(HERE, 'lines.json'), encoding='utf-8') as f:
        lines = json.load(f)
    state = os.path.join(HERE, 'recorded.json')
    done = {}
    if os.path.exists(state):
        with open(state, encoding='utf-8') as f:
            done = json.load(f)
    keys = {l['key'] for l in lines}
    for k in [k for k in done if k not in keys]:      # a line the app no longer says
        old = os.path.join(ASSETS, done.pop(k)['file'])
        if os.path.exists(old):
            os.remove(old)
    redo = set(job.get('redo', []))
    redo |= {k for k, v in done.items() if v['score'] < job.get('redo_below', 0)}
    todo = [l for l in lines if l['key'] in redo or l['key'] not in done
            or not os.path.exists(os.path.join(ASSETS, done[l['key']]['file']))]
    todo = todo[:job.get('limit', len(todo))]
    print('%d lines, %d to record' % (len(lines), len(todo)), flush=True)
    raw = os.path.join(HERE, 'raw')
    os.makedirs(raw, exist_ok=True)
    os.makedirs(ASSETS, exist_ok=True)
    say, hear = speaker(job), listener()
    start = time.time()
    for n, line in enumerate(todo, 1):
        name = hashlib.sha1(line['key'].encode('utf-8')).hexdigest()[:12]
        limit = 2.0 + 0.9 * len(line['text'].split())
        best = None
        for take in range(job.get('takes', 3)):
            path = os.path.join(raw, '%s-%d.wav' % (name, take))
            check = os.path.join(raw, '%s-%d-check.wav' % (name, take))
            try:
                grown, a = say(line['text'], line['lang'], take)
                sf.write(path, a, RATE)
                sf.write(check, grown, RATE)
                heard = hear(check, line['lang'])
            except Exception as e:
                print('failed:', line['text'], e, flush=True)
                continue
            score = difflib.SequenceMatcher(None, plain(line['text']), plain(heard)).ratio()
            if len(a) / RATE > limit or len(a) < RATE * 0.25:
                score *= 0.5
            if best is None or score > best[0]:
                best = (score, path, heard, take)
            if score >= 0.85:
                break
        if best is None:
            continue
        score, path, heard, take = best
        ffmpeg(path, os.path.join(ASSETS, name + '.m4a'), '40k', 'aac')
        done[line['key']] = {'file': name + '.m4a', 'text': line['text'], 'score': round(score, 2),
                             'heard': heard, 'take': take}
        for f in os.listdir(raw):
            if f.startswith(name + '-'):
                os.remove(os.path.join(raw, f))
        if n % 25 == 0 or n == len(todo):
            with open(state, 'w', encoding='utf-8') as f:
                json.dump(done, f, ensure_ascii=False, indent=0)
            write_manifest(done)
            doubtful = sum(1 for v in done.values() if v['score'] < 0.6)
            left = (time.time() - start) / n * (len(todo) - n) / 60
            print('%d/%d  %.0f min so far, about %.0f min left, doubtful: %d'
                  % (n, len(todo), (time.time() - start) / 60, left, doubtful), flush=True)
    write_manifest(done)


if __name__ == '__main__':
    with open(os.path.join(HERE, 'job.json')) as f:
        job = json.load(f)
    name = job.pop('job', 'record')
    if name == 'try':
        try_voice(job)
    elif name == 'record':
        record(job)
    else:
        sys.exit('unknown job %r' % name)
