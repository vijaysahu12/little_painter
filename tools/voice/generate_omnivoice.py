#!/usr/bin/env python3
"""Records the app's voice on this Mac with the local OmniVoice model (no internet, no credits).

Run it through voice_record.command, which uses VoiceStudio's Python. What it does is chosen
by tools/voice/job.json:
  {"job":"design"}   makes a few child-voice candidates in tools/voice/samples/
  {"job":"boys"}     makes young-boy voices to choose from in tools/voice/samples/boy/
  {"job":"record"}   records every line of tools/voice/lines.json with tools/voice/ref.wav

Licence note: the OmniVoice model weights are published as CC-BY-NC (non-commercial).
"""
import json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('HF_HUB_OFFLINE', '1')

import numpy as np
import soundfile as sf
import torch

RATE = 24000


def load_model():
    from omnivoice import OmniVoice
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    dtype = torch.float16 if dev == 'mps' else torch.float32
    print('loading OmniVoice on', dev, flush=True)
    return OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map=dev, dtype=dtype)


def one(model, **kw):
    out = model.generate(**kw)
    a = out[0]
    a = a.detach().cpu().float().numpy() if hasattr(a, 'detach') else np.asarray(a, dtype=np.float32)
    return np.squeeze(a).astype(np.float32)


def pitch_hz(a, rate=RATE):
    """Median voice pitch, by autocorrelation on the louder frames. A young child is about 250-400 Hz."""
    size, hop = int(rate * 0.04), int(rate * 0.02)
    lo, hi = int(rate / 600), int(rate / 80)
    loud = np.percentile(np.abs(a), 95) * 0.25
    found = []
    for i in range(0, len(a) - size, hop):
        f = a[i:i + size] - a[i:i + size].mean()
        if np.abs(f).max() < loud:
            continue
        c = np.correlate(f, f, 'full')[size - 1:]
        if c[0] <= 0:
            continue
        part = c[lo:hi] / c[0]
        best = part.max()
        if best < 0.45:
            continue
        # the first strong peak, so that we do not pick half the pitch
        k = next((j for j in range(1, len(part) - 1)
                  if part[j] > 0.85 * best and part[j] >= part[j - 1] and part[j] >= part[j + 1]), None)
        if k is not None:
            found.append(rate / (k + lo))
    return float(np.median(found)) if found else 0.0


def listener():
    """A speech recogniser, used to catch garbled clips: f(path, language) -> text."""
    try:
        import mlx_whisper
        return lambda p, lang=None: mlx_whisper.transcribe(p, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language=lang)['text'].strip()
    except Exception as e:
        print('mlx_whisper not usable:', e, flush=True)
    from faster_whisper import WhisperModel
    m = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8')
    return lambda p, lang=None: ' '.join(x.text for x in m.transcribe(p, language=lang)[0]).strip()


TALK = "Yay! Wow, you did it, champ! I am so happy! Let's colour the big red apple together!"
CANDIDATES = [
    ('A-girl-indian', 'female, child, very high pitch, indian accent'),
    ('B-girl', 'female, child, very high pitch, american accent'),
    ('C-boy-indian', 'male, child, very high pitch, indian accent'),
    ('D-girl-british', 'female, child, high pitch, british accent'),
]


def design():
    model = load_model()
    out, made = os.path.join(HERE, 'samples'), []
    os.makedirs(out, exist_ok=True)
    for name, instruct in CANDIDATES:
        for take in (1, 2):
            torch.manual_seed(100 * take + len(made))
            t = time.time()
            a = one(model, text=TALK, instruct=instruct)
            path = os.path.join(out, '%s-take%d.wav' % (name, take))
            sf.write(path, a, RATE)
            made.append(path)
            print('%s  %.1fs audio in %.0fs  pitch %.0f Hz' % (os.path.basename(path), len(a) / RATE, time.time() - t, pitch_hz(a)), flush=True)
    hear = listener()
    for p in made:
        print(os.path.basename(p), 'heard:', hear(p, 'en'), flush=True)


# young-boy voices to choose from: (name, how the source voice is asked for or None for ref.wav, pitch factor)
# Asking the model for a "male, child" voice gives only noise, so a boy is made by shifting a voice that
# comes out clean: the recorded child voice down, or a teenage boy up.
BOYS = [
    ('1-boy-soft', None, 0.88),
    ('2-boy-deeper', None, 0.80),
    ('3-boy-from-male', 'male, teenager, high pitch, indian accent', 1.18),
]
# lines the app really says, used to preview each voice
PREVIEW = [('Yay! Good job champ!', 'en'), ("Great try! Let's play again!", 'en'), ('लाल तारे ढूँढो, जिन पर दिल बना है!', 'hi')]


def reshape(a, pitch, speed):
    """Changes the pitch by the factor `pitch` and leaves the talking speed at `speed` times the original."""
    import shutil, tempfile
    with tempfile.TemporaryDirectory() as d:
        src, out = os.path.join(d, 'a.wav'), os.path.join(d, 'b.wav')
        sf.write(src, a, RATE)
        subprocess.run([shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', '-i', src,
                        '-af', 'asetrate=%d,aresample=%d,atempo=%.4f' % (RATE * pitch, RATE, speed / pitch), out], check=True)
        return sf.read(out, dtype='float32')[0]


