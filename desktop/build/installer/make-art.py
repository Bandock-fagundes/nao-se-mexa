# Gera a arte do instalador do Windows (NSIS): fundos de página 497x314 (tamanho da área da janela do Modern UI a 96 DPI),
# cabeçalho 150x57, barras laterais 164x314 e o ícone do desinstalador.
# Fontes e artes de origem ficam em desktop/build/installer/src/ (cópias das artes do jogo e das fontes dos posts).
# Uso: python3 make-art.py   (Pillow)
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
import os, math, random

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, 'art')
os.makedirs(OUT, exist_ok=True)
W, H = 497, 314
S = 3                      # desenha em 3x e reduz (texto e bordas nítidos)
BONE = (232, 220, 196)
DIM = (176, 160, 140)
RED = (196, 28, 22)
GOLD = (216, 168, 64)
VERSION = os.environ.get('NSM_VERSION', '1.0.0')

def font(name, px):
    return ImageFont.truetype(os.path.join(SRC, 'fonts', name), px * S)
CREEP = 'Creepster.ttf'; FELL = 'IMFeENsc28P.ttf'; ELITE = 'SpecialElite-Regular.ttf'; CINZEL = 'Cinzel.ttf'

def load(name):
    return Image.open(os.path.join(SRC, name)).convert('RGB')

def cover(img, w, h, fx=0.5, fy=0.5):
    """recorta para preencher w×h mantendo proporção; fx/fy = foco (0..1)"""
    r = max(w / img.width, h / img.height)
    im = img.resize((math.ceil(img.width * r), math.ceil(img.height * r)), Image.LANCZOS)
    x = int((im.width - w) * fx); y = int((im.height - h) * fy)
    return im.crop((x, y, x + w, y + h))

def hgrad(w, h, stops):
    """máscara L com gradiente horizontal: stops = [(x0..1, alpha0..255), ...]"""
    m = Image.new('L', (w, h)); px = m.load()
    for x in range(w):
        t = x / (w - 1)
        for (a, va), (b, vb) in zip(stops, stops[1:]):
            if a <= t <= b:
                v = va + (vb - va) * ((t - a) / max(1e-6, b - a)); break
        else:
            v = stops[-1][1]
        for y in range(h): px[x, y] = int(v)
    return m

def vgrad(w, h, stops):
    return hgrad(h, w, stops).rotate(90, expand=True).transpose(Image.FLIP_TOP_BOTTOM)

def grain(img, amount=10, seed=3):
    random.seed(seed)
    n = Image.effect_noise(img.size, 40).convert('L')
    n = n.point(lambda v: 128 + (v - 128) * amount // 40)
    return ImageChops.add(img, Image.merge('RGB', (n, n, n)), 1, -128)

def vignette(img, strength=0.85):
    w, h = img.size
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    d.ellipse((-w * 0.25, -h * 0.35, w * 1.25, h * 1.35), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) * 0.18))
    black = Image.new('RGB', (w, h), (0, 0, 0))
    return Image.composite(img, Image.blend(img, black, strength), m)

def text(d, xy, s, f, fill, anchor='la', shadow=True, spacing=0, glow=None, img=None):
    x, y = xy[0] * S, xy[1] * S
    if glow and img is not None:
        g = Image.new('L', img.size, 0); ImageDraw.Draw(g).text((x, y), s, font=f, fill=255, anchor=anchor)
        g = g.filter(ImageFilter.GaussianBlur(6 * S))
        img.paste(Image.new('RGB', img.size, glow), (0, 0), g.point(lambda v: min(255, int(v * 1.4))))
    if shadow:
        d.text((x + S, y + S * 1.5), s, font=f, fill=(0, 0, 0), anchor=anchor)
    d.text((x, y), s, font=f, fill=fill, anchor=anchor)

def para(d, x, y, lines, f, fill, lh):
    for i, ln in enumerate(lines):
        text(d, (x, y + i * lh), ln, f, fill, shadow=True)

def title(img, d, x, y, s, size=34, anchor='la', color=RED):
    text(d, (x, y), s, font(CREEP, size), color, anchor=anchor, glow=(120, 0, 0), img=img)

def rule(d, x, y, w, color=GOLD):
    d.line((x * S, y * S, (x + w) * S, y * S), fill=color, width=S)
    d.polygon([((x + w / 2 - 3) * S, y * S), ((x + w / 2) * S, (y - 3) * S), ((x + w / 2 + 3) * S, y * S), ((x + w / 2) * S, (y + 3) * S)], fill=color)

