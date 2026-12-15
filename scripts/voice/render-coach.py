"""Makes the stand-in voice clips in scripts/voice/coach/ and packs them into
frontend/public/voice/coach/pack.json, the one file the app loads.

The stand-ins use Kokoro, a free open voice model (pip install kokoro-onnx soundfile; model files
kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx releases, path in KOKORO_DIR). A clip
that is not in standins.json is a real recording (Ronald's own voice): it is never overwritten,
only packed. To record a line, save it over its file (same name, mp3) and run this again.

Run from the repo root: python3 scripts/voice/render-coach.py
"""
import base64, hashlib, json, os, subprocess, sys
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE, LANG = 'bm_george', 'en-gb'   # a natural British male voice (no free Australian one)
OUT = 'scripts/voice/coach'
PACK = 'frontend/public/voice/coach/pack.json'
KDIR = os.environ.get('KOKORO_DIR', '/home/user/tts')
lines = json.loads(subprocess.run(['node', 'scripts/voice/coach-lines.mjs'], capture_output=True, text=True, check=True).stdout)
os.makedirs(OUT, exist_ok=True)
sp = os.path.join(OUT, 'standins.json')
standins = json.load(open(sp)) if os.path.exists(sp) else {}
K = None

def say_text(t):
    t = t.replace('push-ups', 'push ups')
    return t if t[-1:] in '.!?' else t + '.'

for l in lines:
    f, text = l['file'], l['text']
    mp = os.path.join(OUT, f + '.mp3')
    sig = hashlib.md5(f"{text}|{VOICE}|v1".encode()).hexdigest()
    if os.path.exists(mp) and f not in standins:
        continue                      # a real recording: keep it
    if os.path.exists(mp) and standins.get(f) == sig:
        continue                      # stand-in already made for this text
    if K is None:
        K = Kokoro(os.path.join(KDIR, 'kokoro-v1.0.onnx'), os.path.join(KDIR, 'voices-v1.0.bin'))
    lively = text.endswith('!') or text.startswith('Level') or text.startswith('Go')
    s, sr = K.create(say_text(text), voice=VOICE, speed=1.08 if lively else 1.0, lang=LANG)
    sf.write('/tmp/coach-clip.wav', s, sr)
    af = ('silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.02,areverse,'
          'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse,highpass=f=80,'
          'equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=4:release=80:makeup=2,alimiter=limit=0.92')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/coach-clip.wav', '-af', af, '-ac', '1', '-ar', '24000',
                    '-c:a', 'libmp3lame', '-b:a', '40k', mp], check=True)
    standins[f] = sig
    print('made', f)

json.dump(standins, open(sp, 'w'), indent=0, sort_keys=True)
known = {l['file'] for l in lines}
pack = {f: base64.b64encode(open(os.path.join(OUT, f + '.mp3'), 'rb').read()).decode() for f in sorted(known) if os.path.exists(os.path.join(OUT, f + '.mp3'))}
os.makedirs(os.path.dirname(PACK), exist_ok=True)
json.dump(pack, open(PACK, 'w'), separators=(',', ':'))
print('packed', len(pack), 'of', len(known), 'bytes', os.path.getsize(PACK),
      'recorded by Ronald', sum(1 for f in pack if f not in standins))
