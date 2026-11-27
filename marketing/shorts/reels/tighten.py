# Shortens every silence in the take to at most MAX_GAP seconds, cutting its
# middle, so a short keeps moving: out/voice.mp3 and out/alignment.json in,
# out/speech.wav and out/speech.json (the same alignment, moved) out.
# Run in a reel's folder: python3 ../tighten.py
import json, math, os, struct, subprocess, wave

MAX_GAP = float(os.environ.get('MAX_GAP', 0.5))
WINDOW = 0.02
FADE = 0.01

subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@44100', '-c', '1', 'out/voice.mp3', 'out/voice.wav'], check=True)
with wave.open('out/voice.wav') as source:
    rate = source.getframerate()
    samples = list(struct.unpack('<%dh' % source.getnframes(), source.readframes(source.getnframes())))

step = int(rate * WINDOW)
loudness = [math.sqrt(sum(x * x for x in samples[i:i + step]) / step) for i in range(0, len(samples) - step, step)]
quiet = [level < max(loudness) * 0.03 for level in loudness]
cuts, start = [], None
for i, q in enumerate(quiet + [False]):
    if q and start is None:
        start = i
    elif not q and start is not None:
        length = (i - start) * WINDOW
        if length > MAX_GAP:
            cuts.append((start * WINDOW + MAX_GAP / 2, i * WINDOW - MAX_GAP / 2))
        start = None

def moved(t):
    shift = 0
    for a, b in cuts:
        if t >= b: shift += b - a
        elif t > a: return a - shift
    return t - shift

kept, last = [], 0
fade = int(rate * FADE)
for a, b in cuts + [(len(samples) / rate, None)]:
    piece = samples[int(last * rate):int(a * rate)]
    if kept and piece:
        for k in range(min(fade, len(piece), len(kept))):
            w = k / fade
            piece[k] = int(kept[-fade + k] * (1 - w) + piece[k] * w) if len(kept) >= fade else piece[k]
        del kept[-min(fade, len(kept)):]
    kept += piece
    last = b if b is not None else last
with wave.open('out/speech.wav', 'w') as out:
    out.setnchannels(1); out.setsampwidth(2); out.setframerate(rate)
    out.writeframes(struct.pack('<%dh' % len(kept), *kept))

take = json.load(open('out/alignment.json'))
for key in ('character_start_times_seconds', 'character_end_times_seconds'):
    take['alignment'][key] = [moved(t) for t in take['alignment'][key]]
json.dump(take, open('out/speech.json', 'w'))
print('cut', ' '.join('%.2f-%.2f' % c for c in cuts), '| %.2f s -> %.2f s' % (len(samples) / rate, len(kept) / rate))
