// v1.1: BARRA DE DETECÇÃO (estilo Far Cry). O servidor manda só o MEU medidor (msg 's us': v 0..1, up = subindo).
// (a) HUD: olho + barra que vai de branco a vermelho, com aviso direcional quando ela está fora da tela/atrás;
// (b) mundo 3D: barrinha sobre a cabeça da criatura quando ela está visível.
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
function color(v) { // branco → amarelo → vermelho
  const r = 255, g = Math.round(v < 0.5 ? lerp(240, 200, v * 2) : lerp(200, 30, (v - 0.5) * 2)), b = Math.round(v < 0.5 ? lerp(235, 60, v * 2) : lerp(60, 25, (v - 0.5) * 2));
  return `rgb(${r},${g},${b})`;
}

export class DetectMeter {
  constructor(scene) {
    this.v = 0; this.shown = 0; this.up = false; this.lastMsg = 0; this.full = false;
    // ---- HUD ----
    let el = document.getElementById('detect');
    if (!el) {
      el = document.createElement('div'); el.id = 'detect';
      el.innerHTML = '<svg viewBox="0 0 48 28" class="dt-eye"><path d="M2 14 Q24 -6 46 14 Q24 34 2 14 Z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="14" r="6" fill="currentColor"/></svg><div class="dt-bar"><i></i></div><div class="dt-txt"></div>';
      (document.getElementById('hud') || document.body).appendChild(el);
    }
    this.el = el; this.fill = el.querySelector('.dt-bar i'); this.txt = el.querySelector('.dt-txt'); this.eye = el.querySelector('.dt-eye');
    let ar = document.getElementById('detectArrow');
    if (!ar) { ar = document.createElement('div'); ar.id = 'detectArrow'; ar.innerHTML = '<b>▲</b>'; (document.getElementById('hud') || document.body).appendChild(ar); }
    this.arrow = ar;
    // ---- barra 3D sobre a cabeça dela ----
    this.cv = document.createElement('canvas'); this.cv.width = 128; this.cv.height = 20;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    this.sprite.scale.set(0.9, 0.14, 1); this.sprite.visible = false; this.sprite.renderOrder = 5;
    scene.add(this.sprite); this.scene = scene; this.drawn = -1;
  }
  onMsg(m) { this.v = Math.max(0, Math.min(1, +m.v || 0)); this.up = !!m.up; this.lastMsg = performance.now(); }
  dispose() { this.scene.remove(this.sprite); this.el.classList.remove('on'); this.arrow.classList.remove('on'); }
  draw3d(v) {
    const q = Math.round(v * 40); if (q === this.drawn) return; this.drawn = q;
    const x = this.cv.getContext('2d'); x.clearRect(0, 0, 128, 20);
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 4, 128, 12);
    x.fillStyle = color(v); x.fillRect(2, 6, Math.max(0, 124 * v), 8);
    x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1.5; x.strokeRect(1, 5, 126, 10);
    this.tex.needsUpdate = true;
  }
  // g = Game; chamado a cada quadro
  update(dt, g) {
    // sem mensagens há >1,5 s (servidor antigo / desconexão): some
    if (performance.now() - this.lastMsg > 1500) this.v = 0;
    const alive = g.p.alive && !g.p.escaped && !g.ended;
    const target = alive ? this.v : 0;
    if (!alive) this.shown = 0; // morto/fugiu: some na hora
    this.shown += (target - this.shown) * Math.min(1, dt * (target > this.shown ? 10 : 4));
    const v = this.shown, on = v > 0.015;
    this.el.classList.toggle('on', on);
    this.el.classList.toggle('rising', on && this.up);
    this.el.classList.toggle('full', v > 0.97);
    if (on) {
      const c = color(v);
      this.fill.style.width = (v * 100).toFixed(1) + '%'; this.fill.style.background = c; this.eye.style.color = c;
      this.txt.textContent = v > 0.97 ? 'ELA TE VIU — CORRA!' : this.up ? 'Ela está te vendo — NÃO SE MEXA' : 'Ela desconfia…';
    }
    // posição da criatura (interpolada) para o aviso direcional e a barra 3D
    const cr = g.cr && g.cr.root, cam = g.R.camera;
    let behind = false;
    if (on && cr && g.crState) {
      const dx = cr.position.x - cam.position.x, dz = cr.position.z - cam.position.z;
      // ângulo relativo ao olhar (0 = à frente; π = atrás); yaw do jogador: frente = (-sin, -cos)
      const ang = Math.atan2(-dx, -dz) - g.p.yaw;
      const a = Math.atan2(Math.sin(ang), Math.cos(ang));
      behind = Math.abs(a) > 0.75;
      this.arrow.style.transform = `translate(-50%,-50%) rotate(${(-a).toFixed(3)}rad) translateY(-120px)`;
      this.arrow.style.color = color(v);
    }
    this.arrow.classList.toggle('on', on && behind && this.up);
    if (on && behind && this.up && v < 0.97) this.txt.textContent = 'Ela está te vendo (atrás de você) — NÃO SE MEXA';
    // barra 3D: só quando ela está visível na cena
    const show3d = on && cr && cr.visible;
    this.sprite.visible = !!show3d;
    if (show3d) { this.sprite.position.set(cr.position.x, cr.position.y + 3.45, cr.position.z); this.draw3d(v); }
  }
}