def eyes(img, cx, cy, sep, r, color=(255, 40, 20)):
    """olhos brilhando no escuro (cx,cy em px finais)"""
    for ex in (cx - sep / 2, cx + sep / 2):
        g = Image.new('L', img.size, 0); gd = ImageDraw.Draw(g)
        gd.ellipse(((ex - r * 4) * S, (cy - r * 2.2) * S, (ex + r * 4) * S, (cy + r * 2.2) * S), fill=150)
        g = g.filter(ImageFilter.GaussianBlur(r * 3 * S))
        img.paste(Image.new('RGB', img.size, (150, 10, 0)), (0, 0), g)
        d = ImageDraw.Draw(img)
        d.ellipse(((ex - r * 1.6) * S, (cy - r * 0.55) * S, (ex + r * 1.6) * S, (cy + r * 0.55) * S), fill=color)
        d.ellipse(((ex - r * 0.7) * S, (cy - r * 0.3) * S, (ex + r * 0.7) * S, (cy + r * 0.3) * S), fill=(255, 210, 150))

def base(art, fx, fy, art_w, side='left', bright=1.0, tint=(10, 4, 4)):
    """fundo: arte num lado com fade para o preto avermelhado do outro"""
    img = Image.new('RGB', (W * S, H * S), tint)
    a = cover(art, art_w * S, H * S, fx, fy)
    if bright != 1: a = ImageEnhance.Brightness(a).enhance(bright)
    if side == 'left':
        m = hgrad(a.width, a.height, [(0, 255), (0.62, 255), (1, 0)]); img.paste(a, (0, 0), m)
    elif side == 'right':
        m = hgrad(a.width, a.height, [(0, 0), (0.38, 255), (1, 255)]); img.paste(a, (W * S - a.width, 0), m)
    else:
        img.paste(a, (0, 0))
    return img

PANEL = (14, 6, 6)          # cor lisa por trás dos controles que mudam de texto (o script NSIS usa a mesma: 0E0606)
panels = {}                  # name -> lista de retângulos (px a 1x) pintados lisos depois do vinheta/granulação
def finish(img, name):
    img = vignette(img, 0.55)
    # 1x (96 DPI) e 2x (telas com escala ≥ 150%): o instalador escolhe pela escala do Windows
    for scale, suffix in ((1, ''), (2, '@2x')):
        im = img.resize((W * scale, H * scale), Image.LANCZOS)
        im = grain(im, 6)
        d = ImageDraw.Draw(im)
        for (x0, y0, x1, y1) in panels.get(name, []):
            d.rectangle((x0 * scale, y0 * scale, x1 * scale, y1 * scale), fill=PANEL, outline=(110, 26, 18), width=scale)
        for (x0, y0, x1, y1) in globals().get('fields', {}).get(name, []):
            d.rectangle((x0 * scale, y0 * scale, x1 * scale, y1 * scale), fill=(26, 10, 10), outline=(150, 40, 28), width=scale)
        d.rectangle((0, 0, W * scale - 1, H * scale - 1), outline=(70, 16, 12), width=scale)
        im.save(os.path.join(OUT, name + suffix + '.bmp'))
        if scale == 1: im.save(os.path.join(OUT, name + '.png'))
    return img

post1 = load('post1_base.jpg'); post2 = load('post2_base.jpg'); wall = load('post2_wall.jpg'); wallb = load('post2_wall_b.jpg'); escada = load('post1_escada.jpg')

# 1) BOAS-VINDAS — escadaria com a criatura no topo (esquerda)
img = base(post1, 0.5, 0.05, 230, 'left', 1.05)
d = ImageDraw.Draw(img)
X = 214
text(d, (X, 30), 'INSTALAÇÃO · v' + VERSION, font(CINZEL, 9), GOLD, shadow=False)
title(img, d, X - 2, 44, 'NÃO SE MEXA!', 44)
d = ImageDraw.Draw(img)
rule(d, X, 104, 250)
text(d, (X, 114), 'Bem-vindo à mansão… não se mexa.', font(FELL, 15), BONE)
para(d, X, 146, ['Este assistente vai instalar o jogo', 'NÃO SE MEXA! neste computador.', '', 'Ela enxerga quem se move.', 'Depois, ela escuta. Por fim, ela fareja.'], font(ELITE, 10), DIM, 15)
text(d, (X, 262), 'Clique em  Avançar  para entrar.', font(ELITE, 10), BONE)
finish(img, 'inst-welcome')

