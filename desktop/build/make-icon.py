# Gera o ícone do app (olho da criatura): icon.png 1024, icon.ico (16–256) e icons/ para Linux.
from PIL import Image, ImageDraw, ImageFilter
import math, os
S = 1024
def eye_mask(size, w, h, cx, cy):
    m = Image.new('L', (size, size), 0); d = ImageDraw.Draw(m)
    pts = []
    for i in range(361):
        t = math.radians(i)
        x = cx + w * math.cos(t)
        y = cy + h * math.sin(t) * (abs(math.sin(t)) ** 0.35)  # amêndoa pontuda
        pts.append((x, y))
    d.polygon(pts, fill=255); return m
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
# fundo: quadrado arredondado preto com brilho vermelho escuro
bg = Image.new('RGBA', (S, S), (0, 0, 0, 0)); bd = ImageDraw.Draw(bg)
bd.rounded_rectangle((24, 24, S - 24, S - 24), radius=200, fill=(10, 6, 6, 255), outline=(90, 20, 16, 255), width=10)
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
gd.ellipse((140, 280, S - 140, S - 280), fill=(150, 20, 10, 170))
glow = glow.filter(ImageFilter.GaussianBlur(90))
clip = Image.new('L', (S, S), 0); ImageDraw.Draw(clip).rounded_rectangle((24, 24, S - 24, S - 24), radius=200, fill=255)
bg.alpha_composite(Image.composite(glow, Image.new('RGBA', (S, S), (0, 0, 0, 0)), clip))
img.alpha_composite(bg)
cx, cy = S // 2, S // 2 + 10
mask = eye_mask(S, 360, 215, cx, cy)
# esclera amarelada com veias
scl = Image.new('RGBA', (S, S), (226, 212, 180, 255)); sd = ImageDraw.Draw(scl)
import random; random.seed(7)
for _ in range(26):
    a = random.uniform(0, 2 * math.pi); r0 = 340; x, y = cx + r0 * math.cos(a), cy + 200 * math.sin(a)
    for _ in range(9):
        nx = x + (cx - x) * 0.12 + random.uniform(-14, 14); ny = y + (cy - y) * 0.12 + random.uniform(-14, 14)
        sd.line((x, y, nx, ny), fill=(170, 30, 25, 255), width=random.choice([3, 4, 5])); x, y = nx, ny
shade = Image.new('L', (S, S), 0); ImageDraw.Draw(shade).ellipse((cx - 420, cy - 300, cx + 420, cy + 300), fill=0)
scl = scl.filter(ImageFilter.GaussianBlur(1.2))
# vinheta da esclera (bordas escuras)
vig = Image.new('RGBA', (S, S), (0, 0, 0, 0)); vd = ImageDraw.Draw(vig)
for i in range(40):
    k = i / 40; vd.ellipse((cx - 360 * (1 - k * 0.5), cy - 215 * (1 - k * 0.5), cx + 360 * (1 - k * 0.5), cy + 215 * (1 - k * 0.5)), outline=None)
edge = mask.filter(ImageFilter.GaussianBlur(40)); inv = Image.eval(edge, lambda v: 255 - v)
dark = Image.new('RGBA', (S, S), (60, 10, 8, 255)); scl = Image.composite(dark, scl, Image.eval(inv, lambda v: min(255, int(v * 1.6))))
# íris vermelha + pupila em fenda
ir = Image.new('RGBA', (S, S), (0, 0, 0, 0)); idr = ImageDraw.Draw(ir)
R = 185
for i in range(R, 0, -2):
    t = i / R; col = (int(120 + 110 * (1 - t)), int(10 + 30 * (1 - t) ** 2), int(8), 255)
    idr.ellipse((cx - i, cy - i, cx + i, cy + i), fill=col)
idr.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(30, 0, 0, 255), width=14)
idr.ellipse((cx - 38, cy - 165, cx + 38, cy + 165), fill=(5, 0, 0, 255))
idr.ellipse((cx - 120, cy - 120, cx - 60, cy - 60), fill=(255, 235, 220, 200))
scl.alpha_composite(ir)
eye = Image.new('RGBA', (S, S), (0, 0, 0, 0)); eye.paste(scl, (0, 0), mask)
# pálpebra/contorno
od = ImageDraw.Draw(eye)
img.alpha_composite(eye)
lid = eye_mask(S, 372, 228, cx, cy); lid_edge = Image.eval(lid, lambda v: v) ; ring = Image.new('RGBA', (S, S), (20, 4, 4, 255))
ringmask = Image.composite(lid, Image.new('L', (S, S), 0), Image.eval(mask, lambda v: 255 - v))
img.paste(ring, (0, 0), ringmask)
img.save('icon.png')
img.resize((512, 512), Image.LANCZOS).save('icon-512.png')
img.save('icon.ico', sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
os.makedirs('icons', exist_ok=True)
for sz in (16, 32, 48, 64, 128, 256, 512):
    img.resize((sz, sz), Image.LANCZOS).save(f'icons/{sz}x{sz}.png')
print('ok')