def boys(job):
    """Writes a preview per voice to tools/voice/samples/boy/. The app is not touched."""
    import difflib
    speed = job.get('speed', 0.85)
    model, hear = load_model(), listener()
    out = os.path.join(HERE, 'samples', 'boy')
    os.makedirs(out, exist_ok=True)
    line_path = os.path.join(out, 'line.wav')

    def match(text, a, lang):
        sf.write(line_path, a, RATE)
        return difflib.SequenceMatcher(None, plain(text), plain(hear(line_path, lang))).ratio()

    for name, instruct, pitch in BOYS:
        ref = os.path.join(HERE, 'ref.wav')
        if instruct:
            ref, best = os.path.join(out, name + '-ref.wav'), None
            for seed in range(1, 9):
                torch.manual_seed(seed)
                a = tidy(one(model, text=TALK, instruct=instruct))
                score = match(TALK, a, 'en')
                print(name, 'seed', seed, 'match %.2f pitch %.0f Hz' % (score, pitch_hz(a)), flush=True)
                if best is None or score > best[0]:
                    best = (score, a)
                if score >= 0.95:
                    break
            if best[0] < 0.8:
                print('SKIPPED', name, 'no clean source voice', flush=True)
                continue
            sf.write(ref, best[1], RATE)
        parts, worst = [], 1.0
        for text, lang in PREVIEW:
            clip = None
            for seed in range(1, 6):
                torch.manual_seed(seed)
                a = tidy(reshape(one(model, text=text, ref_audio=ref, ref_text=TALK), pitch, speed))
                score = match(text, a, lang)
                if clip is None or score > clip[0]:
                    clip = (score, a)
                if score >= 0.85:
                    break
            worst = min(worst, clip[0])
            print(name, 'line match %.2f: %s' % (clip[0], text), flush=True)
            parts += [clip[1], np.zeros(int(RATE * 0.6), dtype=np.float32)]
        whole = np.concatenate(parts)
        sf.write(os.path.join(out, name + '.wav'), whole, RATE)
        print('READY', name, 'pitch %.0f Hz, weakest line match %.2f' % (pitch_hz(whole), worst), flush=True)
    if os.path.exists(line_path):
        os.remove(line_path)


ASSETS = os.path.join(HERE, '..', '..', 'android', 'app', 'src', 'main', 'assets', 'voice')
NUMBER_WORDS = {w: str(i) for i, w in enumerate(
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen '
    'seventeen eighteen nineteen twenty'.split())}


def plain(text):
    text = text.lower().replace('colour', 'color').replace('favourite', 'favorite')
    text = ''.join(ch if (ch.isalnum() or '\u0900' <= ch <= '\u097f') and ch not in '\u0964\u0965' else ' ' for ch in text)
    return ''.join(NUMBER_WORDS.get(w, w) for w in text.split())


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


def write_manifest(done):
    body = ',\n'.join('%s:%s' % (json.dumps(k, ensure_ascii=False), json.dumps(v['file']))
                      for k, v in sorted(done.items()) if os.path.exists(os.path.join(ASSETS, v['file'])))
    with open(os.path.join(ASSETS, 'manifest.js'), 'w', encoding='utf-8') as f:
        f.write('window.RC_VOICE={%s};\n' % body)


def record(job):
    import difflib, hashlib, shutil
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
    ffmpeg = shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg'
    raw = os.path.join(HERE, 'raw')
    os.makedirs(raw, exist_ok=True)
    os.makedirs(ASSETS, exist_ok=True)
    ref = os.path.join(HERE, 'ref.wav')
    model, hear = load_model(), listener()
    start = time.time()
    for n, line in enumerate(todo, 1):
        name = hashlib.sha1(line['key'].encode('utf-8')).hexdigest()[:12]
        ends = line['text'][-1] in '.!?\u0964'
        limit = 2.0 + 0.8 * len(line['text'].split())
        best = None
        first = job.get('seed', 1)
        for seed in range(first, first + 8):
            # a single word can come out wrong, so try it with other punctuation too
            say = line['text'] if ends else line['text'] + '!.'[(seed - first) % 2]
            try:
                torch.manual_seed(seed)
                a = tidy(one(model, text=say, ref_audio=ref, ref_text=TALK))
                path = os.path.join(raw, '%s-%d.wav' % (name, seed))
                sf.write(path, a, RATE)
                heard = hear(path, line['lang'])
            except Exception as e:
                print('failed:', line['text'], e, flush=True)
                continue
            score = difflib.SequenceMatcher(None, plain(line['text']), plain(heard)).ratio()
            if len(a) / RATE > limit or len(a) < RATE * 0.25:
                score *= 0.5
            if best is None or score > best[0]:
                best = (score, path, heard, seed)
            if score >= 0.85 or (seed - first >= 3 and best[0] >= 0.6 and len(line['text'].split()) > 2):
                break
        if best is None:
            continue
        score, path, heard, seed = best
        subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', path, '-ac', '1', '-c:a', 'aac', '-b:a', '40k',
                        os.path.join(ASSETS, name + '.m4a')], check=True)
        done[line['key']] = {'file': name + '.m4a', 'text': line['text'], 'score': round(score, 2), 'heard': heard, 'seed': seed}
        for f in os.listdir(raw):
            if f.startswith(name + '-'):
                os.remove(os.path.join(raw, f))
        if n % 20 == 0 or n == len(todo):
            with open(state, 'w', encoding='utf-8') as f:
                json.dump(done, f, ensure_ascii=False, indent=0)
            write_manifest(done)
            doubtful = sum(1 for v in done.values() if v['score'] < 0.6)
            print('%d/%d  %.0f min  doubtful so far: %d' % (n, len(todo), (time.time() - start) / 60, doubtful), flush=True)
    write_manifest(done)


if __name__ == '__main__':
    with open(os.path.join(HERE, 'job.json')) as f:
        job = json.load(f)
    if job['job'] == 'check':
        # writes down what a speech recogniser hears in each file, to catch garbled clips
        hear = listener()
        for p in job['files']:
            print(p, 'heard:', hear(os.path.join(HERE, p), 'en'), flush=True)
    elif job['job'] == 'design':
        design()
    elif job['job'] == 'boys':
        boys(job)
    else:
        record(job)
