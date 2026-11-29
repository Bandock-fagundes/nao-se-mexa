# Som curto do fim da instalação (≈2,6 s): batidas de coração graves + um rangido de madeira + respiração grave.
# Gera art/finish.wav (22050 Hz, mono, 16 bits). Só biblioteca padrão.
import math, random, struct, wave, os
SR = 22050
N = int(SR * 2.6)
random.seed(11)
out = [0.0] * N
def env(t, a, d):
    return 0.0 if t < 0 else (t / a if t < a else math.exp(-(t - a) / d))
# coração: duas batidas (tum-tum) × 2
for start in (0.10, 0.42, 1.15, 1.47):
    for i in range(int(SR * 0.35)):
        t = i / SR; n = int(start * SR) + i
        if n >= N: break
        f = 52 + 30 * math.exp(-t * 18)
        out[n] += 0.9 * env(t, 0.008, 0.09) * math.sin(2 * math.pi * f * t)
# rangido: tom que desliza com aspereza
s0 = int(0.75 * SR)
ph = 0.0
for i in range(int(SR * 0.55)):
    t = i / SR; n = s0 + i
    f = 340 + 90 * math.sin(t * 9) + 60 * t
    ph += 2 * math.pi * f / SR
    saw = (ph / math.pi % 2) - 1
    grit = 1 if (i // int(SR / (38 + 20 * math.sin(t * 5)))) % 2 else 0.35
    out[n] += 0.16 * saw * grit * env(t, 0.06, 0.25)
# respiração grave (ruído filtrado) no fim
lp = 0.0
for i in range(int(SR * 1.1)):
    t = i / SR; n = int(1.45 * SR) + i
    if n >= N: break
    lp += (random.uniform(-1, 1) - lp) * 0.035
    out[n] += 1.8 * lp * math.sin(math.pi * min(1, t / 1.1)) ** 2
# normaliza e fade
m = max(abs(v) for v in out) or 1
here = os.path.dirname(os.path.abspath(__file__))
with wave.open(os.path.join(here, 'art', 'finish.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    frames = bytearray()
    for i, v in enumerate(out):
        fade = min(1, (N - i) / (SR * 0.3))
        frames += struct.pack('<h', int(max(-1, min(1, v / m * 0.8 * fade)) * 32767))
    w.writeframes(bytes(frames))
print('ok')