# 2) ANTES DE ENTRAR — avisos (corredor com a criatura ao fundo, direita)
img = base(wall, 0.5, 0.1, 240, 'right', 0.95)
d = ImageDraw.Draw(img)
X = 26
title(img, d, X, 26, 'Antes de entrar…', 32)
d = ImageDraw.Draw(img)
rule(d, X, 74, 230)
para(d, X, 88, ['• Jogo de terror: sustos, sons altos', '   e luzes piscando.', '• Use fones de ouvido — o som revela', '   onde ela está (e onde você está).', '• Solo funciona sem internet. O', '   multiplayer pode ser na rede local', '   ou online, com até 3 jogadores.', '• F11 alterna a tela cheia.'], font(ELITE, 10), DIM, 15.5)
text(d, (X, 222), 'Se ela te tocar enquanto você se mexe,', font(FELL, 12), BONE)
text(d, (X, 238), 'é o fim.', font(FELL, 12), RED)
finish(img, 'inst-notes')

# 3) PASTA — parede rasgada e escada (direita). Os controles (caminho, Procurar, espaço) ficam por cima, à esquerda.
img = base(wallb, 0.5, 0.42, 230, 'right', 1.0)
d = ImageDraw.Draw(img)
X = 26
title(img, d, X, 24, 'Onde você quer', 30)
title(img, d, X, 56, 'ficar preso?', 30)
d = ImageDraw.Draw(img)
rule(d, X, 100, 240)
para(d, X, 112, ['Escolha a pasta onde a mansão será', 'construída. A pasta padrão não pede', 'senha de administrador.'], font(ELITE, 10), DIM, 15)
# moldura onde ficam o campo de pasta e o botão (desenhada na arte)
panels['inst-dir'] = [(22, 172, 300, 236)]
fields = {'inst-dir': [(31, 183, 234, 210)]}   # campo de texto (cor 1A0A0A, igual ao controle)
text(d, (X, 162), 'PASTA DE DESTINO', font(CINZEL, 8), GOLD, shadow=False)
finish(img, 'inst-dir')

# 4) INSTALANDO — escada do porão com a mão (fundo inteiro, escurecido); barra de progresso por cima
img = base(post2, 0.5, 0.58, W, 'full', 0.62)
shade = vgrad(W * S, H * S, [(0, 60), (0.5, 120), (1, 235)])
img = Image.composite(Image.new('RGB', img.size, (6, 2, 2)), img, shade)
d = ImageDraw.Draw(img)
title(img, d, W / 2, 22, 'Abrindo as portas da mansão…', 28, anchor='ma')
d = ImageDraw.Draw(img)
text(d, (W / 2, 62), 'não feche esta janela — e não faça barulho', font(FELL, 12), DIM, anchor='ma')
# trilho da barra (os controles reais ficam em cima)
panels['inst-progress'] = [(36, 216, W - 36, 274)]
finish(img, 'inst-progress')

# 5) FIM — os olhos da criatura no escuro
img = Image.new('RGB', (W * S, H * S), (4, 1, 1))
crop = cover(escada, W * S, H * S, 0.5, 0.18)
crop = ImageEnhance.Brightness(crop).enhance(0.38)
img.paste(crop, (0, 0))
shade = hgrad(W * S, H * S, [(0, 70), (0.45, 140), (1, 250)])
img = Image.composite(Image.new('RGB', img.size, (5, 1, 1)), img, shade)
eyes(img, 118, 98, 30, 4.2)
d = ImageDraw.Draw(img)
X = 236
title(img, d, X, 40, 'Ele acordou.', 38)
d = ImageDraw.Draw(img)
text(d, (X + 2, 92), 'Boa sorte.', font(FELL, 22), BONE)
rule(d, X, 128, 230)
para(d, X, 140, ['NÃO SE MEXA! foi instalado.', 'Os atalhos estão na Área de Trabalho', 'e no Menu Iniciar.'], font(ELITE, 10), DIM, 15)
panels['inst-finish'] = [(232, 202, 472, 236)]   # caixa do "Entrar na mansão agora"
finish(img, 'inst-finish')

