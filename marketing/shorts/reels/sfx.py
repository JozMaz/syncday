# The small sounds the reels cue, made from sine waves and noise so they are
# ours to use: python3 sfx.py writes out/sfx/<name>.wav (44.1 kHz mono).
import math, os, random, struct, wave

RATE = 44100
random.seed(7)


def tone(freq, length, decay, level=1.0, bend=0.0):
    """A sine at `freq` Hz falling away over `decay` seconds, sliding by `bend` Hz."""
    out, phase = [], 0.0
    for i in range(int(RATE * length)):
        t = i / RATE
        phase += 2 * math.pi * (freq + bend * t / length) / RATE
        out.append(level * math.sin(phase) * math.exp(-t / decay) * min(1, t / 0.002))
    return out


def noise(length, shape, smooth):
    """Noise under the envelope `shape(t)`, softened by a one-pole low-pass of `smooth(t)` (0..1)."""
    out, low = [], 0.0
    for i in range(int(RATE * length)):
        t = i / RATE
        low += smooth(t) * (random.uniform(-1, 1) - low)
        out.append(low * shape(t))
    return out


def mix(*layers):
    size = max(len(layer) for layer in layers)
    return [sum(layer[i] for layer in layers if i < len(layer)) for i in range(size)]


def at(delay, samples):
    return [0.0] * int(RATE * delay) + samples


def ding():
    return mix(tone(1318.5, 0.6, 0.16, 0.5), tone(2637, 0.4, 0.07, 0.12), at(0.09, tone(1975.5, 0.7, 0.2, 0.55)), at(0.09, tone(3951, 0.4, 0.06, 0.1)))


def buzz():
    def pulses(t):
        return 1.0 if (t % 0.2) < 0.13 else 0.0
    return [0.5 * pulses(i / RATE) * (math.sin(2 * math.pi * 172 * i / RATE) + 0.35 * math.sin(2 * math.pi * 344 * i / RATE)) for i in range(int(RATE * 0.4))]


def tick():
    return mix(tone(2600, 0.04, 0.008, 0.45), noise(0.02, lambda t: 0.3 * math.exp(-t / 0.004), lambda t: 0.6))


def pop():
    return tone(380, 0.09, 0.03, 0.8, bend=700)


def tap():
    return mix(tone(1150, 0.05, 0.012, 0.5), noise(0.03, lambda t: 0.5 * math.exp(-t / 0.006), lambda t: 0.35))


def whoosh():
    length = 0.7
    return noise(length, lambda t: 0.9 * math.sin(math.pi * t / length) ** 2, lambda t: 0.04 + 0.5 * (t / length) ** 2)


def impact():
    return mix(tone(70, 0.9, 0.22, 1.0, bend=-30), noise(0.25, lambda t: 0.8 * math.exp(-t / 0.05), lambda t: 0.08))


def swell():
    length = 1.2
    return noise(length, lambda t: 0.7 * (t / length) ** 3, lambda t: 0.08 + 0.7 * (t / length) ** 2)


def write(name, samples):
    peak = max(abs(s) for s in samples) or 1
    gain = 0.89 / peak
    with wave.open(f'out/sfx/{name}.wav', 'w') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(struct.pack('<%dh' % len(samples), *(int(s * gain * 32767) for s in samples)))


os.makedirs('out/sfx', exist_ok=True)
for make in (ding, buzz, tick, pop, tap, whoosh, impact, swell):
    write(make.__name__, make())
print('wrote', ', '.join(f.split('.')[0] for f in sorted(os.listdir('out/sfx'))))