# 6) DESINSTALAR — confirmação
img = base(post1, 0.5, 0.7, 230, 'left', 0.8)
d = ImageDraw.Draw(img)
X = 214
title(img, d, X, 30, 'Sair da mansão?', 34)
d = ImageDraw.Draw(img)
rule(d, X, 82, 250)
para(d, X, 96, ['Isto vai remover NÃO SE MEXA!', 'deste computador.', '', 'Ninguém sai daqui sem ser notado…', 'mas você pode tentar.'], font(ELITE, 10), DIM, 15)
panels['un-confirm'] = [(208, 202, 476, 236)]
finish(img, 'un-confirm')

# 7) DESINSTALANDO
img = base(wall, 0.5, 0.25, W, 'full', 0.5)
shade = vgrad(W * S, H * S, [(0, 80), (0.5, 140), (1, 240)])
img = Image.composite(Image.new('RGB', img.size, (6, 2, 2)), img, shade)
d = ImageDraw.Draw(img)
title(img, d, W / 2, 22, 'Fechando as portas…', 30, anchor='ma')
d = ImageDraw.Draw(img)
text(d, (W / 2, 64), 'apagando os rastros da mansão', font(FELL, 12), DIM, anchor='ma')
panels['un-progress'] = [(36, 216, W - 36, 274)]
finish(img, 'un-progress')

# 8) DESINSTALADO
img = Image.new('RGB', (W * S, H * S), (4, 1, 1))
crop = ImageEnhance.Brightness(cover(post2, W * S, H * S, 0.5, 0.35)).enhance(0.35)
img.paste(crop, (0, 0))
img = Image.composite(Image.new('RGB', img.size, (5, 1, 1)), img, hgrad(W * S, H * S, [(0, 80), (0.5, 160), (1, 250)]))
d = ImageDraw.Draw(img)
X = 236
title(img, d, X, 44, 'Você escapou…', 34)
d = ImageDraw.Draw(img)
text(d, (X + 2, 92), 'por enquanto.', font(FELL, 20), BONE)
rule(d, X, 126, 230)
para(d, X, 138, ['NÃO SE MEXA! foi removido.', 'A porta continua destrancada', 'para quando quiser voltar.'], font(ELITE, 10), DIM, 15)
finish(img, 'un-finish')

# cabeçalho 150x57 e barras laterais 164x314 (padrão do Modern UI; usados se alguém voltar ao instalador assistido)
def small(img_src, w, h, fx, fy, label=True, eyes_at=None):
    im = cover(img_src, w * S, h * S, fx, fy)
    im = ImageEnhance.Brightness(im).enhance(0.75)
    im = Image.composite(Image.new('RGB', im.size, (6, 2, 2)), im, vgrad(w * S, h * S, [(0, 40), (0.6, 120), (1, 230)]))
    d = ImageDraw.Draw(im)
    if label:
        f = font(CREEP, 15 if h < 100 else 22)
        d.text((w / 2 * S, (h - (12 if h < 100 else 40)) * S), 'NÃO SE MEXA!', font=f, fill=RED, anchor='ms')
    im = im.resize((w, h), Image.LANCZOS)
    return im
small(post1, 150, 57, 0.5, 0.12).save(os.path.join(OUT, 'header.bmp'))
small(post1, 164, 314, 0.5, 0.2).save(os.path.join(OUT, 'sidebar.bmp'))
small(wall, 164, 314, 0.5, 0.2).save(os.path.join(OUT, 'un-sidebar.bmp'))

# ícone do desinstalador: o olho do jogo com a pálpebra meio fechada e tom mais escuro
ic = Image.open(os.path.join(HERE, '..', 'icon.png')).convert('RGBA')
lid = Image.new('RGBA', ic.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lid)
w_, h_ = ic.size
ld.rectangle((60, 60, w_ - 60, int(h_ * 0.5)), fill=(14, 6, 6, 255))
mask = Image.new('L', ic.size, 0); ImageDraw.Draw(mask).rounded_rectangle((24, 24, w_ - 24, h_ - 24), radius=200, fill=255)
lid.putalpha(ImageChops.multiply(lid.getchannel('A'), mask))
un = Image.alpha_composite(ic, lid)
ld2 = ImageDraw.Draw(un); ld2.line((150, int(h_ * 0.5), w_ - 150, int(h_ * 0.5)), fill=(110, 20, 16, 255), width=14)
un.save(os.path.join(OUT, 'uninstall.png'))
un.save(os.path.join(OUT, 'uninstall.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print('arte do instalador pronta em', OUT)
